"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { ArrowLeftRight, CalendarClock, Gift, Plus, RefreshCw, Shuffle, Trash2, X } from "lucide-react";
import type { FormState } from "@/lib/actions";
import { LocalDateTime, toLocalInputValue } from "./client";

type BoundAction = (prev: FormState, form: FormData) => Promise<FormState>;

function useResetOnSuccess(state: FormState) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return ref;
}

export function AddPersonForm({ action }: { action: BoundAction }) {
  const [state, formAction, pending] = useActionState(action, null);
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} action={formAction} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <input name="name" className="input" placeholder="Ajouter un prénom" maxLength={40} aria-label="Prénom du participant" />
        <button className="btn-primary size-12 shrink-0 rounded-full px-0" aria-label="Ajouter" disabled={pending}>
          <Plus className="size-5" />
        </button>
      </div>
      {state?.error && <p className="error-text">{state.error}</p>}
    </form>
  );
}

export function ExclusionForm({
  action,
  people,
}: {
  action: BoundAction;
  people: Array<{ id: string; name: string }>;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} action={formAction} className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <select name="a" className="input" defaultValue="" aria-label="Première personne">
          <option value="">Choisir</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <ArrowLeftRight className="size-5 shrink-0 text-gris" />
        <select name="b" className="input" defaultValue="" aria-label="Deuxième personne">
          <option value="">Choisir</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <button className="btn-outline" disabled={pending}>
        <Plus className="size-4" /> Ajouter une exclusion
      </button>
      {state?.error && <p className="error-text">{state.error}</p>}
    </form>
  );
}

export function DeadlineEditor({
  action,
  deadline,
  label,
}: {
  action: BoundAction;
  deadline: string | null;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(async (prev: FormState, form: FormData) => {
    const local = String(form.get("local") ?? "");
    const fd = new FormData();
    fd.set("deadline", local ? new Date(local).toISOString() : "");
    const res = await action(prev, fd);
    if (res?.ok) setOpen(false);
    return res;
  }, null);

  if (!open) {
    return (
      <button type="button" className="text-sm font-bold text-sapin underline-offset-2 hover:underline" onClick={() => setOpen(true)}>
        {label}
      </button>
    );
  }
  return (
    <form action={formAction} className="mt-3 flex w-full flex-col gap-2">
      <label className="flex flex-col">
        <span className="label flex items-center gap-1.5">
          <CalendarClock className="size-4" /> Date limite d&apos;inscription
        </span>
        <input type="datetime-local" name="local" className="input" defaultValue={toLocalInputValue(deadline)} />
      </label>
      <p className="hint">Laisse vide pour supprimer le tirage automatique.</p>
      <div className="flex gap-2">
        <button type="button" className="btn-outline flex-1" onClick={() => setOpen(false)}>
          Annuler
        </button>
        <button className="btn-primary flex-1" disabled={pending}>
          Enregistrer
        </button>
      </div>
      {state?.error && <p className="error-text">{state.error}</p>}
    </form>
  );
}

export function DrawButton({
  action,
  count,
  exclusions,
  deadlineIso,
}: {
  action: () => Promise<FormState>;
  count: number;
  exclusions: number;
  deadlineIso: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const tooFew = count < 3;

  return (
    <>
      {error && !open && <p className="error-text mb-2 text-center">{error}</p>}
      <button
        type="button"
        className="btn-danger w-full"
        onClick={() => {
          if (tooFew) {
            setError("Il faut au moins 3 participants pour lancer le tirage.");
            return;
          }
          setError(null);
          setOpen(true);
        }}
      >
        <Shuffle className="size-5" /> Lancer le tirage maintenant
      </button>
      <p className="hint mt-2 text-center">Même toi, tu ne verras pas qui a tiré qui.</p>

      {open && (
        <div className="fixed inset-0 z-50 grid place-items-end bg-black/40 p-4 sm:place-items-center" role="dialog" aria-modal="true" aria-labelledby="draw-title">
          <div className="anim-pop w-full max-w-sm rounded-3xl bg-white p-5 text-center">
            <span className="mx-auto mb-3 grid size-14 place-items-center rounded-2xl bg-cerise-soft text-cerise">
              <Gift className="size-7" />
            </span>
            <h2 id="draw-title" className="text-xl font-extrabold">
              Lancer le tirage maintenant ?
            </h2>
            <p className="mt-2 text-sm text-gris">
              {count} participants, {exclusions} exclusion{exclusions > 1 ? "s" : ""}. Les inscriptions seront fermées.
            </p>
            {deadlineIso && (
              <p className="mt-1 text-sm font-bold text-cerise">
                Le tirage automatique prévu le <LocalDateTime iso={deadlineIso} /> sera annulé.
              </p>
            )}
            {error && <p className="error-text mt-3">{error}</p>}
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                className="btn-danger"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    const res = await action();
                    if (res?.error) setError(res.error);
                    else setOpen(false);
                  })
                }
              >
                {pending ? "Tirage en cours…" : "Oui, lancer le tirage"}
              </button>
              <button type="button" className="btn-outline" onClick={() => setOpen(false)} disabled={pending}>
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteGroupForm({ action, groupName }: { action: BoundAction; groupName: string }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <details className="card mt-6 border border-cerise/20">
      <summary className="cursor-pointer font-extrabold text-cerise-dark">Supprimer le groupe</summary>
      <form action={formAction} className="mt-3 flex flex-col gap-3">
        <p className="text-sm text-gris">
          « {groupName} » sera effacé définitivement : participants, codes, numéros, listes d&apos;envies et tirage. Plus
          personne ne pourra ouvrir son espace. <b className="text-encre">C&apos;est irréversible.</b>
        </p>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-bold">Pour confirmer, écris SUPPRIMER</span>
          <input
            name="confirm"
            className={`input ${state?.error ? "input-error" : ""}`}
            placeholder="SUPPRIMER"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
        </label>
        {state?.error && <p className="error-text">{state.error}</p>}
        <button type="submit" className="btn-danger w-full" disabled={pending}>
          <Trash2 className="size-4" /> {pending ? "Suppression…" : "Supprimer définitivement"}
        </button>
      </form>
    </details>
  );
}

export function ConfirmAction({
  action,
  label,
  confirmText,
  confirmLabel,
  className = "btn-outline w-full",
  icon = "refresh",
}: {
  action: () => Promise<void>;
  label: string;
  confirmText: string;
  confirmLabel: string;
  className?: string;
  icon?: "refresh" | "x";
}) {
  const [asking, setAsking] = useState(false);
  const [pending, startTransition] = useTransition();
  const Icon = icon === "x" ? X : RefreshCw;
  if (!asking) {
    return (
      <button type="button" className={className} onClick={() => setAsking(true)}>
        <Icon className="size-4" /> {label}
      </button>
    );
  }
  return (
    <div className="flex w-full flex-col gap-2 rounded-xl bg-cerise-soft p-3">
      <p className="text-sm font-bold text-cerise-dark">{confirmText}</p>
      <div className="flex gap-2">
        <button type="button" className="btn-outline min-h-10 flex-1 text-sm" onClick={() => setAsking(false)}>
          Annuler
        </button>
        <button
          type="button"
          className="btn-danger min-h-10 flex-1 text-sm"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await action();
              setAsking(false);
            })
          }
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  );
}

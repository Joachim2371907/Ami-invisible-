"use client";

import { useActionState, useState, useTransition, type ReactNode } from "react";
import { CheckCircle2, Gift, Lock, Plus } from "lucide-react";
import { markRevealed, type FormState } from "@/lib/actions";

type BoundAction = (prev: FormState, form: FormData) => Promise<FormState>;

export function JoinForm({ action, existing }: { action: BoundAction; existing?: ReactNode }) {
  const [state, formAction, pending] = useActionState(action, null);
  const dup = state?.value === "dup";
  return (
    <>
    {existing && (
      <details key={dup ? "open" : "closed"} open={dup} className="card">
        <summary className="cursor-pointer font-bold text-sapin">Déjà inscrit ? Entre avec ton code secret</summary>
        {dup ? (
          <p className="error-text mt-2" role="alert">{state?.error}</p>
        ) : (
          <p className="hint mt-2">
            Si l&apos;organisateur t&apos;a inscrit lui-même, il t&apos;a envoyé un code à 4 chiffres en message privé.
          </p>
        )}
        <div className="mt-3">{existing}</div>
      </details>
    )}
    <form action={formAction} className="flex flex-1 flex-col gap-4">
      <label className="card flex flex-col">
        <span className="label">Ton prénom</span>
        <input name="name" className={`input ${state?.error && !dup ? "input-error" : ""}`} placeholder="Marie" maxLength={40} autoComplete="given-name" />
        {state?.error && !dup && <p className="error-text mt-2">{state.error}</p>}
      </label>
      <div className="flex gap-3 rounded-2xl bg-sapin-soft p-3.5 text-sm text-sapin">
        <Lock className="mt-0.5 size-4 shrink-0" />
        Tu vas recevoir ton code secret. Garde-le : il te permettra de revenir et de découvrir ton ami invisible.
      </div>
      <div className="sticky bottom-0 mt-auto bg-gradient-to-t from-creme via-creme to-creme/0 pb-5 pt-6">
        <button className="btn-primary w-full" disabled={pending}>
          {pending ? "Inscription…" : "Je participe"}
        </button>
      </div>
    </form>
    </>
  );
}

export function WishForm({ action }: { action: BoundAction }) {
  const [more, setMore] = useState(false);
  // React resets the form fields itself after a successful action.
  const [state, formAction, pending] = useActionState(async (prev: FormState, form: FormData) => {
    const res = await action(prev, form);
    if (res?.ok) setMore(false);
    return res;
  }, null);
  return (
    <form action={formAction} className="card flex flex-col gap-2">
      <span className="label">Ajouter une idée de cadeau</span>
      <input name="text" className="input" placeholder="Ex : Écharpe en laine beige" maxLength={140} />
      {more ? (
        <div className="flex gap-2">
          <input name="url" className="input" placeholder="Lien (facultatif)" inputMode="url" />
          <input name="price" className="input w-32" placeholder="Prix" inputMode="numeric" />
        </div>
      ) : (
        <button type="button" className="self-start text-xs font-bold text-sapin" onClick={() => setMore(true)}>
          + Ajouter un lien ou un prix
        </button>
      )}
      {state?.error && <p className="error-text">{state.error}</p>}
      <button className="btn-soft w-full" disabled={pending}>
        <Plus className="size-4" /> {pending ? "Ajout…" : "Ajouter cette idée"}
      </button>
      {state?.ok && !pending && (
        <p className="flex items-center gap-1.5 text-sm font-bold text-sapin" role="status">
          <CheckCircle2 className="size-4" /> Idée ajoutée ! Tu peux en ajouter une autre.
        </p>
      )}
    </form>
  );
}

const COLORS = ["#1f5e4b", "#c8463d", "#e2b65b", "#7fb89f", "#f08f84"];

export function GiftReveal({
  token,
  receiver,
  alreadySeen,
  children,
}: {
  token: string;
  receiver: string;
  alreadySeen: boolean;
  /** Shown only once the gift is opened (it names the receiver). */
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(alreadySeen);
  const [burst, setBurst] = useState(false);
  const [, startTransition] = useTransition();

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setBurst(true);
          startTransition(() => markRevealed(token));
        }}
        className="flex flex-col items-center gap-4 rounded-3xl bg-white px-6 py-10 ring-1 ring-black/5"
      >
        <span className="anim-wiggle grid size-36 place-items-center rounded-[2rem] bg-sapin text-white">
          <Gift className="size-20" strokeWidth={1.5} />
        </span>
        <span className="text-lg font-extrabold">Touche le cadeau pour découvrir ton ami invisible</span>
        <span className="text-sm text-gris">Assure-toi que personne ne regarde ton écran…</span>
      </button>
    );
  }

  return (
    <>
    <div className="relative overflow-hidden rounded-3xl bg-white px-6 py-8 text-center ring-1 ring-black/5">
      {burst &&
        Array.from({ length: 28 }, (_, i) => (
          <span
            key={i}
            aria-hidden
            className="confetti-piece"
            style={{ left: `${(i * 37) % 100}%`, background: COLORS[i % COLORS.length], animationDelay: `${(i % 7) * 0.08}s` }}
          />
        ))}
      <p className="text-sm font-bold text-gris">Ton ami invisible est…</p>
      <p className="anim-pop mt-2 text-4xl font-black text-cerise">{receiver}</p>
      <p className="mt-3 text-sm text-gris">Chut… c&apos;est un secret !</p>
    </div>
    {children}
    </>
  );
}

export function PinLoginForm({
  action,
  people,
  cta = "Voir mon ami invisible",
}: {
  action: BoundAction;
  people: Array<{ id: string; name: string }>;
  cta?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="card flex flex-col gap-4">
      <label className="flex flex-col">
        <span className="label">Ton prénom</span>
        <select key={state?.value ?? ""} name="participant" className="input" defaultValue={state?.value ?? ""}>
          <option value="">Choisis ton prénom</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col">
        <span className="label">Ton code secret (4 chiffres)</span>
        <input
          name="pin"
          className={`input text-center font-mono text-2xl tracking-[0.6em] ${state?.error ? "input-error" : ""}`}
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={4}
          autoComplete="one-time-code"
          placeholder="••••"
        />
        <span className="hint mt-1.5">Tu l&apos;as reçu en message privé de l&apos;organisateur.</span>
      </label>
      {state?.error && (
        <p className="error-text" role="alert">
          {state.error}
        </p>
      )}
      <button className="btn-primary" disabled={pending}>
        <Lock className="size-4" /> {pending ? "Vérification…" : cta}
      </button>
    </form>
  );
}

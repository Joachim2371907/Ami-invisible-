"use client";

import { useActionState, useOptimistic, useState, useTransition } from "react";
import { Check, MessageCircle, PhoneOff, RotateCcw, Send, SkipForward } from "lucide-react";
import type { FormState } from "@/lib/actions";
import { codeMessage, whatsappUrl } from "@/lib/format";
import { formatPhone } from "@/lib/importDraw";
import { Avatar } from "./ui";
import { CopyButton } from "./client";

export type SendItem = { id: string; name: string; phone: string | null; pin: string; sent: boolean };

type PhoneAction = (participantId: string, prev: FormState, form: FormData) => Promise<FormState>;

function PhoneForm({ id, action, country }: { id: string; action: PhoneAction; country: string }) {
  const [state, formAction, pending] = useActionState(action.bind(null, id), null);
  return (
    <form action={formAction} className="flex w-full flex-col gap-1">
      <div className="flex gap-2">
        <input type="hidden" name="country" value={country} />
        <input name="phone" className="input min-h-10 text-sm" placeholder="690 12 34 56" inputMode="tel" aria-label="Numéro WhatsApp" />
        <button className="btn-soft min-h-10 px-3 text-sm" disabled={pending}>
          OK
        </button>
      </div>
      {state?.error && <p className="error-text text-xs">{state.error}</p>}
    </form>
  );
}

export function SendCodes({
  items,
  groupName,
  groupUrl,
  drawn,
  markSent,
  updatePhone,
  country = "237",
}: {
  items: SendItem[];
  groupName: string;
  groupUrl: string;
  drawn: boolean;
  markSent: (participantId: string, sent: boolean) => Promise<void>;
  updatePhone: PhoneAction;
  country?: string;
}) {
  const [list, setSent] = useOptimistic(items, (cur, { id, sent }: { id: string; sent: boolean }) =>
    cur.map((it) => (it.id === id ? { ...it, sent } : it)),
  );
  const [skipped, setSkipped] = useState<string[]>([]);
  const [, startTransition] = useTransition();

  const sentCount = list.filter((i) => i.sent).length;
  const missing = list.filter((i) => !i.phone);
  const queue = list.filter((i) => !i.sent && i.phone);
  const next = queue.find((i) => !skipped.includes(i.id)) ?? queue[0];
  const pct = Math.round((sentCount / Math.max(list.length, 1)) * 100);

  const message = (it: SendItem) => codeMessage({ name: it.name, group: groupName, url: groupUrl, pin: it.pin, drawn });
  const send = (it: SendItem, sent = true) =>
    startTransition(async () => {
      setSent({ id: it.id, sent });
      await markSent(it.id, sent);
    });

  return (
    <>
      <div className="card flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="font-extrabold">Codes envoyés</span>
          <span className="text-sm font-bold">
            {sentCount} / {list.length}
          </span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-sable">
          <div className="h-full rounded-full bg-sapin transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {next ? (
        <div className="anim-pop flex flex-col items-center gap-3 rounded-3xl bg-white p-5 text-center ring-2 ring-sapin/30">
          <p className="text-sm font-bold text-gris">Prochain message privé</p>
          <Avatar name={next.name} />
          <p className="text-2xl font-black">{next.name}</p>
          <p className="font-mono text-sm text-gris">{formatPhone(next.phone)}</p>
          <a
            href={whatsappUrl(message(next), next.phone)}
            target="_blank"
            rel="noopener"
            onClick={() => send(next)}
            className="btn-whatsapp w-full text-base"
          >
            <Send className="size-5" /> Envoyer à {next.name}
          </a>
          <p className="hint">
            WhatsApp s&apos;ouvre avec le message déjà écrit : appuie sur Envoyer, puis reviens ici pour la personne suivante.
          </p>
          {queue.length > 1 && (
            <button
              type="button"
              className="inline-flex items-center gap-1 text-xs font-bold text-gris"
              onClick={() => setSkipped([...skipped.filter((s) => s !== next.id), next.id])}
            >
              <SkipForward className="size-3.5" /> Passer à la personne suivante
            </button>
          )}
        </div>
      ) : (
        missing.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-3xl bg-sapin-soft p-6 text-center text-sapin">
            <Check className="size-10" />
            <p className="text-lg font-extrabold">Tous les codes sont envoyés !</p>
          </div>
        )
      )}

      {missing.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="flex items-center gap-2 font-extrabold">
            <PhoneOff className="size-4 text-cerise" /> Numéro manquant ({missing.length})
          </h2>
          <p className="hint -mt-1">Ajoute leur numéro WhatsApp pour pouvoir leur envoyer leur code.</p>
          {missing.map((it) => (
            <div key={it.id} className="card flex flex-col gap-2 py-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold">{it.name}</span>
                <span className="font-mono text-sm text-gris">Code {it.pin}</span>
              </div>
              <PhoneForm id={it.id} action={updatePhone} country={country} />
              <p className="hint">Pas de WhatsApp ? Copie son message et envoie-le par SMS, ou donne-lui son code en main propre.</p>
              <div className="flex gap-2">
                <CopyButton text={message(it)} label="Copier son message" className="btn-outline min-h-10 flex-1 text-sm" />
                <button type="button" className="btn-soft min-h-10 text-sm" onClick={() => send(it)}>
                  <Check className="size-4" /> Envoyé
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="font-extrabold">Tous les participants</h2>
        {list.map((it, i) => (
          <div key={it.id} className="card flex items-center gap-3 py-2.5">
            <Avatar name={it.name} tone={i} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{it.name}</p>
              <p className="truncate font-mono text-xs text-gris">{it.phone ? formatPhone(it.phone) : "Pas de numéro"}</p>
            </div>
            {it.sent ? (
              <>
                <span className="badge-ok">
                  <Check className="size-3" /> Envoyé
                </span>
                <button type="button" aria-label={`Marquer ${it.name} comme non envoyé`} className="grid size-9 place-items-center rounded-full text-gris hover:bg-sable" onClick={() => send(it, false)}>
                  <RotateCcw className="size-4" />
                </button>
              </>
            ) : it.phone ? (
              <a
                href={whatsappUrl(message(it), it.phone)}
                target="_blank"
                rel="noopener"
                onClick={() => send(it)}
                aria-label={`Envoyer son code à ${it.name}`}
                className="btn-whatsapp size-10 min-h-10 px-0"
              >
                <MessageCircle className="size-4" />
              </a>
            ) : (
              <button type="button" className="badge-warn" onClick={() => send(it)} aria-label={`Marquer ${it.name} comme envoyé`}>
                Sans numéro
              </button>
            )}
          </div>
        ))}
      </section>
    </>
  );
}

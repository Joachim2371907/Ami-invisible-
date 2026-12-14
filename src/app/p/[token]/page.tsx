import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CalendarDays, Check, CheckCircle2, ExternalLink, EyeOff, KeyRound, MessageCircle, Pencil, Timer, Trash2, Wallet } from "lucide-react";
import { addWish, deleteWish } from "@/lib/actions";
import { getBaseUrl, getParticipantByToken, getReceiver, listParticipants, listWishes, type Wish } from "@/lib/groups";
import { formatDay, formatMoney, whatsappUrl } from "@/lib/format";
import { safeUrl } from "@/lib/security";
import { Loading, Notice, Screen } from "@/components/ui";
import { Countdown, CopyButton, ExchangeCountdown, LocalDateTime } from "@/components/client";
import { GiftReveal, WishForm } from "@/components/ParticipantForms";

export const metadata: Metadata = { title: "Mon espace – Ami Invisible", robots: { index: false } };

export default function ParticipantPage(props: PageProps<"/p/[token]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Participant {...props} />
    </Suspense>
  );
}

/** How to come back later: the group link with first name and code, or the personal link. */
function AccessCard({ groupUrl, name, pin, myUrl, groupName }: { groupUrl: string; name: string; pin: string; myUrl: string; groupName: string }) {
  const note =
    `Mon accès Ami Invisible « ${groupName} » (à garder secret) :\n` +
    `1. Ouvrir ${groupUrl}\n2. Choisir le prénom : ${name}\n3. Code secret : ${pin}\n` +
    `Ou directement : ${myUrl}`;
  return (
    <div className="card flex flex-col gap-3">
      <p className="flex items-center gap-2 font-extrabold">
        <KeyRound className="size-4 text-cerise" /> Pour revenir plus tard
      </p>
      <p className="text-sm text-gris">
        Ouvre le lien du groupe, choisis ton prénom <b className="text-encre">{name}</b> et tape ton code secret :
      </p>
      <p className="rounded-xl bg-sable py-2.5 text-center font-mono text-2xl font-black tracking-[0.4em]">{pin}</p>
      <p className="hint">Ne donne ce code à personne : c&apos;est lui qui garde ta surprise.</p>
      <a href={whatsappUrl(note)} target="_blank" rel="noopener" className="btn-whatsapp">
        <MessageCircle className="size-4" /> M&apos;envoyer mon accès sur WhatsApp
      </a>
      <CopyButton text={myUrl} label="Copier mon lien personnel" className="btn-outline w-full" />
    </div>
  );
}

function WishList({ wishes, currency, token }: { wishes: Wish[]; currency: string; token?: string }) {
  return (
    <ul className="flex flex-col gap-2">
      {wishes.map((w) => (
        <li key={w.id} className="card flex items-start gap-3 py-3">
          <div className="min-w-0 flex-1">
            <p className="font-bold">{w.text}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              {w.price != null && <span className="badge-ok">{formatMoney(w.price, currency)}</span>}
              {w.url && safeUrl(w.url) && (
                <a href={safeUrl(w.url)!} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex max-w-full items-center gap-1 truncate text-xs font-bold text-sapin underline">
                  <ExternalLink className="size-3" /> {new URL(safeUrl(w.url)!).hostname.replace(/^www\./, "")}
                </a>
              )}
            </div>
          </div>
          {token && (
            <form action={deleteWish.bind(null, token, w.id)}>
              <button aria-label={`Supprimer ${w.text}`} className="grid size-9 place-items-center rounded-full text-gris hover:bg-sable">
                <Trash2 className="size-4" />
              </button>
            </form>
          )}
        </li>
      ))}
    </ul>
  );
}

async function Participant({ params, searchParams }: PageProps<"/p/[token]">) {
  await connection();
  const { token } = await params;
  const sp = await searchParams;
  const found = await getParticipantByToken(token);
  if (!found) notFound();
  const { participant: me, group } = found;
  const base = await getBaseUrl();
  const myUrl = `${base}/p/${token}`;
  const groupUrl = `${base}/rejoindre/${group.code}`;
  const access = <AccessCard groupUrl={groupUrl} name={me.name} pin={me.pin} myUrl={myUrl} groupName={group.name} />;

  /* 7. Inscription confirmée */
  if (sp.bienvenue) {
    return (
      <Screen
        title="Inscription confirmée"
        footer={
          <Link href={`/p/${token}`} className="btn-primary w-full">
            Remplir ma liste d&apos;envies
          </Link>
        }
      >
        <div className="anim-pop flex flex-col items-center gap-2 pt-4 text-center">
          <CheckCircle2 className="size-14 text-sapin" strokeWidth={1.6} />
          <h2 className="text-2xl font-black">Bienvenue dans le groupe, {me.name} !</h2>
          <p className="text-sm text-gris">Tu participes à « {group.name} ».</p>
        </div>
        {access}
      </Screen>
    );
  }

  const myWishes = await listWishes(me.id);

  /* 8b. Liste terminée */
  if (group.status !== "drawn" && sp.termine) {
    return (
      <Screen
        title="Liste enregistrée"
        subtitle={`${group.name} · ${me.name}`}
        footer={
          <div className="flex flex-col gap-2">
            <Link href={`/p/${token}`} className="btn-outline w-full">
              <Pencil className="size-4" /> Modifier ma liste
            </Link>
            {me.is_organizer && (
              <Link href={`/o/${group.admin_token}`} className="btn-primary w-full">
                Retour au tableau de bord
              </Link>
            )}
          </div>
        }
      >
        <div className="anim-pop flex flex-col items-center gap-2 pt-4 text-center">
          <CheckCircle2 className="size-14 text-sapin" strokeWidth={1.6} />
          <h2 className="text-2xl font-black">C&apos;est tout bon, {me.name} !</h2>
          <p className="text-sm text-gris">
            {myWishes.length
              ? `Ta liste de ${myWishes.length} idée${myWishes.length > 1 ? "s" : ""} est enregistrée.`
              : "Tu n'as pas encore mis d'idée : tu pourras en ajouter jusqu'au tirage."}{" "}
            Tu n&apos;as rien d&apos;autre à faire pour l&apos;instant.
          </p>
        </div>
        <div className="card flex flex-col gap-2">
          <p className="font-extrabold">Et maintenant ?</p>
          <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm text-gris">
            <li>
              {group.deadline ? (
                <>
                  Le tirage aura lieu le <LocalDateTime iso={group.deadline} />.
                </>
              ) : (
                me.is_organizer
                  ? "Lance le tirage depuis ton tableau de bord quand tout le monde sera inscrit."
                  : "L'organisateur lancera le tirage quand tout le monde sera inscrit."
              )}
            </li>
            <li>Reviens ensuite ici pour découvrir à qui tu offres un cadeau, et voir sa liste d&apos;envies.</li>
            <li>
              Échange des cadeaux {group.exchange_date ? `le ${formatDay(group.exchange_date)}` : "à la date fixée par l'organisateur"}, budget{" "}
              {formatMoney(group.budget, group.currency)} maximum.
            </li>
          </ol>
        </div>
        {access}
      </Screen>
    );
  }

  /* 8. Mon espace avant le tirage */
  if (group.status !== "drawn") {
    const count = (await listParticipants(group.id)).length;
    return (
      <Screen
        title="Ma liste d'envies"
        subtitle={`${group.name} · ${me.name}`}
        footer={
          <Link href={`/p/${token}?termine=1`} className="btn-primary w-full">
            <Check className="size-5" /> {myWishes.length ? "J'ai terminé ma liste" : "Terminer sans idée pour l'instant"}
          </Link>
        }
      >
        <div className="card flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-or-soft text-[#8a6417]">
            <Timer className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-extrabold">
              {group.deadline ? <Countdown iso={group.deadline} prefix="Tirage dans" /> : "En attente du tirage"}
            </p>
            <p className="text-sm text-gris">
              {group.deadline && (
                <>
                  Le <LocalDateTime iso={group.deadline} /> ·{" "}
                </>
              )}
              {count} participant{count > 1 ? "s" : ""} inscrit{count > 1 ? "s" : ""}
            </p>
          </div>
          <span className="badge-warn shrink-0">{formatMoney(group.budget, group.currency)} max</span>
        </div>

        <WishForm action={addWish.bind(null, token)} />

        <Notice icon={<EyeOff className="size-4" />}>
          La personne qui te tirera verra cette liste. Toi, tu ne sauras pas qui c&apos;est avant l&apos;échange.
        </Notice>

        <h2 className="font-extrabold">Mes idées ({myWishes.length})</h2>
        {myWishes.length ? (
          <WishList wishes={myWishes} currency={group.currency} token={token} />
        ) : (
          <p className="rounded-2xl border-2 border-dashed border-black/10 p-6 text-center text-sm text-gris">
            Ajoute tes premières idées : ça aidera beaucoup celui ou celle qui te tirera !
          </p>
        )}
        {me.is_organizer && (
          <Link href={`/o/${group.admin_token}`} className="btn-outline">
            Retour au tableau de bord
          </Link>
        )}
      </Screen>
    );
  }

  /* 12 et 13. Révélation et jour J */
  const receiver = await getReceiver(me.id);
  if (!receiver) notFound();
  const theirWishes = await listWishes(receiver.id);

  return (
    <Screen title="Jour J" subtitle={`${group.name} · ${me.name}`}>
      <GiftReveal token={token} receiver={receiver.name} alreadySeen={Boolean(me.viewed_at)}>
        <section className="flex flex-col gap-2">
          <h2 className="font-extrabold">La liste d&apos;envies de {receiver.name}</h2>
          {theirWishes.length ? (
            <WishList wishes={theirWishes} currency={group.currency} />
          ) : (
            <p className="rounded-2xl border-2 border-dashed border-black/10 p-6 text-center text-sm text-gris">
              Pas encore d&apos;idées, sois créatif !
            </p>
          )}
        </section>
      </GiftReveal>

      <div className="grid grid-cols-2 gap-2">
        <div className="card flex flex-col items-center gap-1 py-3 text-center">
          <Wallet className="size-4 text-cerise" />
          <span className="text-[11px] text-gris">Budget</span>
          <span className="font-extrabold">{formatMoney(group.budget, group.currency)} max</span>
        </div>
        <div className="card flex flex-col items-center gap-1 py-3 text-center">
          <CalendarDays className="size-4 text-cerise" />
          <span className="text-[11px] text-gris">Échange</span>
          <span className="font-extrabold">{formatDay(group.exchange_date, { year: undefined })}</span>
        </div>
      </div>

      <ExchangeCountdown ymd={group.exchange_date} />

      <details className="card">
        <summary className="cursor-pointer font-extrabold">Ma propre liste d&apos;envies ({myWishes.length})</summary>
        <div className="mt-3 flex flex-col gap-3">
          <WishForm action={addWish.bind(null, token)} />
          <WishList wishes={myWishes} currency={group.currency} token={token} />
        </div>
      </details>

      {me.is_organizer && (
        <Link href={`/o/${group.admin_token}`} className="btn-outline">
          Retour au tableau de bord
        </Link>
      )}
    </Screen>
  );
}

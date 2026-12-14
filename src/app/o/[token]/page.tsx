import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  AlertTriangle,
  ArrowLeftRight,
  CalendarDays,
  Clock,
  Gift,
  Link2,
  MessageCircle,
  Send,
  Trash2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import {
  addExclusion,
  addParticipant,
  launchDraw,
  removeExclusion,
  removeParticipant,
  reopenGroup,
  deleteGroup,
  updateDeadline,
} from "@/lib/actions";
import { getBaseUrl, getGroupByAdmin, listExclusions, listParticipants, type Group, type Participant } from "@/lib/groups";
import { formatDay, formatMoney, whatsappUrl } from "@/lib/format";
import { Avatar, GiftIllustration, Loading, Notice, Screen } from "@/components/ui";
import { Countdown, CopyButton, LocalDateTime } from "@/components/client";
import { AddPersonForm, ConfirmAction, DeadlineEditor, DeleteGroupForm, DrawButton, ExclusionForm } from "@/components/OrganizerForms";

export const metadata: Metadata = { title: "Tableau de bord – Ami Invisible", robots: { index: false } };

export default function DashboardPage({ params }: PageProps<"/o/[token]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Dashboard params={params} />
    </Suspense>
  );
}

async function Dashboard({ params }: Pick<PageProps<"/o/[token]">, "params">) {
  await connection();
  const { token } = await params;
  const group = await getGroupByAdmin(token);
  if (!group) notFound();
  const [people, exclusions, base] = await Promise.all([
    listParticipants(group.id),
    listExclusions(group.id),
    getBaseUrl(),
  ]);
  const me = people.find((p) => p.is_organizer);
  const toSend = people.filter((p) => !p.is_organizer);
  const sent = toSend.filter((p) => p.code_sent_at).length;
  const inviteUrl = `${base}/rejoindre/${group.code}`;

  const header = (
    <Screen
      title={group.name}
      subtitle="Tableau de bord organisateur"
      right={<span className="badge-muted font-mono">{group.code}</span>}
      footer={
        group.status === "open" ? (
          <DrawButton
            action={launchDraw.bind(null, token)}
            count={people.length}
            exclusions={exclusions.length}
            deadlineIso={group.deadline}
          />
        ) : (
          <div className="flex flex-col gap-2">
            {sent < toSend.length && (
              <Link href={`/o/${token}/envoyer`} className="btn-whatsapp w-full">
                <Send className="size-5" /> Envoyer les codes ({sent}/{toSend.length})
              </Link>
            )}
            {me && (
              <Link href={`/p/${me.token}`} className={sent < toSend.length ? "btn-outline w-full" : "btn-primary w-full"}>
                <Gift className="size-5" /> Voir mon ami invisible
              </Link>
            )}
          </div>
        )
      }
    >
      {group.status === "open" ? (
        <OpenState group={group} token={token} people={people} exclusions={exclusions} inviteUrl={inviteUrl} me={me} />
      ) : (
        <DrawnState group={group} token={token} people={people} base={base} />
      )}
      <DeleteGroupForm action={deleteGroup.bind(null, token)} groupName={group.name} />
    </Screen>
  );
  return header;
}

function Stats({ group, count }: { group: Group; count: number }) {
  const items = [
    { icon: Wallet, value: formatMoney(group.budget, group.currency), label: "Budget" },
    { icon: CalendarDays, value: formatDay(group.exchange_date, { year: undefined, month: "short" }), label: "Échange" },
    { icon: Users, value: `${count}`, label: count > 1 ? "inscrits" : "inscrit" },
  ];
  return (
    <div className="grid grid-cols-3 gap-2">
      {items.map((it) => (
        <div key={it.label} className="card flex flex-col items-center gap-1 px-2 py-3 text-center">
          <it.icon className="size-4 text-cerise" />
          <span className="text-sm font-extrabold leading-tight">{it.value}</span>
          <span className="text-[11px] text-gris">{it.label}</span>
        </div>
      ))}
    </div>
  );
}

function OpenState({
  group,
  token,
  people,
  exclusions,
  inviteUrl,
  me,
}: {
  group: Group;
  token: string;
  people: Participant[];
  exclusions: Array<{ id: string; a_id: string; b_id: string }>;
  inviteUrl: string;
  me: Participant | undefined;
}) {
  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? "?";
  const deadlineAction = updateDeadline.bind(null, token);

  return (
    <>
      {group.draw_error && (
        <Notice tone="danger" icon={<AlertTriangle className="size-4" />}>
          <p className="font-bold">
            {group.draw_error === "min"
              ? "Le tirage automatique n'a pas pu se faire : il faut au moins 3 participants."
              : "Le tirage automatique n'a pas pu se faire : les exclusions rendent le tirage impossible."}
          </p>
          <p className="mt-1">
            {group.draw_error === "min"
              ? "Les inscriptions restent ouvertes. Invite d'autres personnes, puis lance le tirage."
              : "Retire une exclusion, puis lance le tirage."}
          </p>
          <a href={group.draw_error === "min" ? "#participants" : "#exclusions"} className="btn-danger mt-3 min-h-10 w-full text-sm">
            Corriger
          </a>
        </Notice>
      )}

      {!group.draw_error && (
        <div className="card flex flex-wrap items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-or-soft text-[#8a6417]">
            <Clock className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            {group.deadline ? (
              <>
                <p className="font-extrabold">
                  Tirage automatique le <LocalDateTime iso={group.deadline} />
                </p>
                <p className="text-sm text-gris">
                  <Countdown iso={group.deadline} />
                </p>
              </>
            ) : (
              <>
                <p className="font-extrabold">Pas de tirage automatique</p>
                <p className="text-sm text-gris">Tu lanceras le tirage toi-même.</p>
              </>
            )}
          </div>
          <DeadlineEditor action={deadlineAction} deadline={group.deadline} label={group.deadline ? "Modifier" : "Programmer"} />
        </div>
      )}

      <Stats group={group} count={people.length} />

      <div className="flex flex-col gap-2">
        <CopyButton text={inviteUrl} label="Copier le lien d'invitation" />
        <Link href={`/o/${token}/liens`} className="btn-outline w-full">
          <Link2 className="size-4" /> Liens des participants
        </Link>
      </div>

      <Link href={`/o/${token}/envoyer`} className="btn-outline w-full">
        <Send className="size-4" /> Envoyer les codes en privé
      </Link>

      {me && (
        <Link href={`/p/${me.token}`} className="card flex items-center gap-3 hover:ring-sapin/30">
          <Gift className="size-5 text-cerise" />
          <span className="flex-1 text-sm">
            <span className="font-bold">Tu participes aussi.</span> Remplis ta liste d&apos;envies
          </span>
          <span className={me.wish_count ? "badge-ok" : "badge-warn"}>{me.wish_count ? `${me.wish_count} idées` : "Vide"}</span>
        </Link>
      )}

      <section id="participants" className="flex scroll-mt-20 flex-col gap-2">
        <h2 className="mt-2 font-extrabold">Participants ({people.length})</h2>
        <ul className="flex flex-col gap-2">
          {people.map((p, i) => (
            <li key={p.id} className="card flex items-center gap-3 py-2.5">
              <Avatar name={p.name} tone={i} />
              <span className="min-w-0 flex-1 truncate font-bold">
                {p.name} {p.is_organizer && <span className="font-normal text-gris">(toi)</span>}
              </span>
              <span className={p.wish_count ? "badge-ok" : "badge-warn"}>{p.wish_count ? "Liste remplie" : "Pas de liste"}</span>
              {!p.is_organizer && (
                <form action={removeParticipant.bind(null, token, p.id)}>
                  <button aria-label={`Retirer ${p.name}`} className="grid size-9 place-items-center rounded-full text-gris hover:bg-sable">
                    <Trash2 className="size-4" />
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
        <AddPersonForm action={addParticipant.bind(null, token)} />
      </section>

      <section id="exclusions" className="flex scroll-mt-20 flex-col gap-2">
        <h2 className="mt-2 font-extrabold">Exclusions ({exclusions.length})</h2>
        <p className="hint -mt-1">Ces personnes ne pourront pas se tirer entre elles.</p>
        {exclusions.map((e) => (
          <div key={e.id} className="card flex items-center gap-2 py-2.5">
            <span className="flex-1 font-bold">
              {nameOf(e.a_id)} <ArrowLeftRight className="mx-1 inline size-4 text-cerise" /> {nameOf(e.b_id)}
            </span>
            <form action={removeExclusion.bind(null, token, e.id)}>
              <button aria-label="Supprimer l'exclusion" className="grid size-9 place-items-center rounded-full text-gris hover:bg-sable">
                <X className="size-4" />
              </button>
            </form>
          </div>
        ))}
        {people.length >= 2 && <ExclusionForm action={addExclusion.bind(null, token)} people={people.map(({ id, name }) => ({ id, name }))} />}
      </section>
    </>
  );
}

function DrawnState({
  group,
  token,
  people,
  base,
}: {
  group: Group;
  token: string;
  people: Participant[];
  base: string;
}) {
  const seen = people.filter((p) => p.viewed_at).length;
  const pct = Math.round((seen / people.length) * 100);
  const reminder =
    `Le tirage de notre Ami Invisible « ${group.name} » est fait ! ` +
    `Découvre à qui tu offres un cadeau (budget ${formatMoney(group.budget, group.currency)}, échange le ${formatDay(group.exchange_date)}). ` +
    `Ouvre ${base}/rejoindre/${group.code}, choisis ton prénom et tape le code secret que je t'ai envoyé en privé.`;

  return (
    <>
      <div className="anim-pop flex flex-col items-center gap-2 pt-2 text-center">
        <GiftIllustration className="size-24" />
        <span className="badge-warn">{group.draw_mode === "auto" ? "Tirage automatique" : group.draw_mode === "import" ? "Tirage importé" : "Lancé par l'organisateur"}</span>
        <h2 className="text-2xl font-black">Le tirage est fait !</h2>
        <p className="text-sm text-gris">Chaque participant peut maintenant découvrir son ami invisible avec le lien du groupe et son code secret.</p>
      </div>

      <div className="card flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="font-extrabold">Révélations</span>
          <span className="text-sm font-bold">
            {seen} / {people.length}
          </span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-sable">
          <div className="h-full rounded-full bg-sapin" style={{ width: `${pct}%` }} />
        </div>
        <p className="text-sm text-gris">
          {seen} sur {people.length} participants ont découvert leur ami invisible.
        </p>
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="font-extrabold">État des découvertes</h2>
        {people.map((p, i) => (
          <div key={p.id} className="card flex items-center gap-3 py-2.5">
            <Avatar name={p.name} tone={i} />
            <span className="flex-1 font-bold">
              {p.name} {p.is_organizer && <span className="font-normal text-gris">(toi)</span>}
            </span>
            <span className={p.viewed_at ? "badge-ok" : "badge-muted"}>{p.viewed_at ? "A vu son résultat" : "Pas encore vu"}</span>
          </div>
        ))}
      </section>

      <div className="flex flex-col gap-2">
        <a href={whatsappUrl(reminder)} target="_blank" rel="noopener" className="btn-whatsapp">
          <MessageCircle className="size-4" /> Rappeler les participants (WhatsApp)
        </a>
        <Link href={`/o/${token}/liens`} className="btn-outline w-full">
          <Link2 className="size-4" /> Liens des participants
        </Link>
      </div>

      {group.draw_mode !== "import" && (
      <section className="mt-4 flex flex-col gap-2 border-t border-black/5 pt-4">
        <h2 className="font-extrabold">Quelqu&apos;un arrive en retard ?</h2>
        <p className="hint">
          Tu peux rouvrir les inscriptions. Le tirage actuel sera annulé et tout le monde aura un nouvel ami invisible au prochain tirage.
        </p>
        <ConfirmAction
          action={reopenGroup.bind(null, token)}
          label="Rouvrir les inscriptions"
          confirmText="Le tirage sera annulé pour tout le monde. Continuer ?"
          confirmLabel="Oui, annuler le tirage"
        />
      </section>
      )}
    </>
  );
}

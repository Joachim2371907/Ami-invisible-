import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { CalendarDays, Lock, User, Wallet } from "lucide-react";
import { joinGroup, loginWithPin } from "@/lib/actions";
import { getGroupByCode, listParticipants, type Group } from "@/lib/groups";
import { formatDay, formatMoney } from "@/lib/format";
import { Loading, Notice, Screen } from "@/components/ui";
import { JoinForm, PinLoginForm } from "@/components/ParticipantForms";

export const metadata: Metadata = { title: "Rejoindre un groupe – Ami Invisible", robots: { index: false } };

export default function JoinPage({ params }: PageProps<"/rejoindre/[code]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Join params={params} />
    </Suspense>
  );
}

function GroupCard({ group, organizer }: { group: Group; organizer: string }) {
  return (
    <div className="card flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-xl font-black">{group.name}</h2>
        <span className="badge-warn font-mono">{group.code}</span>
      </div>
      <p className="flex items-center gap-2 text-sm text-gris">
        <User className="size-4" /> Organisé par <b className="text-encre">{organizer}</b>
      </p>
      <p className="flex items-center gap-2 text-sm text-gris">
        <Wallet className="size-4" /> Budget : <b className="text-encre">{formatMoney(group.budget, group.currency)}</b>
      </p>
      <p className="flex items-center gap-2 text-sm text-gris">
        <CalendarDays className="size-4" /> Échange le <b className="text-encre">{formatDay(group.exchange_date)}</b>
      </p>
    </div>
  );
}

async function Join({ params }: Pick<PageProps<"/rejoindre/[code]">, "params">) {
  await connection();
  const { code } = await params;
  const group = await getGroupByCode(decodeURIComponent(code));

  if (!group) {
    return (
      <Screen title="Rejoindre un groupe" back="/">
        <Notice tone="danger">
          <p className="font-bold">Ce code n&apos;existe pas. Vérifie-le.</p>
          <p className="mt-1">Demande à l&apos;organisateur de te renvoyer le lien d&apos;invitation.</p>
        </Notice>
        <Link href="/" className="btn-primary">
          Retour à l&apos;accueil
        </Link>
      </Screen>
    );
  }

  const people = await listParticipants(group.id);
  const organizer = people.find((p) => p.is_organizer)?.name ?? group.organizer_name ?? "l'organisateur";
  const loginPeople = people
    .map(({ id, name }) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
  const login = loginWithPin.bind(null, group.code);

  if (group.status !== "open") {
    return (
      <Screen title="Découvrir mon ami invisible" subtitle={group.name}>
        <GroupCard group={group} organizer={organizer} />
        <PinLoginForm action={login} people={loginPeople} />
        <div className="flex items-start gap-3 rounded-2xl bg-sable p-3.5 text-sm text-gris">
          <Lock className="mt-0.5 size-4 shrink-0" />
          <p>
            Le tirage est fait et les inscriptions sont fermées. Tu n&apos;as pas reçu ton code ? Demande-le à {organizer}.
          </p>
        </div>
      </Screen>
    );
  }

  return (
    <Screen title="Rejoindre un groupe" back="/">
      <GroupCard group={group} organizer={organizer} />
      <p className="text-sm text-gris">
        {people.length} participant{people.length > 1 ? "s" : ""} déjà inscrit{people.length > 1 ? "s" : ""}.
      </p>
      <JoinForm action={joinGroup.bind(null, group.code)} />
      <details className="mb-4">
        <summary className="cursor-pointer text-center text-sm font-bold text-sapin">Déjà inscrit ? Retrouve ton espace avec ton code</summary>
        <div className="mt-3">
          <PinLoginForm action={login} people={loginPeople} cta="Ouvrir mon espace" />
        </div>
      </details>
    </Screen>
  );
}

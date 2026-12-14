import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Info, ShieldCheck } from "lucide-react";
import { markCodeSent, updatePhone } from "@/lib/actions";
import { getBaseUrl, getGroupByAdmin, listParticipants } from "@/lib/groups";
import { Loading, Notice, Screen } from "@/components/ui";
import { CopyButton } from "@/components/client";
import { SendCodes } from "@/components/SendCodes";

export const metadata: Metadata = { title: "Envoyer les codes – Ami Invisible", robots: { index: false } };

export default function SendPage({ params, searchParams }: PageProps<"/o/[token]/envoyer">) {
  return (
    <Suspense fallback={<Loading />}>
      <Send params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Send({ params }: PageProps<"/o/[token]/envoyer">) {
  await connection();
  const { token } = await params;
  const group = await getGroupByAdmin(token);
  if (!group) notFound();
  const [all, base] = await Promise.all([listParticipants(group.id), getBaseUrl()]);
  // The organizer already has their own access through the dashboard.
  const people = all.filter((p) => !p.is_organizer);
  const groupUrl = `${base}/rejoindre/${group.code}`;

  return (
    <Screen
      title="Envoyer les codes"
      subtitle={group.name}
      back={`/o/${token}`}
      footer={
        <Link href={`/o/${token}`} className="btn-outline w-full">
          Aller au tableau de bord
        </Link>
      }
    >
      {group.draw_mode === "import" && (
        <Notice tone="ok" icon={<ShieldCheck className="size-4" />}>
          <p className="font-bold">Ton tirage est importé : {all.length} participants.</p>
          <p className="mt-1">Il ne te reste plus qu&apos;à envoyer à chacun son code secret, en message privé.</p>
        </Notice>
      )}
      <Notice icon={<Info className="size-4" />}>
        <p>
          Chaque message contient le <b>lien du groupe</b> et le <b>code secret</b> de la personne. Le lien du groupe peut être
          partagé dans le groupe WhatsApp : sans le code, personne ne peut voir l&apos;ami invisible d&apos;un autre.
        </p>
        <div className="mt-3">
          <CopyButton text={groupUrl} label="Copier le lien du groupe" className="btn-outline w-full" />
        </div>
      </Notice>
      <SendCodes
        items={people.map((p) => ({ id: p.id, name: p.name, phone: p.phone, pin: p.pin, sent: Boolean(p.code_sent_at) }))}
        groupName={group.name}
        groupUrl={groupUrl}
        drawn={group.status === "drawn"}
        markSent={markCodeSent.bind(null, token)}
        updatePhone={updatePhone.bind(null, token)}
      />
    </Screen>
  );
}

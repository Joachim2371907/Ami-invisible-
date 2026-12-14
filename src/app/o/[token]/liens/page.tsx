import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Info, MessageCircle } from "lucide-react";
import { regenerateLink, unlockPin } from "@/lib/actions";
import { getBaseUrl, getGroupByAdmin, listParticipants, MAX_PIN_FAILURES } from "@/lib/groups";
import { formatPhone } from "@/lib/importDraw";
import { whatsappUrl } from "@/lib/format";
import { Avatar, Loading, Notice, Screen } from "@/components/ui";
import { CopyButton } from "@/components/client";
import { ConfirmAction } from "@/components/OrganizerForms";

export const metadata: Metadata = { title: "Liens des participants – Ami Invisible", robots: { index: false } };

export default function LinksPage({ params }: PageProps<"/o/[token]/liens">) {
  return (
    <Suspense fallback={<Loading />}>
      <Links params={params} />
    </Suspense>
  );
}

async function Links({ params }: Pick<PageProps<"/o/[token]/liens">, "params">) {
  await connection();
  const { token } = await params;
  const group = await getGroupByAdmin(token);
  if (!group) notFound();
  const [people, base] = await Promise.all([listParticipants(group.id), getBaseUrl()]);

  return (
    <Screen
      title="Liens des participants"
      subtitle={group.name}
      back={`/o/${token}`}
      footer={
        <Link href={`/o/${token}`} className="btn-primary w-full">
          Retour au tableau de bord
        </Link>
      }
    >
      <Notice icon={<Info className="size-4" />}>
        Envoie à chaque personne son propre lien secret. C&apos;est lui qui lui montrera son ami invisible : ne le partage pas
        dans un groupe.
      </Notice>
      <ul className="flex flex-col gap-2">
        {people.map((p, i) => {
          const url = `${base}/p/${p.token}`;
          const msg =
            group.status === "drawn"
              ? `Salut ${p.name} ! Le tirage de l'Ami Invisible « ${group.name} » est fait. Découvre à qui tu offres un cadeau avec ton lien personnel (garde-le secret) : ${url}`
              : `Salut ${p.name} ! Tu participes à l'Ami Invisible « ${group.name} ». Voici ton lien personnel (garde-le secret) pour remplir ta liste d'envies et découvrir ton ami invisible : ${url}`;
          return (
            <li key={p.id} className="card flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <Avatar name={p.name} tone={i} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">
                    {p.name} {p.is_organizer && <span className="font-normal text-gris">(toi)</span>}
                  </p>
                  <p className="truncate font-mono text-xs text-gris">…/p/{p.token.slice(0, 6)}…</p>
                </div>
                <CopyButton text={url} label="Copier" className="btn-soft min-h-10 px-3 text-sm" />
                <a
                  href={whatsappUrl(msg, p.phone)}
                  target="_blank"
                  rel="noopener"
                  aria-label={`Envoyer le lien à ${p.name} sur WhatsApp`}
                  className="btn-whatsapp size-10 min-h-10 px-0"
                >
                  <MessageCircle className="size-4" />
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="badge-muted font-mono">Code {p.pin}</span>
                <span className={p.phone ? "badge-muted font-mono" : "badge-warn"}>{p.phone ? formatPhone(p.phone) : "Pas de numéro"}</span>
                {p.code_sent_at && <span className="badge-ok">Code envoyé</span>}
                {p.pin_failures >= MAX_PIN_FAILURES && (
                  <form action={unlockPin.bind(null, token, p.id)} className="contents">
                    <span className="badge bg-cerise-soft text-cerise-dark">Bloqué (5 codes faux)</span>
                    <button className="font-bold text-sapin underline">Débloquer</button>
                  </form>
                )}
              </div>
              <ConfirmAction
                action={regenerateLink.bind(null, token, p.id)}
                label="Générer un nouveau lien et un nouveau code"
                confirmText={`L'ancien lien et l'ancien code de ${p.name} ne fonctionneront plus. Continuer ?`}
                confirmLabel="Générer"
                className="self-start text-xs font-bold text-gris inline-flex items-center gap-1.5 hover:text-cerise"
              />
            </li>
          );
        })}
      </ul>
    </Screen>
  );
}

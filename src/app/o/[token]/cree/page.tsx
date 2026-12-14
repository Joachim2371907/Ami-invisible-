import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import QRCode from "qrcode";
import { KeyRound, MessageCircle, QrCode, Send, ShieldAlert } from "lucide-react";
import { getBaseUrl, getGroupByAdmin, listParticipants } from "@/lib/groups";
import { formatDay, formatMoney, whatsappUrl } from "@/lib/format";
import { GiftIllustration, Loading, Notice, Screen } from "@/components/ui";
import { CopyButton } from "@/components/client";

export const metadata: Metadata = { title: "Groupe créé – Ami Invisible", robots: { index: false } };

export default function GroupCreatedPage({ params }: PageProps<"/o/[token]/cree">) {
  return (
    <Suspense fallback={<Loading />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Pick<PageProps<"/o/[token]/cree">, "params">) {
  await connection();
  const { token } = await params;
  const group = await getGroupByAdmin(token);
  if (!group) notFound();

  const base = await getBaseUrl();
  const others = (await listParticipants(group.id)).filter((p) => !p.is_organizer);
  const inviteUrl = `${base}/rejoindre/${group.code}`;
  const adminUrl = `${base}/o/${token}`;
  const qr = await QRCode.toString(inviteUrl, { type: "svg", margin: 1, color: { dark: "#1f5e4b", light: "#ffffff" } });

  const inviteText =
    `Rejoins notre Ami Invisible « ${group.name} » ! ` +
    `Budget : ${formatMoney(group.budget, group.currency)}. Échange le ${formatDay(group.exchange_date)}. ` +
    `Inscris-toi ici : ${inviteUrl}`;

  return (
    <Screen
      title="Groupe créé"
      footer={
        <Link href={`/o/${token}`} className="btn-primary w-full">
          Aller au tableau de bord
        </Link>
      }
    >
      <div className="anim-pop flex flex-col items-center gap-2 pt-2 text-center">
        <GiftIllustration className="size-28" />
        <h2 className="text-2xl font-black">Ton groupe est prêt !</h2>
        <p className="text-sm text-gris">
          {group.name} · Code <span className="font-mono font-bold text-encre">{group.code}</span>
        </p>
      </div>

      <section className="card flex flex-col gap-3">
        <p className="label mb-0">Lien d&apos;invitation</p>
        <p className="truncate rounded-xl bg-sable px-3 py-2.5 font-mono text-sm">{inviteUrl}</p>
        <CopyButton text={inviteUrl} label="Copier le lien" />
        <a href={whatsappUrl(inviteText)} target="_blank" rel="noopener" className="btn-danger">
          <MessageCircle className="size-4" /> Partager sur WhatsApp
        </a>
        <details className="group">
          <summary className="btn-outline w-full cursor-pointer list-none">
            <QrCode className="size-4" /> Afficher le QR code
          </summary>
          <div className="mx-auto mt-3 w-56" dangerouslySetInnerHTML={{ __html: qr }} />
          <p className="hint mt-1 text-center">À scanner avec l&apos;appareil photo du téléphone.</p>
        </details>
      </section>

      {others.length > 0 && (
        <Notice icon={<KeyRound className="size-4" />}>
          <p className="font-bold">
            Tu as inscrit {others.length} personne{others.length > 1 ? "s" : ""} toi-même.
          </p>
          <p className="mt-1">
            Envoie-leur leur code secret en message privé : avec le lien du groupe et ce code, elles pourront remplir leur liste
            d&apos;envies puis découvrir leur ami invisible. Les autres peuvent s&apos;inscrire seules avec le lien d&apos;invitation.
          </p>
          <Link href={`/o/${token}/envoyer`} className="btn-whatsapp mt-3 w-full">
            <Send className="size-4" /> Envoyer les codes ({others.length})
          </Link>
        </Notice>
      )}

      <Notice tone="warn" icon={<ShieldAlert className="size-4" />}>
        <p className="font-bold">Garde ton lien organisateur en lieu sûr.</p>
        <p className="mt-1">Il te permet de gérer les participants et de lancer le tirage. Il n&apos;y a pas de mot de passe : sans ce lien, tu ne pourras plus gérer le groupe.</p>
        <div className="mt-3 flex flex-col gap-2">
          <CopyButton text={adminUrl} label="Copier mon lien organisateur" className="btn-outline w-full" />
          <a
            href={whatsappUrl(`Mon lien organisateur Ami Invisible « ${group.name} » (à garder secret) : ${adminUrl}`)}
            target="_blank"
            rel="noopener"
            className="btn-whatsapp"
          >
            <MessageCircle className="size-4" /> M&apos;envoyer le lien sur WhatsApp
          </a>
        </div>
      </Notice>
    </Screen>
  );
}

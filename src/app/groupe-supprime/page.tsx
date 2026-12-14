import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

export const metadata: Metadata = { title: "Groupe supprimé", robots: { index: false } };

export default function GroupDeletedPage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <CheckCircle2 className="size-14 text-sapin" strokeWidth={1.6} />
      <h1 className="text-2xl font-black">Groupe supprimé</h1>
      <p className="text-gris">
        Toutes les données du groupe ont été effacées. Les anciens liens et codes ne fonctionnent plus.
      </p>
      <Link href="/creer" className="btn-primary w-full">
        Créer un nouveau groupe
      </Link>
      <Link href="/" className="btn-outline w-full">
        Retour à l&apos;accueil
      </Link>
    </div>
  );
}

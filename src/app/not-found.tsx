import Link from "next/link";
import { GiftIllustration } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <GiftIllustration className="size-24" />
      <h1 className="text-2xl font-black">Ce lien ne fonctionne pas</h1>
      <p className="text-gris">
        Il est peut-être incomplet, ou l&apos;organisateur a généré un nouveau lien pour toi. Demande-lui de te le
        renvoyer.
      </p>
      <Link href="/" className="btn-primary w-full">
        Retour à l&apos;accueil
      </Link>
    </div>
  );
}

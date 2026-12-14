import Link from "next/link";
import { Gift, Share2, Sparkles, Users } from "lucide-react";
import { JoinCodeForm } from "@/components/JoinCodeForm";

const steps = [
  {
    icon: Users,
    title: "Crée ton groupe",
    text: "Choisis le budget, la date de l'échange et les éventuelles exclusions.",
  },
  {
    icon: Share2,
    title: "Invite tes proches",
    text: "Partage le lien ou le code sur WhatsApp. Chacun s'inscrit et remplit sa liste d'envies.",
  },
  {
    icon: Gift,
    title: "Découvre ton ami invisible",
    text: "Au tirage, chacun découvre en secret à qui il offre un cadeau.",
  },
];

export default function Home() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-4 md:px-8">
      <nav className="flex items-center justify-between py-4">
        <span className="flex items-center gap-2 font-extrabold">
          <span className="grid size-8 place-items-center rounded-lg bg-sapin text-white">
            <Gift className="size-4" />
          </span>
          Ami Invisible
        </span>
        <Link href="/creer" className="btn-primary hidden min-h-10 text-sm md:inline-flex">
          Créer un groupe
        </Link>
      </nav>

      <section className="grid items-center gap-6 py-4 md:grid-cols-2 md:gap-12 md:py-10">
        <div className="flex flex-col gap-4 text-center md:text-left">
          <span className="badge-warn mx-auto md:mx-0">
            <Sparkles className="size-3.5" /> Simple, gratuit et 100 % secret
          </span>
          <h1 className="text-3xl font-black leading-tight md:text-5xl">
            Le tirage au sort de cadeaux pour ta famille ou ton association
          </h1>
          <p className="text-gris">
            Organise ton échange de cadeaux en quelques secondes : définis le budget, ajoute les exclusions et
            partage un lien secret sur WhatsApp.
          </p>
          <Link href="/creer" className="btn-primary md:self-start">
            Créer un groupe
          </Link>
          <Link href="/importer" className="text-sm font-bold text-sapin underline-offset-2 hover:underline md:self-start">
            Tu as déjà fait ton tirage ? Importe-le
          </Link>
        </div>
        <div className="flex flex-col gap-4">
          <div className="hidden aspect-[4/3] place-items-center rounded-3xl bg-sable md:grid">
            <Gift className="anim-wiggle size-32 text-sapin" strokeWidth={1.4} />
          </div>
          <JoinCodeForm />
        </div>
      </section>

      <section className="py-6">
        <h2 className="mb-3 text-xl font-extrabold">Comment ça marche ?</h2>
        <ol className="grid gap-3 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="card flex gap-3 md:flex-col">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sapin-soft text-sapin">
                <s.icon className="size-5" />
              </span>
              <div>
                <p className="font-extrabold">
                  {i + 1}. {s.title}
                </p>
                <p className="text-sm text-gris">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <footer className="mt-auto flex flex-col gap-1 border-t border-black/5 py-5 text-xs text-gris md:flex-row md:justify-between">
        <span>Ami Invisible – Tirage au sort de cadeaux</span>
        <span>Fait avec soin pour les familles et les associations</span>
      </footer>
    </div>
  );
}

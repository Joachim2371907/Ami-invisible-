import Link from "next/link";
import Image from "next/image";
import { Gift, Share2, Users } from "lucide-react";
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
          <Image src="/logo-mark.png" alt="" width={36} height={36} priority />
          Ami Invisible
        </span>
        <Link href="/creer" className="btn-primary hidden min-h-10 text-sm md:inline-flex">
          Créer un groupe
        </Link>
      </nav>

      <section className="grid items-center gap-6 py-4 md:grid-cols-2 md:gap-12 md:py-10">
        <div className="flex flex-col gap-4 text-center md:text-left">
          <Image
            src="/logo-full.webp"
            alt="Ami Invisible : la surprise reste un secret"
            width={240}
            height={240}
            className="anim-float mx-auto rounded-3xl md:hidden"
            priority
          />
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
          <div className="hidden place-items-center md:grid">
            <Image
              src="/logo-full.webp"
              alt="Ami Invisible : la surprise reste un secret"
              width={340}
              height={340}
              className="anim-float rounded-3xl"
              priority
            />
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

    </div>
  );
}

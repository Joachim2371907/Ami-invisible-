import Link from "next/link";
import { ArrowLeft, Gift } from "lucide-react";
import type { ReactNode } from "react";

export function Screen({
  title,
  subtitle,
  back,
  right,
  footer,
  children,
}: {
  title?: string;
  subtitle?: string;
  back?: string;
  right?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      {title && (
        <header className="sticky top-0 z-10 flex items-center gap-3 bg-creme/95 px-4 py-3 backdrop-blur">
          {back && (
            <Link
              href={back}
              aria-label="Retour"
              className="grid size-10 place-items-center rounded-full bg-white ring-1 ring-black/5"
            >
              <ArrowLeft className="size-5" />
            </Link>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-extrabold leading-tight">{title}</h1>
            {subtitle && <p className="truncate text-xs text-gris">{subtitle}</p>}
          </div>
          {right}
        </header>
      )}
      <main className="flex flex-1 flex-col gap-4 px-4 pb-6 pt-2">{children}</main>
      {footer && (
        <div className="sticky bottom-0 bg-gradient-to-t from-creme via-creme to-creme/0 px-4 pb-5 pt-6">
          {footer}
        </div>
      )}
    </div>
  );
}

export function Steps({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex gap-1.5" aria-label={`Étape ${current} sur ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`h-1.5 flex-1 rounded-full ${i < current ? "bg-sapin" : "bg-sable"}`} />
      ))}
    </div>
  );
}

export function GiftIllustration({ className = "size-24" }: { className?: string }) {
  return (
    <div className={`grid place-items-center rounded-3xl bg-sable ${className}`}>
      <Gift className="size-1/2 text-sapin" strokeWidth={1.6} />
    </div>
  );
}

export function Avatar({ name, tone = 0 }: { name: string; tone?: number }) {
  const tones = ["bg-sapin-soft text-sapin", "bg-cerise-soft text-cerise", "bg-or-soft text-[#8a6417]"];
  return (
    <span className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-extrabold ${tones[tone % 3]}`}>
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

export function Notice({
  tone = "info",
  icon,
  children,
}: {
  tone?: "info" | "warn" | "danger" | "ok";
  icon?: ReactNode;
  children: ReactNode;
}) {
  const styles = {
    info: "bg-sapin-soft text-sapin",
    ok: "bg-sapin-soft text-sapin",
    warn: "bg-or-soft text-[#7a5612]",
    danger: "bg-cerise-soft text-cerise-dark",
  }[tone];
  return (
    <div className={`flex gap-3 rounded-2xl p-3.5 text-sm ${styles}`}>
      {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function Loading() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <Gift className="anim-wiggle size-10 text-sapin" />
    </div>
  );
}

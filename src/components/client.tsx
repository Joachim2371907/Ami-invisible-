"use client";

import { Check, Copy } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

/* Current time that only exists in the browser (null during server render),
   refreshed every 30 seconds so countdowns move. */
function subscribe(cb: () => void) {
  const id = setInterval(cb, 30_000);
  return () => clearInterval(id);
}
const tick = () => Math.floor(Date.now() / 30_000);
export function useNow(): number | null {
  const t = useSyncExternalStore(subscribe, tick, () => null);
  return t === null ? null : t * 30_000;
}

export function CopyButton({
  text,
  label = "Copier",
  className = "btn-soft w-full",
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          window.prompt("Copie ce lien :", text);
        }
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }}
    >
      {done ? <Check className="size-4" /> : <Copy className="size-4" />}
      {done ? "Copié" : label}
    </button>
  );
}

export function LocalDateTime({ iso }: { iso: string }) {
  const now = useNow();
  if (now === null) return <span>…</span>;
  const d = new Date(iso);
  const date = d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  const time = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return (
    <span>
      {date} à {time}
    </span>
  );
}

export function Countdown({ iso, prefix = "dans" }: { iso: string; prefix?: string }) {
  const now = useNow();
  if (now === null) return <span>…</span>;
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return <span>imminent</span>;
  const min = Math.floor(ms / 60_000);
  const d = Math.floor(min / 1440);
  const h = Math.floor((min % 1440) / 60);
  const m = min % 60;
  const text = d > 0 ? `${d} j ${h} h` : h > 0 ? `${h} h ${m} min` : `${Math.max(m, 1)} min`;
  return (
    <span>
      {prefix} {text}
    </span>
  );
}

/** Days from today (viewer's calendar) until a YYYY-MM-DD date. */
export function useDaysUntil(ymd: string | null): number | null {
  const now = useNow();
  if (now === null || !ymd) return null;
  const [y, m, d] = ymd.split("-").map(Number);
  const today = new Date(now);
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((Date.UTC(y, m - 1, d) - start) / 86_400_000);
}

export function toLocalInputValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ExchangeCountdown({ ymd }: { ymd: string | null }) {
  const days = useDaysUntil(ymd);
  if (!ymd) return null;
  if (days === null) return <div className="h-28 rounded-3xl bg-sapin" />;
  if (days < 0) {
    return (
      <div className="rounded-3xl bg-sable p-5 text-center">
        <p className="text-lg font-extrabold">L&apos;échange a eu lieu</p>
        <p className="text-sm text-gris">Merci d&apos;avoir participé !</p>
      </div>
    );
  }
  if (days === 0) {
    return (
      <div className="anim-pop rounded-3xl bg-cerise p-5 text-center text-white">
        <p className="text-3xl font-black">C&apos;est aujourd&apos;hui !</p>
        <p className="text-sm opacity-90">N&apos;oublie pas ton cadeau.</p>
      </div>
    );
  }
  return (
    <div className="rounded-3xl bg-sapin p-5 text-center text-white">
      <span className="rounded-full bg-or px-3 py-1 text-xs font-extrabold text-encre">Compte à rebours</span>
      <p className="mt-2 text-5xl font-black">J-{days}</p>
      <p className="text-sm opacity-90">avant l&apos;échange</p>
    </div>
  );
}

import { randomInt } from "node:crypto";
import { headers } from "next/headers";
import { getDb } from "./db";

/** Cryptographically secure replacement for Math.random(), in [0, 1). */
export const secureRandom = () => randomInt(0, 2 ** 48) / 2 ** 48;

/** Client IP as seen by the hosting platform (Vercel overwrites these headers). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

/**
 * Fixed-window rate limit stored in the database, so it holds across serverless instances.
 * Returns true when the request is allowed.
 */
export async function rateLimit(bucket: string, limit: number, windowSeconds: number): Promise<boolean> {
  const key = `${bucket}:${await clientIp()}`;
  const db = await getDb();
  const [row] = await db.query<{ count: number }>(
    `insert into rate_limits (key, count, reset_at) values ($1, 1, now() + make_interval(secs => $2))
     on conflict (key) do update set
       count = case when rate_limits.reset_at < now() then 1 else rate_limits.count + 1 end,
       reset_at = case when rate_limits.reset_at < now() then excluded.reset_at else rate_limits.reset_at end
     returning count`,
    [key, windowSeconds],
  );
  // Occasional cleanup of expired windows.
  if (Math.random() < 0.01) await db.query("delete from rate_limits where reset_at < now() - interval '1 day'");
  return row.count <= limit;
}

export const TOO_MANY = "Trop de tentatives depuis cet appareil. Réessaie dans quelques minutes.";

/** Keeps only valid http(s) links; returns null otherwise. */
export function safeUrl(raw: string): string | null {
  const s = raw.trim().slice(0, 500);
  if (!s) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (!u.hostname.includes(".")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

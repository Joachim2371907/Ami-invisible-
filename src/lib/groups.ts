import { randomBytes, randomInt, randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { getDb, type Query } from "./db";
import { computeDraw } from "./draw";
import { secureRandom } from "./security";

export type Group = {
  id: string;
  code: string;
  name: string;
  budget: number | null;
  currency: string;
  exchange_date: string | null;
  deadline: string | null; // ISO
  admin_token: string;
  status: "open" | "drawn";
  draw_mode: "manual" | "auto" | "import" | null;
  drawn_at: string | null;
  draw_error: "min" | "impossible" | null;
  organizer_name: string | null;
};

export type Participant = {
  id: string;
  group_id: string;
  name: string;
  token: string;
  is_organizer: boolean;
  viewed_at: string | null;
  wish_count: number;
  phone: string | null;
  pin: string;
  pin_failures: number;
  code_sent_at: string | null;
};

export type Wish = { id: string; text: string; url: string | null; price: number | null };
export type Exclusion = { id: string; a_id: string; b_id: string };

export const MIN_PARTICIPANTS = 3;
export const newId = () => randomUUID();
export const newToken = () => randomBytes(18).toString("base64url");
export const newPin = () => String(randomInt(0, 10_000)).padStart(4, "0");
export const MAX_PIN_FAILURES = 5;

const iso = (v: unknown) => (v == null ? null : new Date(v as string).toISOString());

function toParticipant(r: Record<string, unknown>): Participant {
  return { ...(r as unknown as Participant), viewed_at: iso(r.viewed_at), code_sent_at: iso(r.code_sent_at) };
}

function toGroup(r: Record<string, unknown>): Group {
  return { ...(r as unknown as Group), deadline: iso(r.deadline), drawn_at: iso(r.drawn_at) };
}

export function normalizeName(s: unknown): string {
  return String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
}

export function normalizeCode(s: unknown): string {
  return String(s ?? "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 12);
}

export async function generateCode(q: Query, groupName: string): Promise<string> {
  const base =
    groupName
      .normalize("NFD")
      .replace(/[^A-Za-z]/g, "")
      .toUpperCase()
      .slice(0, 4) || "AMI";
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (;;) {
    const bytes = randomBytes(6);
    // 6 characters from 32 symbols: about a billion codes per prefix, so codes cannot be guessed.
    const suffix = [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
    const code = `${base.padEnd(3, "X")}-${suffix}`;
    const rows = await q("select 1 from groups where code = $1", [code]);
    if (rows.length === 0) return code;
  }
}

export async function getBaseUrl(): Promise<string> {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Runs the scheduled draw if the registration deadline has passed. */
async function autoDrawIfDue(group: Group): Promise<Group> {
  if (
    group.status === "open" &&
    !group.draw_error &&
    group.deadline &&
    new Date(group.deadline).getTime() <= Date.now()
  ) {
    await runDraw(group.id, "auto");
    const db = await getDb();
    const [row] = await db.query("select * from groups where id = $1", [group.id]);
    return toGroup(row);
  }
  return group;
}

export async function getGroupByAdmin(token: string): Promise<Group | null> {
  const db = await getDb();
  const [row] = await db.query("select * from groups where admin_token = $1", [token]);
  return row ? autoDrawIfDue(toGroup(row)) : null;
}

export async function getGroupByCode(code: string): Promise<Group | null> {
  const db = await getDb();
  const [row] = await db.query("select * from groups where code = $1", [normalizeCode(code)]);
  return row ? autoDrawIfDue(toGroup(row)) : null;
}

export async function getGroupById(id: string): Promise<Group | null> {
  const db = await getDb();
  const [row] = await db.query("select * from groups where id = $1", [id]);
  return row ? autoDrawIfDue(toGroup(row)) : null;
}

export async function getParticipantByToken(token: string) {
  const db = await getDb();
  const [row] = await db.query(
    `select p.*, (select count(*)::int from wishes w where w.participant_id = p.id) as wish_count
     from participants p where p.token = $1`,
    [token],
  );
  if (!row) return null;
  const group = await getGroupById(row.group_id);
  if (!group) return null;
  return { participant: toParticipant(row), group };
}

export async function listParticipants(groupId: string): Promise<Participant[]> {
  const db = await getDb();
  const rows = await db.query(
    `select p.*, (select count(*)::int from wishes w where w.participant_id = p.id) as wish_count
     from participants p where p.group_id = $1
     order by p.is_organizer desc, p.created_at, p.position, p.name`,
    [groupId],
  );
  return rows.map(toParticipant);
}

export async function listExclusions(groupId: string): Promise<Exclusion[]> {
  const db = await getDb();
  return db.query("select id, a_id, b_id from exclusions where group_id = $1", [groupId]);
}

export async function listWishes(participantId: string): Promise<Wish[]> {
  const db = await getDb();
  return db.query(
    "select id, text, url, price from wishes where participant_id = $1 order by created_at",
    [participantId],
  );
}

/** The person this participant gives a gift to (only after the draw). */
export async function getReceiver(participantId: string) {
  const db = await getDb();
  const [row] = await db.query(
    `select p.id, p.name from assignments a join participants p on p.id = a.receiver_id
     where a.giver_id = $1`,
    [participantId],
  );
  return (row as { id: string; name: string } | undefined) ?? null;
}

export type DrawResult = { ok: true } | { ok: false; error: "min" | "impossible" | "closed" };

export async function runDraw(groupId: string, mode: "manual" | "auto"): Promise<DrawResult> {
  const db = await getDb();
  return db.tx(async (q) => {
    const [g] = await q("select status from groups where id = $1 for update", [groupId]);
    if (!g || g.status !== "open") return { ok: false, error: "closed" } as const;

    const people = await q<{ id: string }>("select id from participants where group_id = $1", [groupId]);
    const ex = await q<{ a_id: string; b_id: string }>(
      "select a_id, b_id from exclusions where group_id = $1",
      [groupId],
    );
    const fail = async (error: "min" | "impossible") => {
      // A failed scheduled draw waits for the organizer; a manual one only reports.
      if (mode === "auto") await q("update groups set draw_error = $2 where id = $1", [groupId, error]);
      return { ok: false, error } as const;
    };
    if (people.length < MIN_PARTICIPANTS) return fail("min");

    const result = computeDraw(
      people.map((p) => p.id),
      ex.map((e) => [e.a_id, e.b_id] as [string, string]),
      secureRandom,
    );
    if (!result) return fail("impossible");

    await q("delete from assignments where group_id = $1", [groupId]);
    for (const [giver, receiver] of result) {
      await q("insert into assignments (giver_id, receiver_id, group_id) values ($1, $2, $3)", [
        giver,
        receiver,
        groupId,
      ]);
    }
    await q(
      `update groups set status = 'drawn', draw_mode = $2, drawn_at = now(), draw_error = null
       where id = $1`,
      [groupId, mode],
    );
    return { ok: true } as const;
  });
}

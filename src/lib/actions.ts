"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { getDb } from "./db";
import { normalizePhone, parseImport, validateImport } from "./importDraw";
import { rateLimit, safeUrl, TOO_MANY } from "./security";
import {
  generateCode,
  getGroupByAdmin,
  getGroupByCode,
  getParticipantByToken,
  MAX_PIN_FAILURES,
  newId,
  newPin,
  newToken,
  normalizeCode,
  normalizeName,
  runDraw,
} from "./groups";

export type FormState = { error?: string; ok?: boolean; value?: string } | null;

const CURRENCIES = ["FCFA", "€", "$", "GNF", "MAD", "XOF"];
const isUniqueViolation = (e: unknown) => (e as { code?: string })?.code === "23505";

/* ---------- Accueil ---------- */

export async function findGroupByCode(_: FormState, form: FormData): Promise<FormState> {
  const code = normalizeCode(form.get("code"));
  if (!code) return { error: "Entre le code du groupe." };
  if (!(await rateLimit("find", 30, 900))) return { error: TOO_MANY, value: code };
  const group = await getGroupByCode(code);
  if (!group) return { error: "Ce code n'existe pas. Vérifie-le.", value: code };
  redirect(`/rejoindre/${group.code}`);
}

/* ---------- Création ---------- */

export type CreatePayload = {
  name: string;
  organizer: string;
  budget: string;
  currency: string;
  exchangeDate: string; // YYYY-MM-DD
  deadline: string; // ISO, already converted from the organizer's local time
  participants: string[];
  exclusions: Array<[number, number]>; // indexes in [organizer, ...participants]
};

export async function createGroup(payload: CreatePayload): Promise<FormState> {
  const name = normalizeName(payload.name);
  const organizer = normalizeName(payload.organizer);
  if (!name) return { error: "Donne un nom au groupe." };
  if (!organizer) return { error: "Entre ton prénom." };
  if (!Array.isArray(payload.participants) || payload.participants.length > 499) {
    return { error: "500 participants maximum." };
  }
  if (!(await rateLimit("create", 20, 3600))) return { error: TOO_MANY };

  const budget = payload.budget ? Math.round(Number(payload.budget)) : null;
  if (budget !== null && (!Number.isFinite(budget) || budget < 0)) return { error: "Budget invalide." };
  const currency = CURRENCIES.includes(payload.currency) ? payload.currency : "FCFA";
  const exchangeDate = /^\d{4}-\d{2}-\d{2}$/.test(payload.exchangeDate) ? payload.exchangeDate : null;

  let deadline: string | null = null;
  if (payload.deadline) {
    const d = new Date(payload.deadline);
    if (Number.isNaN(d.getTime())) return { error: "Date limite invalide." };
    if (d.getTime() <= Date.now()) return { error: "La date limite doit être dans le futur." };
    deadline = d.toISOString();
  }

  const names = [organizer, ...payload.participants.map(normalizeName).filter(Boolean)];
  const lower = names.map((n) => n.toLowerCase());
  if (new Set(lower).size !== lower.length) {
    return { error: "Deux participants ont le même prénom. Ajoute une initiale (Paul K., Paul M.)." };
  }

  const db = await getDb();
  const adminToken = newToken();
  await db.tx(async (q) => {
    const groupId = newId();
    const code = await generateCode(q, name);
    await q(
      `insert into groups (id, code, name, budget, currency, exchange_date, deadline, admin_token)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [groupId, code, name, budget, currency, exchangeDate, deadline, adminToken],
    );
    const ids: string[] = [];
    for (let i = 0; i < names.length; i++) {
      const id = newId();
      ids.push(id);
      await q(
        `insert into participants (id, group_id, name, token, is_organizer, pin, position)
         values ($1, $2, $3, $4, $5, $6, $7)`,
        [id, groupId, names[i], newToken(), i === 0, newPin(), i],
      );
    }
    const seen = new Set<string>();
    for (const pair of Array.isArray(payload.exclusions) ? payload.exclusions.slice(0, 2000) : []) {
      const [a, b] = (Array.isArray(pair) ? pair : []) as number[];
      if (!Number.isInteger(a) || !Number.isInteger(b) || a === b || !ids[a] || !ids[b]) continue;
      const key = [a, b].sort().join("-");
      if (seen.has(key)) continue;
      seen.add(key);
      await q(`insert into exclusions (id, group_id, a_id, b_id) values ($1, $2, $3, $4)`, [
        newId(),
        groupId,
        ids[a],
        ids[b],
      ]);
    }
  });
  redirect(`/o/${adminToken}/cree`);
}

/* ---------- Inscription ---------- */

export async function joinGroup(code: string, _: FormState, form: FormData): Promise<FormState> {
  const group = await getGroupByCode(code);
  if (!group) return { error: "Ce groupe n'existe pas." };
  if (group.status !== "open") return { error: "Les inscriptions sont fermées." };
  const name = normalizeName(form.get("name"));
  if (!name) return { error: "Entre ton prénom." };
  if (!(await rateLimit("join", 20, 3600))) return { error: TOO_MANY };
  const token = newToken();
  const db = await getDb();
  try {
    // Someone who registers alone sees their code right away: nothing to send them.
    await db.query(
      `insert into participants (id, group_id, name, token, pin, code_sent_at) values ($1, $2, $3, $4, $5, now())`,
      [newId(), group.id, name, token, newPin()],
    );
  } catch (e) {
    if (isUniqueViolation(e)) {
      return {
        error: `« ${name} » est déjà inscrit dans ce groupe. Si c'est toi, entre ton code secret ci-dessous. Sinon, ajoute une initiale (${name} K.).`,
        value: "dup",
      };
    }
    throw e;
  }
  redirect(`/p/${token}?bienvenue=1`);
}

/* ---------- Liste d'envies ---------- */

export async function addWish(token: string, _: FormState, form: FormData): Promise<FormState> {
  const found = await getParticipantByToken(token);
  if (!found) return { error: "Lien invalide." };
  const text = String(form.get("text") ?? "").trim().slice(0, 140);
  if (!text) return { error: "Écris une idée de cadeau." };
  const rawUrl = String(form.get("url") ?? "").trim();
  const url = safeUrl(rawUrl);
  if (rawUrl && !url) return { error: "Ce lien n'est pas valide. Exemple : https://www.jumia.cm/…" };
  const priceRaw = String(form.get("price") ?? "").replace(/\s/g, "");
  const price = priceRaw ? Math.round(Number(priceRaw)) : null;
  if (price !== null && (!Number.isFinite(price) || price < 0)) return { error: "Prix invalide." };
  if (found.participant.wish_count >= 30) return { error: "30 idées maximum." };
  const db = await getDb();
  await db.query(
    `insert into wishes (id, participant_id, text, url, price) values ($1, $2, $3, $4, $5)`,
    [newId(), found.participant.id, text, url, price],
  );
  refresh();
  return { ok: true };
}

export async function deleteWish(token: string, wishId: string) {
  const found = await getParticipantByToken(token);
  if (!found) return;
  const db = await getDb();
  await db.query("delete from wishes where id = $1 and participant_id = $2", [wishId, found.participant.id]);
  refresh();
}

export async function markRevealed(token: string) {
  const found = await getParticipantByToken(token);
  if (!found || found.group.status !== "drawn" || found.participant.viewed_at) return;
  const db = await getDb();
  await db.query("update participants set viewed_at = now() where id = $1", [found.participant.id]);
}

/* ---------- Organisateur ---------- */

async function adminGroup(adminToken: string) {
  const group = await getGroupByAdmin(adminToken);
  if (!group) throw new Error("Lien organisateur invalide");
  return group;
}

export async function addParticipant(adminToken: string, _: FormState, form: FormData): Promise<FormState> {
  const group = await adminGroup(adminToken);
  if (group.status !== "open") return { error: "Le tirage est déjà fait." };
  const name = normalizeName(form.get("name"));
  if (!name) return { error: "Entre un prénom." };
  const db = await getDb();
  try {
    await db.query(`insert into participants (id, group_id, name, token, pin) values ($1, $2, $3, $4, $5)`, [
      newId(),
      group.id,
      name,
      newToken(),
      newPin(),
    ]);
  } catch (e) {
    if (isUniqueViolation(e)) return { error: `« ${name} » est déjà inscrit.` };
    throw e;
  }
  refresh();
  return { ok: true };
}

export async function removeParticipant(adminToken: string, participantId: string) {
  const group = await adminGroup(adminToken);
  if (group.status !== "open") return;
  const db = await getDb();
  await db.query("delete from participants where id = $1 and group_id = $2 and not is_organizer", [
    participantId,
    group.id,
  ]);
  refresh();
}

export async function addExclusion(adminToken: string, _: FormState, form: FormData): Promise<FormState> {
  const group = await adminGroup(adminToken);
  if (group.status !== "open") return { error: "Le tirage est déjà fait." };
  const a = String(form.get("a") ?? "");
  const b = String(form.get("b") ?? "");
  if (!a || !b || a === b) return { error: "Choisis deux personnes différentes." };
  const db = await getDb();
  const valid = await db.query(
    "select id from participants where group_id = $1 and (id = $2 or id = $3)",
    [group.id, a, b],
  );
  if (valid.length !== 2) return { error: "Participants introuvables." };
  const dup = await db.query(
    `select 1 from exclusions where group_id = $1 and ((a_id = $2 and b_id = $3) or (a_id = $3 and b_id = $2))`,
    [group.id, a, b],
  );
  if (dup.length) return { error: "Cette exclusion existe déjà." };
  await db.query("insert into exclusions (id, group_id, a_id, b_id) values ($1, $2, $3, $4)", [
    newId(),
    group.id,
    a,
    b,
  ]);
  refresh();
  return { ok: true };
}

export async function removeExclusion(adminToken: string, exclusionId: string) {
  const group = await adminGroup(adminToken);
  if (group.status !== "open") return;
  const db = await getDb();
  await db.query("delete from exclusions where id = $1 and group_id = $2", [exclusionId, group.id]);
  refresh();
}

export async function updateDeadline(adminToken: string, _: FormState, form: FormData): Promise<FormState> {
  const group = await adminGroup(adminToken);
  if (group.status !== "open") return { error: "Le tirage est déjà fait." };
  const raw = String(form.get("deadline") ?? "");
  let deadline: string | null = null;
  if (raw) {
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return { error: "Date invalide." };
    if (d.getTime() <= Date.now()) return { error: "Choisis une date dans le futur." };
    deadline = d.toISOString();
  }
  const db = await getDb();
  // A new deadline gives the scheduled draw another chance.
  await db.query("update groups set deadline = $2, draw_error = null where id = $1", [group.id, deadline]);
  refresh();
  return { ok: true };
}

export async function launchDraw(adminToken: string): Promise<FormState> {
  const group = await adminGroup(adminToken);
  const res = await runDraw(group.id, "manual");
  if (!res.ok) {
    if (res.error === "min") return { error: "Il faut au moins 3 participants pour lancer le tirage." };
    if (res.error === "impossible") {
      return { error: "Impossible de faire le tirage avec ces exclusions. Retire-en une et réessaie." };
    }
    return { error: "Le tirage est déjà fait." };
  }
  refresh();
  return { ok: true };
}

export async function reopenGroup(adminToken: string) {
  const group = await adminGroup(adminToken);
  if (group.status !== "drawn") return;
  const db = await getDb();
  await db.tx(async (q) => {
    await q("delete from assignments where group_id = $1", [group.id]);
    await q("update participants set viewed_at = null where group_id = $1", [group.id]);
    await q(
      `update groups set status = 'open', draw_mode = null, drawn_at = null, draw_error = null,
       deadline = null where id = $1`,
      [group.id],
    );
  });
  refresh();
}

/** Deletes the group and everything in it (participants, wishes, exclusions, draw). */
export async function deleteGroup(adminToken: string, _: FormState, form: FormData): Promise<FormState> {
  const group = await adminGroup(adminToken);
  const typed = String(form.get("confirm") ?? "").trim().toUpperCase();
  if (typed !== "SUPPRIMER") return { error: "Écris le mot SUPPRIMER pour confirmer." };
  const db = await getDb();
  // Child rows go with it (on delete cascade).
  await db.query("delete from groups where id = $1", [group.id]);
  redirect("/groupe-supprime");
}

export async function regenerateLink(adminToken: string, participantId: string) {
  const group = await adminGroup(adminToken);
  const db = await getDb();
  // A new link also gets a new code; the old ones stop working.
  await db.query(
    `update participants set token = $3, pin = $4, pin_failures = 0, code_sent_at = null
     where id = $1 and group_id = $2`,
    [participantId, group.id, newToken(), newPin()],
  );
  refresh();
}

/* ---------- Tirage importé ---------- */

export type ImportPayload = {
  name: string;
  organizer: string; // organizer's name when they are not in the list
  organizerInList: string; // name from the list, or ""
  budget: string;
  currency: string;
  exchangeDate: string;
  country: string;
  text: string; // raw lines "giver;receiver;phone"
};

export async function importDraw(payload: ImportPayload): Promise<FormState> {
  const name = normalizeName(payload.name);
  if (!name) return { error: "Donne un nom au groupe." };
  if (!(await rateLimit("create", 20, 3600))) return { error: TOO_MANY };
  const { rows, errors } = parseImport(String(payload.text ?? ""));
  if (errors.length) return { error: errors[0] };
  const problems = validateImport(rows);
  if (problems.length) return { error: problems[0] };
  if (rows.length > 500) return { error: "500 participants maximum." };

  const inList = rows.find((r) => r.giver.toLowerCase() === String(payload.organizerInList ?? "").trim().toLowerCase());
  const organizer = inList ? inList.giver : normalizeName(payload.organizer);
  if (!organizer) return { error: "Entre ton prénom (organisateur)." };

  const phones: string[] = [];
  for (const r of rows) {
    const ph = normalizePhone(r.phone, String(payload.country ?? "") || "237");
    if (ph === null) return { error: `Numéro WhatsApp invalide pour ${r.giver} : ${r.phone}` };
    phones.push(ph);
  }
  const budget = payload.budget ? Math.round(Number(payload.budget)) : null;
  if (budget !== null && (!Number.isFinite(budget) || budget < 0)) return { error: "Budget invalide." };
  const exchangeDate = /^\d{4}-\d{2}-\d{2}$/.test(payload.exchangeDate) ? payload.exchangeDate : null;
  const currency = CURRENCIES.includes(payload.currency) ? payload.currency : "FCFA";

  const db = await getDb();
  const adminToken = newToken();
  await db.tx(async (q) => {
    const groupId = newId();
    const code = await generateCode(q, name);
    await q(
      `insert into groups (id, code, name, budget, currency, exchange_date, admin_token, status, draw_mode, drawn_at, organizer_name)
       values ($1, $2, $3, $4, $5, $6, $7, 'drawn', 'import', now(), $8)`,
      [groupId, code, name, budget, currency, exchangeDate, adminToken, organizer],
    );
    const ids = new Map<string, string>();
    for (let i = 0; i < rows.length; i++) {
      const id = newId();
      ids.set(rows[i].giver.toLowerCase(), id);
      await q(
        `insert into participants (id, group_id, name, token, is_organizer, pin, phone, position)
         values ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [id, groupId, rows[i].giver, newToken(), rows[i].giver === inList?.giver, newPin(), phones[i] || null, i],
      );
    }
    for (const r of rows) {
      await q("insert into assignments (giver_id, receiver_id, group_id) values ($1, $2, $3)", [
        ids.get(r.giver.toLowerCase()),
        ids.get(r.receiver.toLowerCase()),
        groupId,
      ]);
    }
  });
  redirect(`/o/${adminToken}/envoyer`);
}

/* ---------- Connexion prénom + code ---------- */

export async function loginWithPin(code: string, _: FormState, form: FormData): Promise<FormState> {
  const group = await getGroupByCode(code);
  if (!group) return { error: "Ce groupe n'existe pas." };
  const pid = String(form.get("participant") ?? "");
  const pin = String(form.get("pin") ?? "").replace(/\D/g, "");
  if (!pid) return { error: "Choisis ton prénom." };
  if (pin.length !== 4) return { error: "Le code a 4 chiffres.", value: pid };
  if (!(await rateLimit("login", 30, 900))) return { error: TOO_MANY, value: pid };
  const db = await getDb();
  // Check and count the attempt in one statement: the row lock makes simultaneous
  // attempts wait for each other, so the limit of 5 cannot be bypassed in parallel.
  const [p] = await db.query<{ token: string; ok: boolean; pin_failures: number }>(
    `update participants
       set pin_failures = case when pin = $3 then 0 else pin_failures + 1 end
     where id = $1 and group_id = $2 and pin_failures < $4
     returning token, (pin = $3) as ok, pin_failures`,
    [pid, group.id, pin, MAX_PIN_FAILURES],
  );
  if (!p) {
    const [exists] = await db.query("select 1 from participants where id = $1 and group_id = $2", [pid, group.id]);
    if (!exists) return { error: "Prénom introuvable." };
    return { error: "Trop d'essais. Demande à l'organisateur de débloquer ton prénom.", value: pid };
  }
  if (!p.ok) {
    const left = MAX_PIN_FAILURES - p.pin_failures;
    return {
      error: left > 0 ? `Code incorrect. Il te reste ${left} essai${left > 1 ? "s" : ""}.` : "Code incorrect. Ton prénom est bloqué : contacte l'organisateur.",
      value: pid,
    };
  }
  redirect(`/p/${p.token}`);
}

/* ---------- Numéros et envoi des codes ---------- */

export async function updatePhone(adminToken: string, participantId: string, _: FormState, form: FormData): Promise<FormState> {
  const group = await adminGroup(adminToken);
  const phone = normalizePhone(String(form.get("phone") ?? ""), String(form.get("country") ?? "237"));
  if (phone === null) return { error: "Numéro invalide. Exemple : 690 12 34 56 ou +237 690 12 34 56" };
  const db = await getDb();
  await db.query("update participants set phone = $3 where id = $1 and group_id = $2", [
    participantId,
    group.id,
    phone || null,
  ]);
  refresh();
  return { ok: true };
}

export async function markCodeSent(adminToken: string, participantId: string, sent: boolean) {
  const group = await adminGroup(adminToken);
  const db = await getDb();
  await db.query(
    `update participants set code_sent_at = ${sent ? "now()" : "null"} where id = $1 and group_id = $2`,
    [participantId, group.id],
  );
  refresh();
}

export async function unlockPin(adminToken: string, participantId: string) {
  const group = await adminGroup(adminToken);
  const db = await getDb();
  await db.query("update participants set pin_failures = 0 where id = $1 and group_id = $2", [participantId, group.id]);
  refresh();
}

export async function clearPhones(adminToken: string) {
  const group = await adminGroup(adminToken);
  const db = await getDb();
  await db.query("update participants set phone = null where group_id = $1", [group.id]);
  refresh();
}

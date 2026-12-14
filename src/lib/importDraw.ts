// Parsing and checking a draw made outside the app ("who gives to whom").
// Pure functions: used by the import page (preview) and by the server (final check).

export type ImportRow = { giver: string; receiver: string; phone: string };
export type ParseResult = { rows: ImportRow[]; errors: string[] };

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const key = (s: string) => clean(s).toLowerCase();

/**
 * Accepts one assignment per line, from a spreadsheet export or pasted text:
 *   "Joachim;Marie"   "Joachim,Marie,690000000"   "1<TAB>Joachim<TAB>Marie"   "Joachim -> Marie"
 * An optional leading number column and header lines are ignored.
 */
export function parseImport(text: string): ParseResult {
  const rows: ImportRow[] = [];
  const errors: string[] = [];
  const lines = text.replace(/^﻿/, "").split(/\r?\n/);

  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    let cells = line
      .split(/\s*(?:;|\t|,|->|→|=>)\s*/)
      .map((c) => c.replace(/^"(.*)"$/, "$1").trim());
    if (/^\d+$/.test(cells[0] ?? "")) cells = cells.slice(1);
    cells = cells.filter((c, idx) => c !== "" || idx < 2);
    const [giver = "", receiver = "", phone = ""] = cells;
    const head = `${giver} ${receiver}`.toLowerCase();
    if (/participant|donneur|offre|ami invisible|receveur|nom/.test(head) && rows.length === 0) return;
    if (!giver || !receiver) {
      errors.push(`Ligne ${i + 1} : il faut deux prénoms (« ${line.slice(0, 40)} »).`);
      return;
    }
    rows.push({ giver: clean(giver), receiver: clean(receiver), phone: phone.trim() });
  });
  return { rows, errors };
}

/** Checks that the rows form a complete, valid draw. Returns error messages (empty when valid). */
export function validateImport(rows: ImportRow[]): string[] {
  const errors: string[] = [];
  if (rows.length < 3) errors.push("Il faut au moins 3 participants.");

  const givers = new Map<string, number>();
  const receivers = new Map<string, number>();
  for (const r of rows) {
    givers.set(key(r.giver), (givers.get(key(r.giver)) ?? 0) + 1);
    receivers.set(key(r.receiver), (receivers.get(key(r.receiver)) ?? 0) + 1);
    if (key(r.giver) === key(r.receiver)) errors.push(`${r.giver} se tire lui-même.`);
    if (clean(r.giver).length > 40 || clean(r.receiver).length > 40) errors.push("Un prénom dépasse 40 caractères.");
  }
  const name = (k: string) => rows.find((r) => key(r.giver) === k)?.giver ?? rows.find((r) => key(r.receiver) === k)?.receiver ?? k;
  for (const [k, n] of givers) if (n > 1) errors.push(`${name(k)} offre ${n} cadeaux (il en faut un seul).`);
  for (const [k, n] of receivers) if (n > 1) errors.push(`${name(k)} reçoit ${n} cadeaux (il en faut un seul).`);
  for (const k of receivers.keys()) {
    if (!givers.has(k)) errors.push(`${name(k)} reçoit un cadeau mais n'en offre aucun (vérifie l'orthographe).`);
  }
  for (const k of givers.keys()) {
    if (!receivers.has(k)) errors.push(`${name(k)} offre un cadeau mais n'en reçoit aucun (vérifie l'orthographe).`);
  }
  return [...new Set(errors)];
}

/**
 * Turns a phone number into the international digits WhatsApp links need.
 * Local numbers get the default country code (237 = Cameroun). Returns null if invalid, "" if empty.
 */
export function normalizePhone(raw: string, defaultCountry = "237"): string | null {
  const s = raw.trim();
  if (!s) return "";
  let digits = s.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  else if (digits.startsWith("00")) digits = digits.slice(2);
  else {
    digits = digits.replace(/^0+/, "");
    const cc = defaultCountry.replace(/\D/g, "");
    if (!digits.startsWith(cc) || digits.length <= 9) digits = cc + digits;
  }
  digits = digits.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15 ? digits : null;
}

export function formatPhone(digits: string | null): string {
  if (!digits) return "";
  if (digits.startsWith("237") && digits.length === 12) {
    const n = digits.slice(3);
    return `+237 ${n[0]} ${n.slice(1, 3)} ${n.slice(3, 5)} ${n.slice(5, 7)} ${n.slice(7)}`;
  }
  return `+${digits}`;
}

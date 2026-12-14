import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizePhone, parseImport, validateImport } from "../src/lib/importDraw.ts";

test("parses numbered table, header, separators and phone", () => {
  const text = [
    "N°;Participant;Ami invisible;WhatsApp",
    "1;Maman Hélène;Paul;690 12 34 56",
    "2\tPaul\tAwa",
    "Awa -> Maman Hélène",
    "",
  ].join("\n");
  const { rows, errors } = parseImport(text);
  assert.deepEqual(errors, []);
  assert.deepEqual(rows, [
    { giver: "Maman Hélène", receiver: "Paul", phone: "690 12 34 56" },
    { giver: "Paul", receiver: "Awa", phone: "" },
    { giver: "Awa", receiver: "Maman Hélène", phone: "" },
  ]);
  assert.deepEqual(validateImport(rows), []);
});

test("detects invalid draws", () => {
  const dupGive = parseImport("A;B\nA;C\nC;A").rows;
  assert.ok(validateImport(dupGive).some((e) => e.includes("offre 2")));
  const self = parseImport("A;A\nB;C\nC;B").rows;
  assert.ok(validateImport(self).some((e) => e.includes("lui-même")));
  const typo = parseImport("Marie;Paul\nPaul;Awa\nAwa;Mari").rows;
  assert.ok(validateImport(typo).length > 0);
  assert.ok(validateImport(parseImport("A;B\nB;A").rows).some((e) => e.includes("au moins 3")));
});

test("case-insensitive names", () => {
  assert.deepEqual(validateImport(parseImport("marie;Paul\npaul;AWA\nawa;Marie").rows), []);
});

test("normalizes phone numbers", () => {
  assert.equal(normalizePhone("690 12 34 56"), "237690123456");
  assert.equal(normalizePhone("+237 6 90 12 34 56"), "237690123456");
  assert.equal(normalizePhone("00237690123456"), "237690123456");
  assert.equal(normalizePhone("237690123456"), "237690123456");
  assert.equal(normalizePhone("+33 6 12 34 56 78"), "33612345678");
  assert.equal(normalizePhone(""), "");
  assert.equal(normalizePhone("12"), null);
});

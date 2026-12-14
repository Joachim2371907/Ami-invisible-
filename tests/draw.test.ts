import { test } from "node:test";
import assert from "node:assert/strict";
import { computeDraw, secureRandom } from "../src/lib/draw.ts";

function check(ids: string[], ex: Array<[string, string]>, res: Map<string, string>) {
  assert.equal(res.size, ids.length);
  assert.deepEqual(new Set(res.values()), new Set(ids), "everyone receives exactly once");
  for (const [g, r] of res) {
    assert.notEqual(g, r, "nobody draws themselves");
    for (const [a, b] of ex) {
      assert.ok(!(g === a && r === b) && !(g === b && r === a), `exclusion ${a}-${b} respected`);
    }
  }
}

test("valid draws for many sizes, repeated", () => {
  for (let n = 2; n <= 60; n++) {
    const ids = Array.from({ length: n }, (_, i) => `p${i}`);
    for (let k = 0; k < 20; k++) check(ids, [], computeDraw(ids, [])!);
  }
});

test("respects exclusions (couples)", () => {
  const ids = ["Thomas", "Marie", "Paul", "Awa", "Lucas", "Fatou"];
  const ex: Array<[string, string]> = [["Marie", "Paul"], ["Awa", "Lucas"], ["Thomas", "Fatou"]];
  for (let k = 0; k < 500; k++) check(ids, ex, computeDraw(ids, ex)!);
});

test("returns null when impossible", () => {
  // 3 people where A is excluded from both others: A can give to nobody.
  assert.equal(computeDraw(["A", "B", "C"], [["A", "B"], ["A", "C"]]), null);
  assert.equal(computeDraw(["A"], []), null);
  // 4 people forming two couples that are also excluded across: B-C, A-D => A can give B or C...
  const ids = ["A", "B", "C", "D"];
  const ex: Array<[string, string]> = [["A", "B"], ["A", "C"], ["A", "D"]];
  assert.equal(computeDraw(ids, ex), null);
});

test("is random: different results appear", () => {
  const ids = ["a", "b", "c", "d", "e"];
  const seen = new Set<string>();
  for (let k = 0; k < 200; k++) seen.add(JSON.stringify([...computeDraw(ids, [])!].sort()));
  assert.ok(seen.size > 10, `only ${seen.size} distinct draws`);
});

test("large group with many exclusions stays fast", () => {
  const ids = Array.from({ length: 300 }, (_, i) => `p${i}`);
  const ex: Array<[string, string]> = [];
  for (let i = 0; i < 300; i += 2) ex.push([`p${i}`, `p${i + 1}`]);
  const t = Date.now();
  check(ids, ex, computeDraw(ids, ex)!);
  assert.ok(Date.now() - t < 2000);
});

test("secure random stays in [0, 1) and the default draw works", () => {
  for (let i = 0; i < 10_000; i++) {
    const r = secureRandom();
    assert.ok(r >= 0 && r < 1);
  }
  const ids = ["a", "b", "c", "d", "e"];
  const result = computeDraw(ids, []);
  assert.ok(result);
  assert.equal(result.size, ids.length);
});

// Secret Santa draw: every participant gives exactly one gift and receives
// exactly one, never to themselves, and never across an exclusion
// (exclusions work both ways). Returns null when no valid draw exists.

import { randomBytes } from "node:crypto";

/** Cryptographically secure replacement for Math.random(), in [0, 1). */
export const secureRandom = () => randomBytes(6).readUIntBE(0, 6) / 2 ** 48;

export function computeDraw(
  ids: string[],
  exclusions: Array<[string, string]>,
  rand: () => number = secureRandom,
): Map<string, string> | null {
  if (ids.length < 2) return null;

  const forbidden = new Map<string, Set<string>>();
  for (const id of ids) forbidden.set(id, new Set([id]));
  for (const [a, b] of exclusions) {
    forbidden.get(a)?.add(b);
    forbidden.get(b)?.add(a);
  }

  const shuffle = <T>(arr: T[]): T[] => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // Hardest givers first keeps the search short; ties are shuffled.
  const givers = shuffle(ids).sort((x, y) => forbidden.get(y)!.size - forbidden.get(x)!.size);
  const options = new Map(givers.map((g) => [g, ids.filter((r) => !forbidden.get(g)!.has(r))]));
  if ([...options.values()].some((o) => o.length === 0)) return null;

  const result = new Map<string, string>();
  const taken = new Set<string>();
  let steps = 0;
  const LIMIT = 200_000;

  const place = (i: number): boolean => {
    if (i === givers.length) return true;
    if (++steps > LIMIT) return false;
    const giver = givers[i];
    for (const r of shuffle(options.get(giver)!)) {
      if (taken.has(r)) continue;
      taken.add(r);
      result.set(giver, r);
      if (place(i + 1)) return true;
      taken.delete(r);
      result.delete(giver);
    }
    return false;
  };

  return place(0) ? result : null;
}

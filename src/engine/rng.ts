/** Seeded generator (mulberry32). The state is one number, so it can live in the saved game. */
export interface Rng { seed: number }

export function next(r: Rng): number {
  r.seed = (r.seed + 0x6d2b79f5) | 0
  let t = r.seed
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export const range = (r: Rng, min: number, max: number): number => min + next(r) * (max - min)
export const int = (r: Rng, min: number, max: number): number => Math.floor(range(r, min, max + 1))
export const pick = <T>(r: Rng, list: readonly T[]): T => list[Math.floor(next(r) * list.length)]!

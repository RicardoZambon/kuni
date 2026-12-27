import { neighbours, PEACE_UNTIL, PLACES } from './data'
import { truceChance } from './orders'
import { count, fiefsOf, mapUnits, officerOf, postOfficers, roadLength, sumPosts } from './state'
import { type Clan, type Game, type Stores, type Units } from './types'

export const OATH_COST: Stores = { rice: 100, wood: 0, iron: 20 }
export const CALL_COST: Stores = { rice: 40, wood: 0, iron: 0 }
/** Moons between two calls to the ally. */
export const CALL_REST = 5
/** Nobody stays sworn to a clan with this many fiefs. */
export const OATH_LIMIT = 7

/** A known name makes the oath easier. */
export const oathChance = (g: Game, asking: number, other: number): number =>
  Math.min(0.9, truceChance(g, asking, other) * 0.8 + Math.min(0.3, g.clans[asking]!.renown / 200))

function distances(from: number): number[] {
  const far = PLACES.map(() => Infinity), open = [from]
  far[from] = 0
  while (open.length) {
    const at = open.shift()!
    for (const n of neighbours(at)) {
      const d = far[at]! + roadLength(at, n)!
      if (d < far[n]!) { far[n] = d; open.push(n) }
    }
  }
  return far
}

export interface Help { from: number; units: Units; moons: number; leader: number | null }
/** What the ally would send: men to stay in your fief, or a raid on an enemy. */
export function helpFor(g: Game, clanId: number, to: number): Help | null {
  const ally = g.clans[clanId]!.ally, target = g.fiefs[to]!
  if (ally == null || target.owner === null || target.owner === ally) return null
  const strike = target.owner !== clanId
  if (strike && g.moon < PEACE_UNTIL) return null
  const far = distances(to), clan = g.clans[ally]!
  let best: Help | null = null, top = 0
  for (const f of fiefsOf(g, ally)) {
    if (far[f.id]! > 6) continue
    const here = sumPosts(f.posts)
    const units = mapUnits((u) => (strike && (u === 'archer' || u === 'sapper') ? 0 : Math.floor(here[u] * (strike ? 0.45 : 0.25))))
    const leader = strike ? postOfficers(f.posts).find((id) => { const o = officerOf(clan, id)!; return o.wounded === 0 }) ?? null : null
    const men = count(units)
    if (men < 15 || (strike && leader === null)) continue
    const value = men / (2 + far[f.id]!)
    if (value > top) { top = value; best = { from: f.id, units, moons: far[f.id]!, leader } }
  }
  return best
}

export const CARAVAN_LOAD: Stores = { rice: 90, wood: 90, iron: 30 }
export const CARAVAN_MOONS = 3
export const caravanLimit = (clan: Clan): number => (clan.way === 'tide' ? 2 : 1)
export const caravanReturn = (clan: Clan, goods: keyof Stores): number => Math.round(CARAVAN_LOAD[goods] * (clan.way === 'tide' ? 1.05 : 0.7))

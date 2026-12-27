import { neighbours, PEACE_UNTIL, PLACES } from './data'
import { TRUCE_MOONS, truceChance } from './orders'
import { count, fiefsOf, log, mapUnits, officerOf, postOfficers, roadLength, sumPosts } from './state'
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

export const OFFER_MOONS = 4
/** Leaves an offer with another person. If the same offer already came from there, both agree at once. */
export function offer(g: Game, from: number, to: number, pact: 'truce' | 'oath'): boolean {
  const me = g.clans[from]!, other = g.clans[to]!
  if (me.offers?.some((x) => x.from === to && x.pact === pact)) { agree(g, from, to, pact); return true }
  const list = other.offers ??= []
  if (list.some((x) => x.from === from)) return false
  list.push({ from, pact, until: g.moon + OFFER_MOONS })
  log(g, { moon: g.moon, kind: 'offer', clan: to, other: from, pact })
  return true
}
export function agree(g: Game, a: number, b: number, pact: 'truce' | 'oath'): void {
  const x = g.clans[a]!, y = g.clans[b]!
  x.offers = x.offers?.filter((o) => o.from !== b)
  y.offers = y.offers?.filter((o) => o.from !== a)
  if (pact === 'truce') x.truces[b] = y.truces[a] = g.moon + TRUCE_MOONS
  else { x.ally = b; y.ally = a }
  const kind = pact
  log(g, { moon: g.moon, kind, clan: a, other: b, accepted: true })
  log(g, { moon: g.moon, kind, clan: b, other: a, accepted: true })
}

export interface Help { from: number; units: Units; moons: number; leader: number | null }
/** What the ally would send: men to stay in your fief, or a raid on an enemy. */
export function helpFor(g: Game, clanId: number, to: number): Help | null {
  if (g.help) return g.help[to] ?? null
  const ally = g.clans[clanId]!.ally, target = g.fiefs[to]!
  if (ally == null || target.owner === null || target.owner === ally || g.clans[ally]!.human) return null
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

import { copy, fiefsOf, inTruce, log, neighbours, newOfficer, sumPosts, usualPost } from './state'
import type { Clan, EventKey, Fief, Game, Stores } from './types'

export interface EventOption { cost?: Stores; apply: (g: Game, clan: Clan, fief: Fief) => void }
const cost = (rice: number, wood = 0, iron = 0): Stores => ({ rice, wood, iron })
const fame = (clan: Clan, n: number): void => { clan.renown = Math.max(0, clan.renown + n) }
const drill = (f: Fief, n: number): void => { f.drill = Math.min(100, f.drill + n) }

/** A foreign fief next to this one, or null. */
function foreign(g: Game, clan: Clan): Fief | null {
  for (const f of fiefsOf(g, clan.id)) {
    const n = neighbours(f.id).map((id) => g.fiefs[id]!).find((x) => x.owner !== null && x.owner !== clan.id)
    if (n) return n
  }
  return g.fiefs.find((f) => f.owner !== null && f.owner !== clan.id) ?? null
}

export const EVENTS: Record<EventKey, [EventOption, EventOption]> = {
  ronin: [
    { cost: cost(40), apply: (g, c, f) => {
      const o = newOfficer(g, 5)
      c.officers.push(o)
      f.posts.keep.officers.push(o.id)
      log(g, { moon: g.moon, kind: 'officer', clan: c.id, name: o.name })
    } },
    { apply: (_g, c) => fame(c, 1) },
  ],
  monks: [
    { cost: cost(50), apply: (_g, c, f) => { fame(c, 8); f.people += 15 } },
    { apply: (_g, c) => fame(c, -4) },
  ],
  taxes: [
    { cost: cost(40), apply: (_g, _c, f) => { f.people += 35 } },
    { apply: (_g, c, f) => { c.stores.rice += 55; f.people = Math.max(40, f.people - 25) } },
  ],
  smith: [
    { cost: cost(45), apply: (_g, c) => { c.stores.iron += 45 } },
    { cost: cost(20), apply: (_g, _c, f) => drill(f, 10) },
  ],
  bandits: [
    { apply: (_g, c, f) => {
      const post = f.posts[usualPost(f, 'spear')]
      post.units.spear = Math.max(0, post.units.spear - 6)
      c.xp += 20
      fame(c, 5)
    } },
    { cost: cost(30, 30), apply: () => {} },
  ],
  festival: [
    { cost: cost(45), apply: (_g, c, f) => { f.people += 20; fame(c, 6) } },
    { apply: (_g, _c, f) => drill(f, 6) },
  ],
  horses: [
    { cost: cost(50, 15), apply: (_g, _c, f) => { f.posts[usualPost(f, 'cavalry')].units.cavalry += 15 } },
    { apply: () => {} },
  ],
  deserters: [
    { apply: (_g, c, f) => { f.posts.keep.units.spear += 20; fame(c, -3) } },
    { apply: (_g, c) => fame(c, 6) },
  ],
  carpenters: [
    { cost: cost(35), apply: (_g, c, f) => { if (f.construction) f.construction.left = 1; else c.stores.wood += 70 } },
    { apply: () => {} },
  ],
  spy: [
    { apply: (g, c) => {
      const f = foreign(g, c)
      if (f) c.intel[f.id] = {
        moon: g.moon, tier: 3, total: Object.values(sumPosts(f.posts)).reduce((a, b) => a + b, 0), units: sumPosts(f.posts),
        posts: copy({ gate: f.posts.gate.units, wall: f.posts.wall.units, fields: f.posts.fields.units, keep: f.posts.keep.units }),
        buildings: { ...f.buildings }, owner: f.owner,
      }
    } },
    { cost: cost(20), apply: (g, c) => {
      const f = foreign(g, c)
      if (f?.owner != null && !inTruce(g, c.id, f.owner)) {
        c.truces[f.owner] = g.moon + 4
        g.clans[f.owner]!.truces[c.id] = g.moon + 4
        log(g, { moon: g.moon, kind: 'truce', clan: c.id, other: f.owner, accepted: true })
      }
    } },
  ],
}
export const EVENT_KEYS = Object.keys(EVENTS) as EventKey[]

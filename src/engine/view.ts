import { emptyBuildings } from './data'
import { helpFor } from './pacts'
import { canSeeMarch, copy, emptyPosts, emptyWings } from './state'
import type { Clan, Fief, Game, LogEntry, March } from './types'

/** The news that one clan may read. */
export function concerns(e: LogEntry, me: number): boolean {
  if (e.kind === 'battle') return e.clan === me || e.other === me || (e.mission === 'conquer' && e.won)
  if (e.kind === 'fallen') return true
  return e.clan === me
}

/**
 * The world as one clan may see it. It has the shape of a game, so the same screens and the same council work on it.
 * Everything is built from an empty form and filled with what is allowed. A new field stays hidden until somebody adds it here.
 */
export function viewFor(g: Game, me: number): Game {
  const view: Game = {
    version: g.version, seed: 0, moon: g.moon, difficulty: g.difficulty, tutorial: false, nextId: 0, outcome: g.outcome && { ...g.outcome },
    clans: g.clans.map((c) => (c.id === me ? copy(c) : stranger(c, me))),
    fiefs: g.fiefs.map((f) => (f.owner === me ? copy(f) : distant(f))),
    marches: g.marches.filter((m) => canSeeMarch(g, me, m)).map((m) => (m.clan === me ? copy(m) : seen(m, g.clans[me]!.ally === m.clan))),
    scouts: g.scouts.filter((s) => s.clan === me).map((s) => ({ ...s })),
    reports: copy(g.reports.filter((r) => r.attacker === me || r.defender === me)),
    log: copy(g.log.filter((e) => concerns(e, me))),
  }
  view.help = Object.fromEntries(g.fiefs.map((f) => { const h = helpFor(g, me, f.id); return [f.id, h && { ...h, leader: null }] }))
  return view
}

/** Names, colours, renown and oaths are public. The rest is not. */
function stranger(c: Clan, me: number): Clan {
  return {
    id: c.id, name: c.name, human: c.human, character: c.human ? 'balanced' : c.character, renown: c.renown, alive: c.alive, ally: c.ally ?? null,
    truces: c.truces[me] === undefined ? {} : { [me]: c.truces[me]! },
    stores: { rice: 0, wood: 0, iron: 0 }, attributes: { war: 0, command: 0, rule: 0, cunning: 0 }, points: 0, level: 1, xp: 0, way: 'stone',
    talents: [], talentChoices: 0, officers: [], intel: {}, event: null, hungry: false,
  }
}
const distant = (f: Fief): Fief => ({
  id: f.id, owner: f.owner, people: 0, buildings: emptyBuildings(), construction: null, training: [], posts: emptyPosts(), drill: 0, unrest: 0, steward: false,
})
/** A column on the road. Only an ally tells how many men it has. */
function seen(m: March, friend: boolean): March {
  const wings = emptyWings()
  if (friend) for (const w of ['gate', 'wall', 'fields'] as const) wings[w].units = { ...m.wings[w].units }
  return {
    id: m.id, clan: m.clan, from: m.from, to: m.to, left: m.left, total: m.total, mission: friend || m.mission === 'return' ? m.mission : 'conquer',
    wings, drill: 0, loot: { rice: 0, wood: 0, iron: 0 },
  }
}

import {
  BUILDING, CAPITAL, GROWTH, MAX_LEVEL, OFFICER_NAMES, PLACES, PLAYER_HOME, PLAYER_WORKS, RIVALS, SEASON, SEASONS, TERRAIN, TRAITS,
  UNIT, WAYS, emptyBuildings, neighbours, roadLength,
} from './data'
import { int, next, pick, type Rng } from './rng'
import {
  POSTS, UNITS, WINGS, type Building, type Buildings, type Character, type Clan, type Difficulty, type Fief, type Game, type Group, type Groups,
  type LogEntry, type March, type Officer, type Post, type Season, type Stores, type Talent, type Unit, type Units, type Way, type Wing,
} from './types'

export const noUnits = (): Units => ({ spear: 0, archer: 0, cavalry: 0, samurai: 0, sapper: 0 })
export const unitsOf = (part: Partial<Units>): Units => ({ ...noUnits(), ...part })
export const count = (u: Units): number => UNITS.reduce((sum, t) => sum + u[t], 0)
export const addUnits = (a: Units, b: Units): Units => mapUnits((t) => a[t] + b[t])
export const mapUnits = (f: (t: Unit) => number): Units => {
  const out = noUnits()
  for (const t of UNITS) out[t] = f(t)
  return out
}
export const emptyGroup = (): Group => ({ units: noUnits(), officers: [] })
export const emptyPosts = (): Groups<Post> => ({ gate: emptyGroup(), wall: emptyGroup(), fields: emptyGroup(), keep: emptyGroup() })
export const emptyWings = (): Groups<Wing> => ({ gate: emptyGroup(), wall: emptyGroup(), fields: emptyGroup() })
export const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

export const sumPosts = (posts: Groups<Post>): Units => POSTS.reduce((sum, p) => addUnits(sum, posts[p].units), noUnits())
export const sumWings = (wings: Groups<Wing>): Units => WINGS.reduce((sum, w) => addUnits(sum, wings[w].units), noUnits())
export const postOfficers = (posts: Groups<Post>): number[] => POSTS.flatMap((p) => posts[p].officers)
export const wingOfficers = (wings: Groups<Wing>): number[] => WINGS.flatMap((w) => wings[w].officers)

export const seasonOf = (moon: number): Season => SEASONS[Math.floor(((moon - 1) % 12) / 3)]!
export const yearOf = (moon: number): number => Math.floor((moon - 1) / 12) + 1
export const fiefsOf = (g: Game, clan: number): Fief[] => g.fiefs.filter((f) => f.owner === clan)
export const officerOf = (clan: Clan, id: number): Officer | undefined => clan.officers.find((o) => o.id === id)
export const lordOf = (clan: Clan): Officer => clan.officers.find((o) => o.lord)!
export const hasTalent = (clan: Clan, talent: Talent): boolean => clan.talents.includes(talent)
export const inTruce = (g: Game, a: number, b: number | null): boolean => b !== null && (g.clans[a]!.ally === b || (g.clans[a]!.truces[b] ?? 0) > g.moon)

export const canPay = (s: Stores, c: Stores): boolean => s.rice >= c.rice && s.wood >= c.wood && s.iron >= c.iron
export const pay = (s: Stores, c: Stores): void => { s.rice -= c.rice; s.wood -= c.wood; s.iron -= c.iron }
export const earn = (s: Stores, c: Stores): void => { s.rice += c.rice; s.wood += c.wood; s.iron += c.iron }

export const DEFENCES: Building[] = ['walls', 'gate', 'towers', 'traps']

export function buildCost(clan: Clan, building: Building, level: number): Stores {
  let k = GROWTH ** level
  if (hasTalent(clan, 'mason')) k *= 0.8
  if (clan.way === 'stone' && DEFENCES.includes(building)) k *= 0.8
  const c = BUILDING[building].cost
  return { rice: Math.round(c.rice * k), wood: Math.round(c.wood * k), iron: Math.round(c.iron * k) }
}
export const buildMoons = (building: Building, level: number): number => BUILDING[building].moons + (level >= 3 ? 1 : 0)
export const levelLimit = (fief: Fief, building: Building): number =>
  building === 'keep' ? MAX_LEVEL : Math.min(MAX_LEVEL, fief.buildings.keep + 1)

export function trainCost(clan: Clan, unit: Unit, n: number): Stores {
  const k = (n / 10) * (clan.way === 'blade' && unit === 'samurai' ? 0.9 : 1)
  const c = UNIT[unit].cost
  return { rice: Math.ceil(c.rice * k), wood: Math.ceil(c.wood * k), iron: Math.ceil(c.iron * k) }
}
/** Men who can be in training at once. Horses need room in the stables. */
export const trainRoom = (fief: Fief, unit: Unit): number => {
  const used = fief.training.reduce((n, t) => n + t.count, 0)
  const room = 40 + 40 * fief.buildings.dojo - used
  if (unit !== 'cavalry') return Math.max(0, room)
  const horses = fief.training.filter((t) => t.unit === 'cavalry').reduce((n, t) => n + t.count, 0)
  return Math.max(0, Math.min(room, 30 * fief.buildings.stables - horses))
}

export const peopleLimit = (fief: Fief): number => 230 + 110 * fief.buildings.village
export const workersNeeded = (fief: Fief): number =>
  60 + 30 * (fief.buildings.paddies + fief.buildings.lumber + fief.buildings.mine)
export const labour = (fief: Fief): number => Math.min(1, fief.people / workersNeeded(fief))

export function income(g: Game, fief: Fief, season: Season = seasonOf(g.moon)): Stores {
  if (fief.owner === null) return { rice: 0, wood: 0, iron: 0 }
  const clan = g.clans[fief.owner]!
  const land = TERRAIN[PLACES[fief.id]!.terrain]
  let k = labour(fief) * (1 + clan.attributes.rule * 0.03) * (fief.unrest > 0 ? 0.5 : 1)
  if (!clan.human) k *= { calm: 0.8, even: 1, harsh: 1.2 }[g.difficulty]
  let rice = (14 + 16 * fief.buildings.paddies) * land.rice * SEASON[season].rice * k
  if (clan.way === 'field') rice *= 1.1
  if (hasTalent(clan, 'riceReform')) rice *= 1.15
  // The woods give game and chestnuts in every season.
  rice += 9 * fief.buildings.lumber * k
  return {
    rice: Math.round(rice),
    wood: Math.round((1 + 21 * fief.buildings.lumber) * land.wood * k),
    iron: Math.round((2 + 4.5 * fief.buildings.mine) * land.iron * k),
  }
}

const foodOf = (u: Units): number => UNITS.reduce((sum, t) => sum + u[t] * UNIT[t].food, 0)
export function upkeep(g: Game, clanId: number): number {
  const home = fiefsOf(g, clanId).reduce((sum, f) => sum + foodOf(sumPosts(f.posts)), 0)
  const away = g.marches.filter((m) => m.clan === clanId).reduce((sum, m) => sum + foodOf(sumWings(m.wings)), 0)
  const k = hasTalent(g.clans[clanId]!, 'quartermaster') ? 0.75 : 1
  return Math.round((home + away * 1.25 * SEASON[seasonOf(g.moon)].food) * k)
}
export function clanIncome(g: Game, clanId: number, season?: Season): Stores {
  const total = { rice: 0, wood: 0, iron: 0 }
  for (const f of fiefsOf(g, clanId)) earn(total, income(g, f, season))
  return total
}
export const armySize = (g: Game, clanId: number): number =>
  fiefsOf(g, clanId).reduce((n, f) => n + count(sumPosts(f.posts)), 0) +
  g.marches.filter((m) => m.clan === clanId).reduce((n, m) => n + count(sumWings(m.wings)), 0)

/** Men an officer can lead on a march. */
export const capacity = (clan: Clan, o: Officer): number => (o.lord ? 160 + clan.attributes.command * 30 : 90 + o.skill * 25)

export function marchMoons(g: Game, clanId: number, from: number, to: number, units: Units): number | null {
  const length = roadLength(from, to)
  if (length === null) return null
  let moons = length + SEASON[seasonOf(g.moon)].march
  if (count(units) > 0 && units.cavalry === count(units)) moons -= 1
  if (hasTalent(g.clans[clanId]!, 'nightMarch')) moons -= 1
  return Math.max(1, moons)
}

/** Moons of warning before an enemy march arrives. */
export const warning = (fief: Fief): number => 1 + Math.ceil(fief.buildings.shinobi / 2)
export const canSeeMarch = (g: Game, clanId: number, m: March): boolean =>
  g.clans[clanId]!.ally === m.clan || m.clan === clanId || (m.clan < 0 && g.fiefs[m.to]!.owner === clanId) || (m.mission !== 'return' && g.fiefs[m.to]!.owner === clanId && m.left <= warning(g.fiefs[m.to]!))

export const officerLimit = (g: Game, clanId: number): number =>
  3 + Math.floor(fiefsOf(g, clanId).length / 2) + (hasTalent(g.clans[clanId]!, 'greatHouse') ? 2 : 0)
export const HIRE_COST: Stores = { rice: 90, wood: 0, iron: 15 }

export function newOfficer(g: Game, skill: number): Officer {
  const used = new Set(g.clans.flatMap((c) => c.officers.map((o) => o.name)))
  const free = OFFICER_NAMES.filter((n) => !used.has(n))
  return {
    id: g.nextId++, name: free.length ? pick(g, free) : `${pick(g, OFFICER_NAMES)} II`, lord: false,
    skill, trait: pick(g, TRAITS), xp: 0, wounded: 0,
  }
}

export const xpNeeded = (level: number): number => 40 + level * 35
export function log(g: Game, entry: LogEntry): void {
  g.log.push(entry)
  if (g.log.length > 300) g.log.splice(0, g.log.length - 300)
}

/** Men who can fight well inside the keep. More men get in each other's way. */
export const keepRoom = (level: number): number => 40 + 30 * level

/** The post where new men of this type go: where most of their kind already stand. */
export function usualPost(fief: Fief, unit: Unit): Post {
  let best: Post = { spear: 'gate', archer: 'wall', cavalry: 'fields', samurai: 'keep', sapper: 'keep' }[unit] as Post
  let most = 0
  for (const p of POSTS) if (fief.posts[p].units[unit] > most) { most = fief.posts[p].units[unit]; best = p }
  return best
}

export interface Setup {
  seed: number
  difficulty: Difficulty
  tutorial: boolean
  clanName: string
  lordName: string
  way: Way
  /** False only in the simulator, where a computer plays this seat. */
  human?: boolean
  character?: Character
  /** People who take the other seats, in order from seat 1. Computers play the rest. */
  others?: { clanName: string; lordName: string; way: Way }[]
}

const RIVAL_WAY: Record<Character, Way> = { fierce: 'blade', patient: 'stone', raider: 'blade', rich: 'tide', sly: 'shadow', balanced: 'stone' }

export function newGame(setup: Setup): Game {
  const g: Game = {
    version: 1, seed: setup.seed | 0, moon: 1, difficulty: setup.difficulty, tutorial: setup.tutorial,
    clans: [], fiefs: [], marches: [], scouts: [], reports: [], log: [], nextId: 1, outcome: null,
  }
  g.fiefs = PLACES.map((_, id) => neutralFief(g, id))
  addClan(g, setup.clanName, setup.lordName, setup.character ?? 'balanced', setup.way, PLAYER_HOME, setup.human ?? true, PLAYER_WORKS)
  RIVALS.forEach((r, i) => {
    const person = setup.others?.[i]
    if (person) addClan(g, person.clanName, person.lordName, 'balanced', person.way, r.home, true, PLAYER_WORKS)
    else addClan(g, r.name, r.lord, r.character, RIVAL_WAY[r.character], r.home, false, r.extra)
  })
  return g
}

function neutralFief(g: Rng & Game, id: number): Fief {
  const capital = id === CAPITAL
  const b = emptyBuildings()
  Object.assign(b, { keep: 1, paddies: int(g, 1, 2), lumber: int(g, 0, 1), mine: int(g, 0, 1), village: 1, walls: int(g, 0, 1), gate: 1 })
  if (capital) Object.assign(b, { keep: 3, paddies: 3, lumber: 1, mine: 1, village: 3, dojo: 2, walls: 2, gate: 2, towers: 1 })
  const posts = emptyPosts()
  const k = capital ? 2.6 : 0.85 + next(g) * 0.4
  posts.gate.units.spear = Math.round(35 * k)
  posts.wall.units.archer = Math.round(25 * k)
  posts.fields.units.spear = Math.round(12 * k)
  posts.keep.units.samurai = Math.round(8 * k)
  return {
    id, owner: null, people: capital ? 420 : int(g, 180, 260), buildings: b, construction: null, training: [], posts,
    drill: capital ? 45 : 20, unrest: 0, steward: false,
  }
}

function addClan(g: Game, name: string, lordName: string, character: Character, way: Way, home: number, human: boolean, extra: Partial<Buildings> = {}): void {
  const id = g.clans.length
  const clan: Clan = {
    id, name, human, character, stores: { rice: 260, wood: 200, iron: 60 }, attributes: { ...WAYS[way] }, points: 0,
    level: 1, xp: 0, way, talents: [], talentChoices: 0, renown: 0, officers: [], intel: {}, truces: {}, event: null, alive: true, hungry: false,
  }
  clan.officers.push({ id: g.nextId++, name: lordName, lord: true, skill: 1, trait: null, xp: 0, wounded: 0 })
  g.clans.push(clan)
  clan.officers.push(newOfficer(g, 3))
  const f = g.fiefs[home]!
  Object.assign(f, { owner: id, people: 290, drill: 25, posts: emptyPosts() })
  f.buildings = { ...emptyBuildings(), keep: 1, paddies: 2, lumber: 1, mine: 1, village: 1, dojo: 1, walls: 1, gate: 1, ...extra }
  f.posts.gate.units.spear = 40
  f.posts.wall.units.archer = 30
  f.posts.keep.units.spear = 20
  f.posts.keep.officers.push(clan.officers[0]!.id)
  f.posts.gate.officers.push(clan.officers[1]!.id)
}

export { neighbours, roadLength }

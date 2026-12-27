import { CAPITAL, PEACE_UNTIL, UNIT } from './data'
import { hostOf, resolveBattle, terrainOf } from './battle'
import { next, type Rng } from './rng'
import { order, truceChance } from './orders'
import {
  capacity, clanIncome, count, emptyPosts, emptyWings, fiefsOf, hasTalent, HIRE_COST, inTruce, levelLimit, lordOf, mapUnits, neighbours,
  noUnits, officerLimit, officerOf, postOfficers, seasonOf, sumPosts, sumWings, trainRoom, unitsOf, upkeep, warning, workersNeeded, wingOfficers,
} from './state'
import {
  BUILDINGS, SEASONS_LIST, UNITS, WINGS, type Building, type Buildings, type Character, type Clan, type Fief, type Game, type Groups, type Intel,
  type Post, type Unit, type Units, type Wing,
} from './types'

interface Temper {
  /** Chance of victory needed before marching. */
  courage: number
  /** Share of the garrison that stays home. */
  guard: number
  /** Part of the rice income spent on soldiers. */
  army: number
  raids: number
  scouts: number
  build: Partial<Record<Building, number>>
  mix: Units
}
const TEMPER: Record<Character, Temper> = {
  balanced: { courage: 0.7, guard: 0.35, army: 0.85, raids: 0.15, scouts: 0.5, build: {}, mix: unitsOf({ spear: 34, archer: 26, cavalry: 14, samurai: 18, sapper: 6 }) },
  fierce: { courage: 0.64, guard: 0.25, army: 0.95, raids: 0.1, scouts: 0.45, build: { dojo: 1.5, walls: 0.6, towers: 0.5, traps: 0.4 }, mix: unitsOf({ spear: 30, archer: 14, cavalry: 12, samurai: 34, sapper: 7 }) },
  patient: { courage: 0.64, guard: 0.28, army: 0.95, raids: 0, scouts: 0.4, build: { walls: 1.7, gate: 1.6, towers: 1.6, traps: 1.3 }, mix: unitsOf({ spear: 36, archer: 38, cavalry: 4, samurai: 14, sapper: 6 }) },
  raider: { courage: 0.66, guard: 0.3, army: 0.95, raids: 0.6, scouts: 0.5, build: { stables: 1.8, walls: 0.8 }, mix: unitsOf({ spear: 24, archer: 18, cavalry: 40, samurai: 10, sapper: 6 }) },
  rich: { courage: 0.88, guard: 0.45, army: 0.62, raids: 0, scouts: 0.35, build: { paddies: 1.4, village: 1.4, lumber: 1.3, mine: 1.3 }, mix: unitsOf({ spear: 30, archer: 24, cavalry: 12, samurai: 26, sapper: 6 }) },
  sly: { courage: 0.62, guard: 0.28, army: 0.95, raids: 0.3, scouts: 0.9, build: { shinobi: 1.9, traps: 1.5 }, mix: unitsOf({ spear: 28, archer: 32, cavalry: 16, samurai: 16, sapper: 6 }) },
}
const BUILD: Record<Building, number> = {
  keep: 1.15, paddies: 1.5, lumber: 1, mine: 0.85, village: 1.2, dojo: 0.95, stables: 0.55, shinobi: 0.45, walls: 0.7, gate: 0.65, towers: 0.6, traps: 0.35,
}

/** The simulator uses these to test strategies. The game never sets them. */
export interface Rules { forbidBuildings?: Building[]; onlyUnits?: Unit[]; neverAttack?: boolean; neverDefend?: boolean; seeksOath?: boolean }
const rules = new Map<number, Rules>()
export const setRules = (clan: number, r: Rules | null): void => { if (r) rules.set(clan, r); else rules.delete(clan) }

/** A sensible place for every man. Used by computer clans and by the "arrange for me" button. */
export function suggestPosts(units: Units, officers: number[], clan?: Clan): Groups<Post> {
  const posts = emptyPosts()
  const spread = (t: Unit, shares: Partial<Record<Post, number>>, rest: Post): void => {
    let left = units[t]
    for (const [p, share] of Object.entries(shares) as [Post, number][]) {
      const n = Math.min(left, Math.floor(units[t] * share))
      posts[p].units[t] += n
      left -= n
    }
    posts[rest].units[t] += left
  }
  spread('spear', { wall: 0.15, fields: 0.35, keep: 0.2 }, 'gate')
  spread('archer', { gate: 0.45, keep: 0.1 }, 'wall')
  spread('cavalry', {}, 'fields')
  spread('samurai', { gate: 0.45, wall: 0.1 }, 'keep')
  spread('sapper', {}, 'keep')
  const ranked = [...officers].sort((a, b) => rank(b) - rank(a))
  const seats: Post[] = ['gate', 'wall', 'keep', 'fields']
  ranked.forEach((id, i) => posts[seats[i % 4]!].officers.push(id))
  return posts
  function rank(id: number): number {
    const o = clan && officerOf(clan, id)
    return o ? (o.wounded ? -1 : o.lord ? clan.attributes.command + 2 : o.skill) : 0
  }
}

/** What a clan believes stands in a fief today, from its last report. */
export function believed(g: Game, clanId: number, fief: number): { posts: Record<Post, Units>; buildings: Buildings; intel: Intel } | null {
  const intel = g.clans[clanId]!.intel[fief]
  if (!intel) return null
  const f = g.fiefs[fief]!
  const age = g.moon - intel.moon
  const growth = 1 + age * (f.owner === null ? 0.01 : 0.035)
  const units = intel.units ?? unitsOf({ spear: intel.total * 0.48, archer: intel.total * 0.32, cavalry: intel.total * 0.08, samurai: intel.total * 0.12 })
  let posts = intel.posts
  if (!posts) {
    const s = suggestPosts(mapUnits((t) => Math.round(units[t])), [])
    posts = { gate: s.gate.units, wall: s.wall.units, fields: s.fields.units, keep: s.keep.units }
  }
  const grown = Object.fromEntries(Object.entries(posts).map(([p, u]) => [p, mapUnits((t) => u[t] * growth)])) as Record<Post, Units>
  const guess = f.owner === null ? 1 : 2
  const buildings = intel.buildings ?? { ...f.buildings, keep: guess, walls: guess, gate: guess, towers: f.owner === null ? 0 : 1, traps: 0 }
  return { posts: grown, buildings, intel }
}

export interface Forecast { chance: number; losses: number; age: number; tier: 1 | 2 | 3 }

/** The council plays the battle several times with what the clan knows. */
export function forecast(g: Game, clanId: number, to: number, wings: Groups<Wing>, drill: number, mission: 'conquer' | 'raid', tries = 24): Forecast | null {
  const known = believed(g, clanId, to)
  if (!known) return null
  const clan = g.clans[clanId]!
  const men = count(sumWings(wings))
  if (men === 0) return null
  const host = (p: Post) => ({ units: known.posts[p], leader: g.fiefs[to]!.owner === null ? 0.97 : 1.05, nerve: 0.02, trait: null })
  const input = {
    mission, season: seasonOf(g.moon), terrain: terrainOf(to), attackDrill: drill, attackHungry: false, dread: hasTalent(clan, 'dreadBanner'),
    attack: { gate: hostOf(clan, wings.gate, true), wall: hostOf(clan, wings.wall, true), fields: hostOf(clan, wings.fields, true) },
    defence: { gate: host('gate'), wall: host('wall'), fields: host('fields'), keep: host('keep') },
    defenceDrill: g.fiefs[to]!.owner === null ? (to === CAPITAL ? 45 : 20) : 35, defenceHungry: false, lastStand: false, trapCraft: 1.1,
    works: { walls: known.buildings.walls, gate: known.buildings.gate, towers: known.buildings.towers, traps: known.buildings.traps, keep: known.buildings.keep },
  }
  const rng: Rng = { seed: g.moon * 7919 + to * 104729 + men }
  let wins = 0, left = 0
  for (let i = 0; i < tries; i++) {
    const r = resolveBattle(input, rng)
    if (r.won) wins++
    left += WINGS.reduce((n, w) => n + count(r.attackLeft[w]), 0)
  }
  return { chance: wins / tries, losses: Math.max(0, 1 - left / tries / men), age: g.moon - known.intel.moon, tier: known.intel.tier }
}

/** Ways to split an army into three wings. */
export function plans(units: Units, officers: number[], clan: Clan): Groups<Wing>[] {
  const make = (fields: Partial<Units>, wallShare: number): Groups<Wing> => {
    const w = emptyWings()
    for (const t of UNITS) {
      const f = Math.floor(units[t] * (fields[t] ?? 0))
      const wall = t === 'cavalry' ? 0 : Math.floor((units[t] - f) * wallShare)
      w.fields.units[t] = f
      w.wall.units[t] = wall
      w.gate.units[t] = units[t] - f - wall
    }
    const order: Wing[] = (['gate', 'wall', 'fields'] as Wing[]).sort((a, b) => count(w[b].units) - count(w[a].units))
    const used = order.filter((x) => count(w[x].units) > 0)
    ;[...officers].sort((a, b) => power(b) - power(a)).forEach((id, i) => w[used[i % Math.max(1, used.length)] ?? 'gate'].officers.push(id))
    return w
  }
  const power = (id: number): number => {
    const o = officerOf(clan, id)!
    return o.lord ? clan.attributes.war + 2 : o.skill
  }
  return [
    make({}, 0),
    make({ cavalry: 1 }, 0),
    make({ cavalry: 1 }, 1),
    make({ cavalry: 1, spear: 0.4, samurai: 0.25 }, 0),
    make({ cavalry: 1, spear: 0.25, archer: 0.25 }, 0.4),
  ]
}
export const raidPlan = (units: Units, officers: number[]): Groups<Wing> => {
  const w = emptyWings()
  w.fields = { units: { ...units }, officers: [...officers] }
  return w
}
export function bestPlan(g: Game, clanId: number, to: number, units: Units, officers: number[], drill: number, tries = 24): { wings: Groups<Wing>; forecast: Forecast } | null {
  let best: { wings: Groups<Wing>; forecast: Forecast } | null = null
  for (const wings of plans(units, officers, g.clans[clanId]!)) {
    const f = forecast(g, clanId, to, wings, drill, 'conquer', tries)
    if (f && (!best || f.chance - f.losses * 0.3 > best.forecast.chance - best.forecast.losses * 0.3)) best = { wings, forecast: f }
  }
  return best
}

const isBorder = (g: Game, clan: number, f: Fief): boolean => neighbours(f.id).some((n) => g.fiefs[n]!.owner !== clan)
const facesClan = (g: Game, clan: number, f: Fief): boolean =>
  neighbours(f.id).some((n) => { const o = g.fiefs[n]!.owner; return o !== null && o !== clan })
const men = (f: Fief): number => count(sumPosts(f.posts))

function chooseBuilding(g: Game, clan: Clan, f: Fief): Building | null {
  const t = TEMPER[clan.character], ban = rules.get(clan.id)?.forbidBuildings ?? []
  const border = facesClan(g, clan.id, f)
  const s = clan.stores
  let best: Building | null = null, top = 0
  for (const b of BUILDINGS) {
    const level = f.buildings[b]
    if (ban.includes(b) || level >= levelLimit(f, b)) continue
    let v = (BUILD[b] * (t.build[b] ?? 1)) / (1 + level * 0.8)
    if (b === 'keep') v = BUILD.keep * (Math.max(f.buildings.paddies, f.buildings.dojo, f.buildings.lumber) > level ? 1.1 : 0.5) / (1 + level * 0.35)
    if (['walls', 'gate', 'towers', 'traps'].includes(b)) v *= border ? 1.15 : 0.45
    if (['dojo', 'stables', 'shinobi'].includes(b) && !border) v *= 0.6
    if ((b === 'paddies' || b === 'village') && s.wood > 220) v *= 1.5
    // Wood builds everything, so a short store calls for more of it early.
    if (b === 'lumber') v *= s.wood < 150 && g.moon < 40 ? 1.4 : 0.7
    if (b === 'mine' && s.iron < 25) v *= 1.4
    if (b === 'village' && f.people < workersNeeded(f)) v *= 1.6
    if ((b === 'paddies' || b === 'lumber' || b === 'mine') && f.people < workersNeeded(f) + 10) v *= 0.35
    if (v > top) { top = v; best = b }
  }
  return best
}

/** Builds alone in one fief. The player can turn this on for each fief. */
export function steward(g: Game, clanId: number, f: Fief): void {
  if (f.construction) return
  const clan = g.clans[clanId]!
  const b = chooseBuilding(g, clan, f)
  if (b && clan.stores.rice > upkeep(g, clanId) * 2) order(g, clanId, { type: 'build', fief: f.id, building: b })
}

function train(g: Game, clan: Clan, t: Temper): void {
  const year = SEASONS_LIST.reduce((n, s) => n + clanIncome(g, clan.id, s).rice, 0) / 4
  const only = rules.get(clan.id)?.onlyUnits
  const mix = only ? mapUnits((u) => (only.includes(u) ? 1 : 0)) : t.mix
  const mixTotal = count(mix)
  const fiefs = fiefsOf(g, clan.id).filter((f) => f.unrest === 0)
    .sort((a, b) => Number(isBorder(g, clan.id, b)) - Number(isBorder(g, clan.id, a)) || b.people - a.people)
  let food = upkeep(g, clan.id) + fiefs.reduce((n, f) => n + f.training.reduce((m, x) => m + x.count * UNIT[x.unit].food, 0), 0)
  for (const f of fiefs) {
    for (let i = 0; i < 4; i++) {
      if (food > year * t.army || clan.stores.rice < food * 2 + 20) return
      const spare = f.people - Math.max(60, workersNeeded(f) * 0.75)
      if (spare < 10) break
      const have = fiefsOf(g, clan.id).reduce((u, x) => mapUnits((k) => u[k] + sumPosts(x.posts)[k] + x.training.filter((q) => q.unit === k).reduce((n, q) => n + q.count, 0)), noUnits())
      const total = Math.max(1, count(have))
      const wish = UNITS.filter((u) => mix[u] > 0).sort((a, b) => mix[b] / mixTotal - have[b] / total - (mix[a] / mixTotal - have[a] / total))
      const unit = wish.find((u) => trainRoom(f, u) >= 10 && order(g, clan.id, { type: 'train', fief: f.id, unit: u, count: 10 }).ok)
      if (!unit) break
      food += 10 * UNIT[unit].food
    }
  }
}

/** All orders of one computer clan for this moon. It sees only its own reports. */
/** With `keepHouse` it only builds, trains and guards, as the steward of a person who is away. */
export function playClan(g: Game, id: number, keepHouse = false): void {
  const clan = g.clans[id]!
  const t = TEMPER[clan.character]
  const rule = rules.get(id) ?? {}
  while (!keepHouse && clan.points > 0) {
    const wish = { fierce: ['war', 'command'], patient: ['command', 'rule'], raider: ['war', 'cunning'], rich: ['rule', 'command'], sly: ['cunning', 'war'], balanced: ['war', 'rule'] } as const
    const [a, b] = wish[clan.character]
    if (!order(g, id, { type: 'attribute', attribute: clan.attributes[a] <= clan.attributes[b] ? a : b }).ok &&
      !order(g, id, { type: 'attribute', attribute: 'command' }).ok && !order(g, id, { type: 'attribute', attribute: 'cunning' }).ok) break
  }
  while (!keepHouse && clan.talentChoices > 0) {
    const pickOf = { fierce: 0, patient: 2, raider: 0, rich: 1, sly: 2, balanced: 1 }[clan.character]
    const tier = [['vanguard', 'quartermaster', 'mason'], ['nightMarch', 'riceReform', 'openEyes'], ['dreadBanner', 'lastStand', 'greatHouse']] as const
    if (!order(g, id, { type: 'talent', talent: tier[clan.talents.length]![pickOf]! }).ok) break
  }
  const food = upkeep(g, id)
  for (const f of fiefsOf(g, id)) {
    if (f.construction || clan.stores.rice < food * 1.5) continue
    const b = chooseBuilding(g, clan, f)
    if (b) order(g, id, { type: 'build', fief: f.id, building: b })
  }
  // Spare rice buys what the works need.
  if (clan.stores.rice > food * 4 + 180) {
    const need = clan.stores.iron < 30 ? 'iron' : clan.stores.wood < 60 ? 'wood' : null
    if (need) order(g, id, { type: 'caravan', give: 'rice', get: need })
  }
  if (clan.stores.wood > 260) order(g, id, { type: 'caravan', give: 'wood', get: clan.stores.iron < 40 ? 'iron' : 'rice' })
  train(g, clan, t)
  if (!keepHouse && clan.officers.length < officerLimit(g, id) && clan.stores.rice > food * 3 + HIRE_COST.rice && clan.stores.iron > 30) {
    const home = fiefsOf(g, id).filter((f) => isBorder(g, id, f)).sort((a, b) => men(b) - men(a))[0]
    if (home) order(g, id, { type: 'hire', fief: home.id })
  }
  if (!keepHouse) scout(g, clan, t)
  const threatened = new Set(g.marches.filter((m) => m.clan !== id && g.fiefs[m.to]!.owner === id && m.mission !== 'return' && m.left <= warning(g.fiefs[m.to]!)).map((m) => m.to))
  if (rule.seeksOath) befriend(g, clan, threatened)
  if (!rule.neverAttack && !keepHouse) attack(g, clan, t, threatened)
  if (!keepHouse) gather(g, clan, threatened)
  for (const f of fiefsOf(g, id)) {
    if (rule.neverDefend) {
      const posts = emptyPosts()
      posts.keep = { units: sumPosts(f.posts), officers: postOfficers(f.posts) }
      order(g, id, { type: 'post', fief: f.id, posts })
    } else order(g, id, { type: 'post', fief: f.id, posts: suggestPosts(sumPosts(f.posts), postOfficers(f.posts), clan) })
  }
}

/** Used by the simulator only: looks for an ally and calls it as often as it can. */
function befriend(g: Game, clan: Clan, threatened: Set<number>): void {
  if (clan.ally == null) {
    const rival = g.clans.filter((c) => c.id !== clan.id && c.alive).sort((a, b) => truceChance(g, clan.id, b.id) - truceChance(g, clan.id, a.id))[0]
    if (!rival || clan.stores.rice < 200) return
    order(g, clan.id, inTruce(g, clan.id, rival.id) ? { type: 'oath', clan: rival.id } : { type: 'truce', clan: rival.id })
    return
  }
  const enemy = g.fiefs.filter((f) => f.owner !== null && f.owner !== clan.id && neighbours(f.id).some((n) => g.fiefs[n]!.owner === clan.id))
  for (const to of [...threatened, ...enemy.map((f) => f.id), ...fiefsOf(g, clan.id).map((f) => f.id)]) if (order(g, clan.id, { type: 'call', to }).ok) return
}

function scout(g: Game, clan: Clan, t: Temper): void {
  for (const f of fiefsOf(g, clan.id)) {
    for (const n of neighbours(f.id)) {
      const target = g.fiefs[n]!
      if (target.owner === clan.id || inTruce(g, clan.id, target.owner)) continue
      const age = clan.intel[n] ? g.moon - clan.intel[n]!.moon : 99
      if (age < (target.owner === null ? 7 : 4) || clan.stores.rice < 60) continue
      if (next(g) < t.scouts) order(g, clan.id, { type: 'scout', from: f.id, to: n })
    }
  }
}

function attack(g: Game, clan: Clan, t: Temper, threatened: Set<number>): void {
  const id = clan.id
  type Choice = { from: number; to: number; mission: 'conquer' | 'raid'; wings: Groups<Wing>; value: number }
  let best: Choice | null = null
  const largest = Math.max(...g.clans.map((c) => fiefsOf(g, c.id).length))
  for (const f of fiefsOf(g, id)) {
    if (threatened.has(f.id)) continue
    const officers = postOfficers(f.posts).filter((o) => officerOf(clan, o)!.wounded === 0)
    if (!officers.length) continue
    const all = sumPosts(f.posts)
    const guard = facesClan(g, id, f) ? t.guard : t.guard * 0.5
    let force = mapUnits((u) => Math.floor(all[u] * (1 - (u === 'archer' ? Math.min(0.8, guard * 1.3) : u === 'sapper' ? 0 : guard))))
    // One officer stays when there are enough.
    const going = officers.length > 2 ? officers.sort((a, b) => officerOf(clan, b)!.skill - officerOf(clan, a)!.skill).slice(0, 2) : officers.slice(0, Math.max(1, officers.length - 1))
    if (officers.length > 1 && going.every((o) => o !== lordOf(clan).id) && clan.character === 'fierce') going[0] = officers.find((o) => o === lordOf(clan).id) ?? going[0]!
    const room = going.reduce((n, o) => n + capacity(clan, officerOf(clan, o)!), 0)
    if (count(force) > room) { const k = room / count(force); force = mapUnits((u) => Math.floor(force[u] * k)) }
    if (count(force) < 40) continue
    for (const n of neighbours(f.id)) {
      const target = g.fiefs[n]!
      if (target.owner === id || inTruce(g, id, target.owner) || (target.owner !== null && g.moon < PEACE_UNTIL)) continue
      if (g.marches.some((m) => m.clan === id && m.to === n && m.mission !== 'return')) continue
      const intel = clan.intel[n]
      if (!intel || g.moon - intel.moon > (target.owner === null ? 12 : 7) || intel.total > count(force) * 2.2) continue
      const giant = target.owner !== null && fiefsOf(g, target.owner).length === largest && largest >= 5
      const need = t.courage - (giant ? 0.12 : 0) - (g.moon > 40 ? 0.08 : 0)
      const plan = bestPlan(g, id, n, force, going, f.drill, 6)
      if (plan && plan.forecast.chance >= need) {
        const value = (1 + (n === CAPITAL ? 0.6 : 0) + (giant ? 0.6 : 0) + (target.owner !== null ? 0.2 : 0)) * plan.forecast.chance * (1.2 - plan.forecast.losses)
        if (!best || value > best.value) best = { from: f.id, to: n, mission: 'conquer', wings: plan.wings, value }
      } else if (target.owner !== null && t.raids > 0 && next(g) < t.raids) {
        const riders = { ...noUnits(), cavalry: Math.floor(all.cavalry * 0.9), spear: all.cavalry < 25 ? force.spear : 0 }
        if (count(riders) < 25) continue
        const wings = raidPlan(riders, going.slice(0, 1))
        const r = forecast(g, id, n, wings, f.drill, 'raid', 6)
        if (r && r.chance > 0.7 && count(riders) <= capacity(clan, officerOf(clan, going[0]!)!)) {
          const value = 0.45 * r.chance
          if (!best || value > best.value) best = { from: f.id, to: n, mission: 'raid', wings, value }
        }
      }
    }
  }
  if (best) order(g, id, { type: 'march', from: best.from, to: best.to, mission: best.mission, wings: best.wings })
}

/** Quiet fiefs send men toward the strongest border fief. */
function gather(g: Game, clan: Clan, threatened: Set<number>): void {
  const id = clan.id
  const own = fiefsOf(g, id)
  if (own.length < 2) return
  const front = own.filter((f) => isBorder(g, id, f)).sort((a, b) => Number(facesClan(g, id, b)) - Number(facesClan(g, id, a)) || men(b) - men(a))[0]
  if (!front) return
  const step = new Map<number, number>([[front.id, front.id]])
  const queue = [front.id]
  while (queue.length) {
    const at = queue.shift()!
    for (const n of neighbours(at)) if (g.fiefs[n]!.owner === id && !step.has(n)) { step.set(n, at); queue.push(n) }
  }
  for (const f of own) {
    const to = step.get(f.id)
    if (f === front || to === undefined || threatened.has(f.id)) continue
    const border = facesClan(g, id, f)
    const share = border ? 0 : isBorder(g, id, f) ? 0.5 : 0.8
    const officers = postOfficers(f.posts)
    const units = mapUnits((u) => Math.floor(sumPosts(f.posts)[u] * share))
    const leaders = border ? officers.slice(1) : officers
    if (count(units) < 25 && !leaders.length) continue
    const wings = raidPlan(count(units) >= 25 ? units : noUnits(), leaders)
    if (count(sumWings(wings)) + wingOfficers(wings).length > 0) order(g, id, { type: 'march', from: f.id, to, mission: 'move', wings })
  }
}

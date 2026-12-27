import { OATH_LIMIT } from './pacts'
import { CAPITAL, FIEFS_TO_WIN, LAST_MOON, SEASON, TALENT_LEVELS } from './data'
import { hostOf, resolveBattle, terrainOf, worksOf } from './battle'
import { EVENT_KEYS } from './events'
import { next, pick, range } from './rng'
import { playClan, steward, suggestPosts } from './ai'
import {
  armySize, canSeeMarch, clanIncome, count, earn, emptyGroup, emptyPosts, emptyWings, fiefsOf, hasTalent, inTruce, log, lordOf,
  mapUnits, noUnits, officerOf, peopleLimit, postOfficers, seasonOf, sumPosts, sumWings, upkeep, usualPost, warning, wingOfficers, xpNeeded,
} from './state'
import { POSTS, UNITS, WINGS, type Clan, type Fief, type Game, type Intel, type March, type Units } from './types'

/** Bandits of the first game march under this id. */
export const BANDITS = -1

export function gainXp(g: Game, clan: Clan, n: number): void {
  clan.xp += Math.round(n)
  while (clan.level < 10 && clan.xp >= xpNeeded(clan.level)) {
    clan.xp -= xpNeeded(clan.level)
    clan.level++
    clan.points++
    if (TALENT_LEVELS.includes(clan.level)) clan.talentChoices++
    log(g, { moon: g.moon, kind: 'level', clan: clan.id, level: clan.level })
  }
}

/** Computer clans give their orders, then one moon passes. */
export function endMoon(g: Game): void {
  if (g.outcome) return
  for (const c of g.clans) if (c.alive && (!c.human || c.away)) playClan(g, c.id, c.human)
  advance(g)
}

/** One moon passes. No clan gives orders here. */
export function advance(g: Game): void {
  if (g.outcome) return
  for (const c of g.clans) if (c.alive) feed(g, c)
  for (const f of g.fiefs) work(g, f)
  scouts(g)
  for (const m of [...g.marches].sort((a, b) => a.id - b.id)) {
    if (!g.marches.includes(m)) continue
    m.left--
    if (m.left <= 0) arrive(g, m)
  }
  for (const f of g.fiefs) season(g, f)
  caravans(g)
  oaths(g)
  for (const c of g.clans) for (const o of c.officers) if (o.wounded > 0) o.wounded--
  g.moon++
  if (g.tutorial && g.moon === 3) bandits(g)
  announce(g)
  events(g)
  finish(g)
}

function feed(g: Game, c: Clan): void {
  earn(c.stores, clanIncome(g, c.id))
  c.stores.rice -= upkeep(g, c.id)
  c.hungry = c.stores.rice < 0
  if (c.hungry) {
    c.stores.rice = 0
    let gone = 0
    const leave = (u: Units): Units => mapUnits((t) => { const n = Math.ceil(u[t] * 0.08); gone += n; return u[t] - n })
    for (const f of fiefsOf(g, c.id)) for (const p of POSTS) f.posts[p].units = leave(f.posts[p].units)
    for (const m of g.marches) if (m.clan === c.id) for (const w of WINGS) m.wings[w].units = leave(m.wings[w].units)
    if (gone > 0) log(g, { moon: g.moon, kind: 'hunger', clan: c.id, count: gone })
  }
  if (g.fiefs[CAPITAL]!.owner === c.id) c.renown += 1
}

function work(g: Game, f: Fief): void {
  if (f.owner === null) return
  const clan = g.clans[f.owner]!
  if (f.construction && --f.construction.left <= 0) {
    const building = f.construction.building
    f.construction = null
    const level = ++f.buildings[building]
    if (building === 'keep') clan.renown += 4
    gainXp(g, clan, 4 + 2 * level)
    log(g, { moon: g.moon, kind: 'built', clan: clan.id, fief: f.id, building, level })
  }
  for (const t of f.training) t.left--
  for (const t of f.training.filter((x) => x.left <= 0)) {
    const have = count(sumPosts(f.posts))
    const fresh = 12 + 6 * f.buildings.dojo + (t.unit === 'cavalry' ? 4 * f.buildings.stables : 0)
    f.drill = (f.drill * have + fresh * t.count) / (have + t.count)
    f.posts[usualPost(f, t.unit)].units[t.unit] += t.count
    log(g, { moon: g.moon, kind: 'trained', clan: clan.id, fief: f.id, unit: t.unit, count: t.count })
  }
  f.training = f.training.filter((x) => x.left > 0)
  if (f.steward && clan.human && !clan.away) steward(g, clan.id, f)
}

function season(g: Game, f: Fief): void {
  const room = peopleLimit(f) - f.people
  const k = SEASON[seasonOf(g.moon)].growth
  if (room > 0) f.people += Math.min(room, Math.round((3 + room * 0.05) * k))
  else f.people += Math.ceil(room * 0.1)
  if (f.unrest > 0) f.unrest--
  if (f.owner === null) {
    // Free fiefs slowly grow wary.
    if (g.moon % 4 === 0) f.posts.gate.units.spear += 3
    if (g.moon % 6 === 0) f.posts.wall.units.archer += 3
    return
  }
  const clan = g.clans[f.owner]!
  const master = postOfficers(f.posts).some((id) => officerOf(clan, id)?.trait === 'drillmaster')
  const goal = Math.min(100, 20 + 13 * f.buildings.dojo + (master ? 12 : 0))
  if (f.drill < goal) f.drill = Math.min(goal, f.drill + (master ? 5 : 3))
}

function scouts(g: Game): void {
  for (const s of g.scouts) s.left--
  for (const s of g.scouts.filter((x) => x.left <= 0)) {
    const clan = g.clans[s.clan]!, target = g.fiefs[s.to]!
    if (target.owner === s.clan || !clan.alive) continue
    const watcher = target.owner === null ? null : g.clans[target.owner]!
    const score = 0.55 + g.fiefs[s.from]!.buildings.shinobi * 0.45 + clan.attributes.cunning * 0.15 + (hasTalent(clan, 'openEyes') ? 1 : 0) -
      target.buildings.shinobi * 0.4 - (watcher ? watcher.attributes.cunning * 0.08 : 0) + range(g, 0, 1.8)
    const tier = score < 0.75 ? 0 : score < 1.5 ? 1 : score < 2.4 ? 2 : 3
    if (tier === 0) {
      if (watcher) log(g, { moon: g.moon, kind: 'spyCaught', clan: watcher.id, other: s.clan, fief: s.to })
    } else clan.intel[s.to] = look(g, target, tier as 1 | 2 | 3)
    log(g, { moon: g.moon, kind: 'scouted', clan: s.clan, fief: s.to, tier })
  }
  g.scouts = g.scouts.filter((x) => x.left > 0)
}

export function look(g: Game, f: Fief, tier: 1 | 2 | 3): Intel {
  const real = sumPosts(f.posts)
  const blur = tier === 1 ? 0.35 : 0.15
  const units = tier === 1 ? null : tier === 3 ? real : mapUnits((t) => Math.round((real[t] * range(g, 1 - blur, 1 + blur)) / 5) * 5)
  const total = units ? count(units) : Math.max(10, Math.round((count(real) * range(g, 1 - blur, 1 + blur)) / 10) * 10)
  return {
    moon: g.moon, tier, total, units, owner: f.owner,
    posts: tier === 3 ? { gate: { ...f.posts.gate.units }, wall: { ...f.posts.wall.units }, fields: { ...f.posts.fields.units }, keep: { ...f.posts.keep.units } } : null,
    buildings: tier === 1 ? null : { ...f.buildings },
  }
}

function join(g: Game, f: Fief, m: March): void {
  const men = sumWings(m.wings), have = count(sumPosts(f.posts))
  if (count(men) > 0) f.drill = (f.drill * have + m.drill * count(men)) / (have + count(men))
  for (const t of UNITS) if (men[t] > 0) f.posts[usualPost(f, t)].units[t] += men[t]
  f.posts.keep.officers.push(...wingOfficers(m.wings))
  log(g, { moon: g.moon, kind: 'arrived', clan: m.clan, fief: f.id, count: count(men) })
}

function arrive(g: Game, m: March): void {
  const f = g.fiefs[m.to]!
  const clan = m.clan === BANDITS ? null : g.clans[m.clan]!
  if (clan && m.mission === 'move' && f.owner !== null && f.owner === clan.ally) {
    remove(g, m)
    join(g, f, m)
    log(g, { moon: g.moon, kind: 'gift', clan: f.owner, other: clan.id, fief: f.id, count: count(sumWings(m.wings)) })
    return
  }
  if (clan && (m.mission === 'move' || m.mission === 'return')) {
    const home = f.owner === m.clan ? f : fiefsOf(g, m.clan)[0]
    remove(g, m)
    if (!home) return
    earn(clan.stores, m.loot)
    join(g, home, m)
    return
  }
  if (clan && f.owner === m.clan) { remove(g, m); join(g, f, m); return }
  if (clan && inTruce(g, m.clan, f.owner)) { goHome(g, m); return }
  battle(g, m, f, clan)
}

const remove = (g: Game, m: March): void => { g.marches = g.marches.filter((x) => x !== m) }
function goHome(g: Game, m: March): void {
  const moons = Math.max(1, m.total)
  Object.assign(m, { from: m.to, to: m.from, mission: 'return', left: moons, total: moons })
}

function battle(g: Game, m: March, f: Fief, clan: Clan | null): void {
  const mission = m.mission as 'conquer' | 'raid'
  const enemy = f.owner === null ? null : g.clans[f.owner]!
  const now = seasonOf(g.moon)
  const lordHome = !!enemy && postOfficers(f.posts).includes(lordOf(enemy).id)
  const r = resolveBattle({
    mission, season: now, terrain: terrainOf(f.id),
    attack: { gate: hostOf(clan, m.wings.gate, true), wall: hostOf(clan, m.wings.wall, true), fields: hostOf(clan, m.wings.fields, true) },
    attackDrill: m.drill, attackHungry: clan?.hungry ?? false, dread: !!clan && hasTalent(clan, 'dreadBanner'),
    defence: { gate: hostOf(enemy, f.posts.gate, false), wall: hostOf(enemy, f.posts.wall, false), fields: hostOf(enemy, f.posts.fields, false), keep: hostOf(enemy, f.posts.keep, false) },
    defenceDrill: f.drill, defenceHungry: enemy?.hungry ?? false, lastStand: !!enemy && lordHome && hasTalent(enemy, 'lastStand'),
    works: worksOf(f), trapCraft: 1 + (enemy?.attributes.cunning ?? 0) * 0.04,
  }, g)

  const attackersBefore = count(sumWings(m.wings)), defendersBefore = count(sumPosts(f.posts))
  const leaderName = (c: Clan | null, ids: number[]): string | null => {
    const list = c ? ids.map((id) => officerOf(c, id)!).filter(Boolean) : []
    return (list.find((o) => o.lord) ?? list.sort((a, b) => b.skill - a.skill)[0])?.name ?? null
  }
  const attackOfficers = wingOfficers(m.wings), defenceOfficers = postOfficers(f.posts)
  const loot = { rice: 0, wood: 0, iron: 0 }
  for (const w of WINGS) m.wings[w].units = r.attackLeft[w]
  for (const p of POSTS) f.posts[p].units = r.defenceLeft[p]
  if (r.breached.gate) f.buildings.gate = Math.max(0, f.buildings.gate - 1)
  if (r.breached.walls) f.buildings.walls = Math.max(0, f.buildings.walls - 1)
  if (r.trapsUsed && f.buildings.traps > 0) f.buildings.traps--

  const attackersLeft = count(sumWings(m.wings)), defendersLeft = count(sumPosts(f.posts))
  if (r.won) {
    if (enemy) {
      const share = mission === 'raid' ? 0.3 * SEASON[now].loot : 0.5 / Math.max(1, fiefsOf(g, enemy.id).length)
      const carry = mission === 'raid' ? attackersLeft * 1.2 : Infinity
      for (const k of ['rice', 'wood', 'iron'] as const) loot[k] = Math.max(0, Math.floor(enemy.stores[k] * share))
      const total = loot.rice + loot.wood + loot.iron
      if (total > carry) for (const k of ['rice', 'wood', 'iron'] as const) loot[k] = Math.floor((loot[k] * carry) / total)
      for (const k of ['rice', 'wood', 'iron'] as const) enemy.stores[k] -= loot[k]
    } else {
      loot.rice = Math.round(Math.min(attackersLeft * 0.8, 55) * SEASON[now].loot)
      loot.wood = 20
    }
  }

  const drillGain = (won: boolean): number => (won ? 8 : 4)
  m.drill = Math.min(100, m.drill + drillGain(r.won))
  f.drill = Math.min(100, f.drill + drillGain(!r.won))
  if (clan) {
    clan.renown = Math.max(0, clan.renown + (r.won ? (mission === 'raid' ? 4 : f.id === CAPITAL ? 25 : 14) : -3))
    gainXp(g, clan, (r.won ? 25 : 8) + (defendersBefore - defendersLeft) / 6)
    seasoned(g, clan, attackOfficers, r.won)
  }
  if (enemy) {
    enemy.renown = Math.max(0, enemy.renown + (r.won ? -4 : 9))
    gainXp(g, enemy, (r.won ? 6 : 22) + (attackersBefore - attackersLeft) / 6)
    seasoned(g, enemy, defenceOfficers, !r.won)
  }

  const id = g.nextId++
  g.reports.push({
    id, moon: g.moon, season: now, fief: f.id, attacker: clan?.id ?? null, defender: enemy?.id ?? null, mission, won: r.won, fronts: r.fronts,
    reasons: r.reasons, loot, attackLeader: leaderName(clan, attackOfficers), defenceLeader: leaderName(enemy, defenceOfficers),
  })
  if (g.reports.length > 120) g.reports.splice(0, g.reports.length - 120)
  log(g, { moon: g.moon, kind: 'battle', clan: clan?.id ?? null, other: enemy?.id ?? null, fief: f.id, report: id, won: r.won, mission })

  if (r.won && mission === 'conquer' && clan) conquer(g, m, f, clan, enemy, loot)
  else {
    if (clan) {
      if (attackersLeft > 0 || attackOfficers.length) { m.loot = loot; goHome(g, m) } else remove(g, m)
      if (!r.won || mission === 'raid') clan.intel[f.id] = look(g, f, 2)
    } else remove(g, m)
  }
}

function seasoned(g: Game, clan: Clan, ids: number[], won: boolean): void {
  for (const id of ids) {
    const o = officerOf(clan, id)
    if (!o) continue
    if (!o.lord) {
      o.xp += won ? 14 : 7
      if (o.skill < 10 && o.xp >= 12 * o.skill) { o.xp = 0; o.skill++ }
    }
    if (next(g) < (won ? 0.06 : 0.22)) {
      o.wounded = 3
      log(g, { moon: g.moon, kind: 'wounded', clan: clan.id, name: o.name })
    }
  }
}

function conquer(g: Game, m: March, f: Fief, clan: Clan, enemy: Clan | null, loot: March['loot']): void {
  const fled = postOfficers(f.posts)
  earn(clan.stores, loot)
  f.owner = clan.id
  f.construction = null
  f.training = []
  f.unrest = 4
  f.steward = false
  f.posts = emptyPosts()
  f.drill = m.drill
  const units = sumWings(m.wings)
  const officers = wingOfficers(m.wings)
  f.posts = suggestPosts(units, officers)
  remove(g, m)
  g.scouts = g.scouts.filter((s) => s.from !== f.id || s.clan === clan.id)
  delete clan.intel[f.id]
  if (!enemy) return
  const refuge = fiefsOf(g, enemy.id)[0]
  if (refuge) { refuge.posts.keep.officers.push(...fled); return }
  enemy.alive = false
  enemy.event = null
  g.marches = g.marches.filter((x) => x.clan !== enemy.id)
  g.scouts = g.scouts.filter((x) => x.clan !== enemy.id)
  log(g, { moon: g.moon, kind: 'fallen', clan: enemy.id })
}

function bandits(g: Game): void {
  const wings = emptyWings()
  wings.fields = { ...emptyGroup(), units: { ...noUnits(), spear: 34, archer: 10 } }
  const home = fiefsOf(g, 0)[0]
  if (!home) return
  g.marches.push({ id: g.nextId++, clan: BANDITS, from: 2, to: home.id, mission: 'raid', wings, drill: 5, left: 2, total: 2, loot: { rice: 0, wood: 0, iron: 0 } })
}

function caravans(g: Game): void {
  for (const c of g.clans) {
    if (!c.alive || !c.caravans?.length) continue
    for (const x of c.caravans) x.left--
    for (const x of c.caravans.filter((y) => y.left <= 0)) {
      c.stores[x.goods] += x.amount
      log(g, { moon: g.moon, kind: 'caravan', clan: c.id, goods: x.goods, amount: x.amount })
    }
    c.caravans = c.caravans.filter((x) => x.left > 0)
  }
}

/** An oath ends when one side falls or comes close to winning. A short truce follows. */
function oaths(g: Game): void {
  for (const c of g.clans) if (c.offers?.length) c.offers = c.offers.filter((o) => o.until > g.moon && g.clans[o.from]!.alive)
  for (const c of g.clans) {
    if (c.ally == null) continue
    const other = g.clans[c.ally]!
    if (c.alive && other.alive && fiefsOf(g, c.id).length < OATH_LIMIT && fiefsOf(g, other.id).length < OATH_LIMIT) continue
    c.ally = other.ally = null
    c.truces[other.id] = other.truces[c.id] = g.moon + 3
    log(g, { moon: g.moon, kind: 'oathOver', clan: c.id, other: other.id })
    log(g, { moon: g.moon, kind: 'oathOver', clan: other.id, other: c.id })
  }
}

function announce(g: Game): void {
  for (const m of g.marches) {
    const owner = g.fiefs[m.to]!.owner
    if (owner === null || m.clan === owner || m.mission === 'return') continue
    if (m.left === (m.clan === BANDITS ? m.total : Math.min(m.total, warning(g.fiefs[m.to]!))) && canSeeMarch(g, owner, m)) {
      log(g, { moon: g.moon, kind: 'incoming', clan: owner, other: m.clan === BANDITS ? null : m.clan, fief: m.to, left: m.left })
    }
  }
}

function events(g: Game): void {
  for (const c of g.clans) {
    if (!c.alive || !c.human || c.event || g.moon < 6) continue
    if (next(g) < 0.24) c.event = { key: pick(g, EVENT_KEYS), fief: pick(g, fiefsOf(g, c.id)).id }
  }
}

export const score = (g: Game, clan: number): number => g.clans[clan]!.renown + 15 * fiefsOf(g, clan).length

function finish(g: Game): void {
  const alive = g.clans.filter((c) => c.alive)
  const winner = alive.find((c) => fiefsOf(g, c.id).length >= FIEFS_TO_WIN)
  if (winner) { g.outcome = { winner: winner.id, reason: 'conquest' }; return }
  const people = g.clans.filter((c) => c.human)
  if (people.length && people.every((c) => !c.alive)) {
    g.outcome = { winner: ranking(g)[0]!, reason: 'conquest' }
    return
  }
  if (g.moon > LAST_MOON) g.outcome = { winner: ranking(g)[0]!, reason: 'renown' }
}
export const ranking = (g: Game): number[] =>
  g.clans.filter((c) => c.alive).map((c) => c.id).sort((a, b) => score(g, b) - score(g, a) || armySize(g, b) - armySize(g, a) || a - b)


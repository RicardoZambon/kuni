import { MATCHUP, ON_FRONT, PLACES, SEASON, TERRAIN, UNIT } from './data'
import { range, type Rng } from './rng'
import { addUnits, count, hasTalent, keepRoom, mapUnits, noUnits } from './state'
import {
  UNITS, type Clan, type Factor, type FactorKey, type Fief, type FrontReport, type Group, type Post, type Season, type Terrain,
  type Trait, type Unit, type Units, type Wing,
} from './types'

/** Troops with everything the battle needs to know about their leader. */
export interface Host { units: Units; leader: number; nerve: number; trait: Trait | null }

export interface BattleInput {
  mission: 'conquer' | 'raid'
  season: Season
  terrain: Terrain
  attack: Record<Wing, Host>
  attackDrill: number
  attackHungry: boolean
  /** Extra fear among the defenders (talent). */
  dread: boolean
  defence: Record<Post, Host>
  defenceDrill: number
  defenceHungry: boolean
  lastStand: boolean
  works: { walls: number; gate: number; towers: number; traps: number; keep: number }
  /** Multiplier for traps, from the cunning of the defending lord. */
  trapCraft: number
}

export interface BattleResult {
  won: boolean
  fronts: FrontReport[]
  reasons: Factor[]
  /** Living attackers by wing. */
  attackLeft: Record<Wing, Units>
  /** Living defenders by post. Empty when the fief falls. */
  defenceLeft: Record<Post, Units>
  breached: { walls: boolean; gate: boolean }
  trapsUsed: boolean
}

const WINGS_OF: Wing[] = ['gate', 'wall', 'fields']
const POSTS_OF: Post[] = ['gate', 'wall', 'fields', 'keep']
const EMPTY_FRONT = 1.3
/** Men who can fight side by side at a front. More men help less. */
export const WIDTH = { gate: 110, wall: 170 }
const RESERVE_ROUND = 2
const crowdPower = (men: number, width: number): number => (men > width ? Math.sqrt(width / men) : 1)
const PACE = 0.13
const TRAIT_UNIT: Partial<Record<Trait, Unit>> = { spearMaster: 'spear', archeryMaster: 'archer', rider: 'cavalry', duelist: 'samurai' }

export function hostOf(clan: Clan | null, group: Group, attacking: boolean): Host {
  let leader = clan ? 0.92 : 0.97
  let nerve = 0
  let trait: Trait | null = null
  for (const id of group.officers) {
    const o = clan?.officers.find((x) => x.id === id)
    if (!clan || !o || o.wounded > 0) continue
    const skill = o.lord ? (attacking ? clan.attributes.war : clan.attributes.command) : o.skill
    let power = 1 + skill * 0.025 + (o.lord ? 0.05 : 0)
    if (o.lord && attacking && hasTalent(clan, 'vanguard')) power += 0.1
    if (!attacking && o.trait === 'warden') power += 0.08
    if (power > leader) { leader = power; nerve = skill * 0.01; trait = o.trait }
  }
  return { units: { ...group.units }, leader, nerve, trait }
}

export const worksOf = (f: Fief): BattleInput['works'] => ({
  walls: f.buildings.walls, gate: f.buildings.gate, towers: f.buildings.towers, traps: f.buildings.traps, keep: f.buildings.keep,
})
export const terrainOf = (fief: number): Terrain => PLACES[fief]!.terrain

const COVER = {
  gate: (l: number) => 0.25 + 0.07 * l,
  wall: (l: number) => 0.28 + 0.07 * l,
  keep: (l: number) => 0.06 + 0.05 * l,
}
const STRENGTH = { gate: (l: number) => 45 + 50 * l, wall: (l: number) => 65 + 65 * l }

/**
 * Troops of several kinds cover each other. One kind alone gives 1. Four equal kinds give the most.
 * Sappers do not count, because they do not hold a line.
 */
export function mixPower(u: Units): number {
  const kinds = [u.spear, u.archer, u.cavalry, u.samurai], all = kinds.reduce((a, b) => a + b, 0)
  if (all <= 0) return 1
  return 1 + MIX * (1 / kinds.reduce((sum, n) => sum + (n / all) ** 2, 0) - 1)
}
const MIX = 0.13

interface Side {
  units: Units
  /** Multipliers by reason. Their product scales the damage of this side. */
  mult: Partial<Record<FactorKey, number>>
  trait: Trait | null
  breakAt: number
}
interface Front {
  front: Post
  season: Season
  cover: number
  strength: number
  towers: number
  /** Share of the attackers lost to traps before the first round. */
  traps: number
  maxRounds: number
  /** Men from the keep who join the defenders after the first rounds. */
  reserve?: Units
}

/** Damage per round of one side against the other, before the side multipliers. Men lost, by type. */
function strike(a: Units, b: Units, unitPower: (t: Unit) => number, matched = true): Units {
  const total = count(b)
  if (total <= 0) return noUnits()
  return mapUnits((to) => {
    if (b[to] <= 0) return 0
    let damage = 0
    for (const from of UNITS) damage += a[from] * UNIT[from].attack * unitPower(from) * (matched ? MATCHUP[from][to] : 1)
    return (damage * (b[to] / total) * PACE) / UNIT[to].tough
  })
}

const seasonPower = (s: Season, t: Unit): number => (t === 'archer' ? SEASON[s].archer : t === 'cavalry' ? SEASON[s].cavalry : 1)
const traitPower = (trait: Trait | null, t: Unit): number => (trait && TRAIT_UNIT[trait] === t ? 1.15 : 1)
const product = (m: Side['mult']): number => Object.values(m).reduce((p, v) => p * v, 1)
const clampEdge = (v: number): number => Math.max(-3, Math.min(3, Number.isFinite(v) ? v : Math.sign(v) * 3 || 0))

function fight(rng: Rng, att: Side, def: Side, front: Front): FrontReport & { attLeft: Units; defLeft: Units } {
  const place = ON_FRONT[front.front]
  const a0 = { ...att.units }, d0 = { ...def.units }
  let a = { ...a0 }, d = { ...d0 }
  const reserve = front.reserve && count(front.reserve) >= 1 ? front.reserve : null
  const allD = reserve ? addUnits(d0, reserve) : d0
  const factors: Factor[] = []
  const note = (key: FactorKey, edge: number): void => { if (Math.abs(edge) > 0.02) factors.push({ key, edge: clampEdge(edge) }) }

  const plain = () => 1
  const lossRate = (x: Units, y: Units, f: (t: Unit) => number): number => count(strike(x, y, f)) / count(x)
  if (count(a) > 0 && count(allD) > 0) {
    const d = allD
    note('numbers', 2 * Math.log(count(a) / count(d)))
    const base = lossRate(a, d, plain) / lossRate(d, a, plain)
    note('matchup', Math.log(base))
    const placed = lossRate(a, d, (t) => place.attack[t]) / lossRate(d, a, (t) => place.defend[t])
    note('post', Math.log(placed / base))
    const weather = lossRate(a, d, (t) => seasonPower(front.season, t)) / lossRate(d, a, (t) => seasonPower(front.season, t))
    note('season', Math.log(weather / base))
  }
  for (const key of ['flank', 'drill', 'leader', 'hunger', 'crowd', 'stand', 'mixed'] as const) note(key, Math.log((att.mult[key] ?? 1) / (def.mult[key] ?? 1)))

  if (front.traps > 0) {
    a = mapUnits((t) => a[t] * (1 - front.traps))
    note('traps', 2 * Math.log(1 - front.traps))
  }
  const powerA = product(att.mult) * range(rng, 0.87, 1.13)
  const powerD = product(def.mult) * range(rng, 0.87, 1.13)
  const siegeCraft = att.trait === 'siegewright' ? 1.4 : 1
  let strength = front.strength
  let cover = front.cover
  let coverSum = 0, towerSum = 0, rounds = 0
  let winner: FrontReport['winner'] = 'nobody'
  while (rounds < front.maxRounds) {
    if (count(a) < 0.5) { winner = 'defender'; break }
    if (reserve && rounds === RESERVE_ROUND) d = addUnits(d, reserve)
    const waiting = reserve !== null && rounds < RESERVE_ROUND
    const undefended = count(d) < 0.5
    if (undefended && strength <= 0 && !waiting) { winner = 'attacker'; break }
    rounds++
    const hitD = strike(a, d, (t) => place.attack[t] * seasonPower(front.season, t) * traitPower(att.trait, t))
    const hitA = strike(d, a, (t) => place.defend[t] * seasonPower(front.season, t) * traitPower(def.trait, t))
    const arrows = front.towers / Math.max(1, count(a))
    coverSum += Math.log(1 - cover)
    towerSum += Math.log(1 + front.towers / Math.max(1, count(hitA) * powerD))
    if (strength > 0) {
      strength -= UNITS.reduce((n, t) => n + a[t] * UNIT[t].siege, 0) * siegeCraft * (undefended ? 4 : 1)
      if (strength <= 0) cover = 0.03
    }
    d = mapUnits((t) => Math.max(0, d[t] - hitD[t] * powerA * (1 - cover)))
    a = mapUnits((t) => Math.max(0, a[t] - hitA[t] * powerD - a[t] * Math.min(0.25, arrows)))
    const attBroken = count(a) < count(a0) * att.breakAt
    const defBroken = !undefended && !waiting && count(d) < count(allD) * def.breakAt
    if (attBroken && defBroken) { winner = count(a) / count(a0) >= count(d) / count(allD) ? 'attacker' : 'defender'; break }
    if (attBroken) { winner = 'defender'; break }
    if (defBroken) { winner = 'attacker'; break }
  }
  if (winner === 'nobody') winner = 'defender'
  if (rounds > 0) { note('cover', coverSum / rounds); note('towers', -towerSum / rounds) }
  // The side that runs loses more men on the way out.
  if (winner === 'defender') a = mapUnits((t) => a[t] * 0.86)
  else d = mapUnits((t) => d[t] * 0.9)
  return {
    front: front.front, attackers: a0, defenders: allD, attackersLost: mapUnits((t) => a0[t] - a[t]), defendersLost: mapUnits((t) => allD[t] - d[t]),
    winner, breached: front.strength > 0 && strength <= 0, rounds, factors, attLeft: a, defLeft: d,
  }
}

const drillPower = (drill: number): number => 0.8 + 0.4 * (drill / 100)

export function resolveBattle(input: BattleInput, rng: Rng): BattleResult {
  const { attack, defence, works } = input
  const fronts: (FrontReport & { attLeft: Units; defLeft: Units })[] = []
  const attackLeft: Record<Wing, Units> = { gate: attack.gate.units, wall: attack.wall.units, fields: attack.fields.units }
  const defenceLeft: Record<Post, Units> = {
    gate: defence.gate.units, wall: defence.wall.units, fields: defence.fields.units, keep: defence.keep.units,
  }
  const attMult = (h: Host, flank = 1): Side['mult'] => ({
    drill: drillPower(input.attackDrill), leader: h.leader, hunger: input.attackHungry ? 0.8 : 1, flank, mixed: mixA,
  })
  const defMult = (h: Host, flank = 1): Side['mult'] => ({
    drill: drillPower(input.defenceDrill), leader: h.leader, hunger: input.defenceHungry ? 0.8 : 1, flank, mixed: mixD,
  })
  // A raid is one quick blow, so only a real siege rewards a mixed army.
  const siege = input.mission === 'conquer'
  const mixA = siege ? mixPower(WINGS_OF.reduce((sum, w) => addUnits(sum, attack[w].units), noUnits())) : 1
  const mixD = siege ? mixPower(POSTS_OF.reduce((sum, p) => addUnits(sum, defence[p].units), noUnits())) : 1
  const attBreak = (h: Host): number => 0.52 - h.nerve
  const defBreak = (h: Host): number => 0.36 - h.nerve + (input.dread ? 0.08 : 0)
  const trapPower = works.traps * input.trapCraft
  let trapsUsed = false

  // 1. The fields.
  const riders = input.mission === 'raid' ? { ...noUnits(), cavalry: defence.keep.units.cavalry } : noUnits()
  const fieldDefenders = addUnits(defence.fields.units, riders)
  let flankA = 1, flankD = 1
  let fieldsWon = false
  if (count(attack.fields.units) > 0) {
    trapsUsed ||= works.traps > 0
    const r = fight(rng,
      { units: attack.fields.units, mult: attMult(attack.fields), trait: attack.fields.trait, breakAt: attBreak(attack.fields) },
      { units: fieldDefenders, mult: defMult(defence.fields), trait: defence.fields.trait, breakAt: defBreak(defence.fields) },
      { front: 'fields', season: input.season, cover: TERRAIN[input.terrain].cover, strength: 0, towers: 0, traps: Math.min(0.4, 0.045 * trapPower), maxRounds: 8 })
    fronts.push(r)
    fieldsWon = r.winner === 'attacker'
    attackLeft.fields = r.attLeft
    if (input.mission === 'raid') {
      const share = defence.keep.units.cavalry / Math.max(1, fieldDefenders.cavalry)
      const riding = r.defLeft.cavalry * share
      defenceLeft.fields = { ...r.defLeft, cavalry: r.defLeft.cavalry - riding }
      defenceLeft.keep = { ...defence.keep.units, cavalry: riding }
    } else defenceLeft.fields = r.defLeft
  }
  if (input.mission === 'raid') return finish(fieldsWon)

  // The winner in the fields turns the flank of the main fight.
  const mainAtt = count(attack.gate.units) + count(attack.wall.units)
  const mainDef = count(defence.gate.units) + count(defence.wall.units)
  if (fieldsWon) flankA = 1 + 0.22 * Math.min(1, count(attackLeft.fields) / Math.max(1, 0.35 * mainDef))
  else flankD = 1 + 0.22 * Math.min(1, count(defenceLeft.fields) / Math.max(1, 0.35 * mainAtt))

  // 2. Gate and wall.
  const through: Units[] = []
  const breached = { walls: false, gate: false }
  // The reserve runs to the front that needs it most.
  const need = (w: 'gate' | 'wall'): number => count(attack[w].units) / (count(defence[w].units) + 20)
  const called = need('gate') >= need('wall') ? 'gate' : 'wall'
  const reserveMen = count(defence.keep.units)
  const canRun = Math.min(1, keepRoom(works.keep) / Math.max(1, reserveMen))
  const reserve = mapUnits((t) => (t === 'sapper' ? 0 : defence.keep.units[t] * canRun))
  for (const front of ['gate', 'wall'] as const) {
    const h = attack[front]
    if (count(h.units) <= 0) continue
    if (front === 'wall') trapsUsed ||= works.traps > 0
    const level = front === 'gate' ? works.gate : works.walls
    // Archers at the other front shoot from the side, unless they fight for their own lives.
    const beside = front === 'gate' ? 'wall' : 'gate'
    const support = count(attack[beside].units) > 0 ? 0 : defenceLeft[beside].archer * 0.11 * SEASON[input.season].archer
    const both = count(attack.gate.units) > 0 && count(attack.wall.units) > 0
    const r = fight(rng,
      { units: h.units, mult: { ...attMult(h, flankA), crowd: crowdPower(count(h.units), WIDTH[front]) }, trait: h.trait, breakAt: attBreak(h) },
      { units: defence[front].units, mult: { ...defMult(defence[front], flankD), crowd: crowdPower(count(defence[front].units), WIDTH[front]) }, trait: defence[front].trait, breakAt: defBreak(defence[front]) },
      {
        front, season: input.season, cover: COVER[front](level) + TERRAIN[input.terrain].cover, strength: STRENGTH[front](level),
        towers: works.towers * 2.4 * (both ? 0.6 : 1) + support, traps: front === 'wall' ? Math.min(0.2, 0.02 * trapPower) : 0, maxRounds: 9,
        reserve: called === front ? reserve : undefined,
      })
    fronts.push(r)
    attackLeft[front] = r.attLeft
    defenceLeft[front] = r.defLeft
    if (called === front) defenceLeft.keep = mapUnits((t) => defence.keep.units[t] - reserve[t])
    if (r.breached) breached[front === 'gate' ? 'gate' : 'walls'] = true
    if (r.winner === 'attacker') through.push(r.attLeft)
  }
  if (!through.length) return finish(false, breached)

  // 3. The keep. Everyone who fell back joins the reserve.
  // An empty front lets the attackers in fresh and in order. A crowded keep cannot use all its men.
  const walkedIn = (['gate', 'wall'] as const).some((w) => count(attack[w].units) > 0 && count(defence[w].units) < 0.15 * count(attack[w].units) && attackLeft[w] !== attack[w].units)
  const crowding = crowdPower(count(defenceLeft.keep), keepRoom(works.keep))
  const winners = (['gate', 'wall', 'fields'] as Wing[]).filter((w) => fronts.some((f) => f.front === w && f.winner === 'attacker'))
  const best = winners.map((w) => attack[w]).sort((x, y) => y.leader - x.leader)[0]!
  const storm = winners.reduce((sum, w) => addUnits(sum, attackLeft[w]), noUnits())
  const stand = (['gate', 'wall', 'fields', 'keep'] as Post[]).reduce((sum, p) => addUnits(sum, defenceLeft[p]), noUnits())
  const host = [defence.keep, defence.gate, defence.wall, defence.fields].sort((x, y) => y.leader - x.leader)[0]!
  const r = fight(rng,
    { units: storm, mult: attMult(best, walkedIn ? EMPTY_FRONT : 1), trait: best.trait, breakAt: 0.42 - best.nerve },
    { units: stand, mult: { ...defMult(host), crowd: crowding, stand: input.lastStand ? 1.2 : 1 }, trait: host.trait, breakAt: input.dread ? 0.25 : 0.18 },
    { front: 'keep', season: input.season, cover: COVER.keep(works.keep), strength: 0, towers: 0, traps: 0, maxRounds: 14 })
  fronts.push(r)
  const keepA = count(storm) > 0 ? count(r.attLeft) / count(storm) : 0
  for (const w of winners) attackLeft[w] = mapUnits((t) => attackLeft[w][t] * (storm[t] > 0 ? r.attLeft[t] / storm[t] : keepA))
  for (const p of ['gate', 'wall', 'fields', 'keep'] as Post[]) defenceLeft[p] = mapUnits((t) => defenceLeft[p][t] * (stand[t] > 0 ? r.defLeft[t] / stand[t] : 0))
  return finish(r.winner === 'attacker', breached)

  function finish(won: boolean, broken = { walls: false, gate: false }): BattleResult {
    const round = (u: Units): Units => mapUnits((t) => Math.max(0, Math.round(u[t])))
    const weights = new Map<FactorKey, number>()
    let total = 0
    for (const f of fronts) {
      const w = count(f.attackers) + count(f.defenders)
      total += w
      for (const x of f.factors) weights.set(x.key, (weights.get(x.key) ?? 0) + x.edge * w)
    }
    const reasons = [...weights].map(([key, v]) => ({ key, edge: v / Math.max(1, total) }))
      .filter((f) => Math.abs(f.edge) > 0.03).sort((x, y) => Math.abs(y.edge) - Math.abs(x.edge))
    return {
      won, reasons, breached: broken, trapsUsed,
      fronts: fronts.map(({ attLeft: _a, defLeft: _d, ...f }) => ({
        ...f, attackers: round(f.attackers), defenders: round(f.defenders), attackersLost: round(f.attackersLost), defendersLost: round(f.defendersLost),
      })),
      attackLeft: { gate: round(attackLeft.gate), wall: round(attackLeft.wall), fields: round(attackLeft.fields) },
      defenceLeft: won && input.mission === 'conquer'
        ? { gate: noUnits(), wall: noUnits(), fields: noUnits(), keep: noUnits() }
        : { gate: round(defenceLeft.gate), wall: round(defenceLeft.wall), fields: round(defenceLeft.fields), keep: round(defenceLeft.keep) },
    }
  }
}

import { describe, expect, it } from 'vitest'
import { emptyWings, mixPower, noUnits, resolveBattle, unitsOf, type BattleInput, type Post, type Unit, type Units, type Wing } from '../src/engine'

type Side<P extends string> = Partial<Record<P, Partial<Units>>>
const host = (u?: Partial<Units>) => ({ units: unitsOf(u ?? {}), leader: 1, nerve: 0, trait: null })
function input(a: Side<Wing>, d: Side<Post>, over: Partial<BattleInput> = {}): BattleInput {
  return {
    mission: 'conquer', season: 'spring', terrain: 'plain', attackDrill: 40, defenceDrill: 40, attackHungry: false, defenceHungry: false, dread: false, lastStand: false, trapCraft: 1,
    works: { walls: 1, gate: 1, towers: 0, traps: 0, keep: 1 },
    attack: { gate: host(a.gate), wall: host(a.wall), fields: host(a.fields) },
    defence: { gate: host(d.gate), wall: host(d.wall), fields: host(d.fields), keep: host(d.keep) }, ...over,
  }
}
const chance = (i: BattleInput, n = 200): number => { const rng = { seed: 7 }; let w = 0; for (let k = 0; k < n; k++) if (resolveBattle(i, rng).won) w++; return w / n }
const field = (a: Unit, na: number, d: Unit, nd: number, over: Partial<BattleInput> = {}): number =>
  chance(input({ fields: { [a]: na } }, { fields: { [d]: nd } }, { mission: 'raid', ...over }))

describe('troops', () => {
  it('has clear strengths and weaknesses for the same cost', () => {
    expect(field('spear', 100, 'cavalry', 40)).toBeGreaterThan(0.9)
    expect(field('cavalry', 50, 'archer', 100)).toBeGreaterThan(0.9)
    expect(field('archer', 210, 'samurai', 100)).toBeGreaterThan(0.7)
    expect(field('samurai', 100, 'spear', 240)).toBeGreaterThan(0.6)
  })
  it('makes archers weaker in summer rain and horses weaker in winter', () => {
    const rain = (season: 'spring' | 'summer') => field('archer', 105, 'spear', 100, { season })
    expect(rain('summer')).toBeLessThan(rain('spring'))
    const snow = (season: 'spring' | 'winter') => field('cavalry', 100, 'samurai', 88, { season })
    expect(snow('winter')).toBeLessThan(snow('spring'))
  })
})

describe('defences', () => {
  const army = { gate: { spear: 120, samurai: 40, sapper: 10 } }
  const men = { gate: { spear: 60, archer: 40 }, keep: { samurai: 20 } }
  it.each(['gate', 'towers', 'keep'] as const)('is harder to take with a better %s', (work) => {
    const left = (level: number) => {
      const works = { walls: 1, gate: 1, towers: 0, traps: 0, keep: 1, [work]: level }
      const r = resolveBattle(input(army, men, { works }), { seed: 3 })
      return Object.values(r.attackLeft.gate).reduce((a, b) => a + b, 0) - (r.won ? 0 : 1000)
    }
    expect(left(5)).toBeLessThan(left(0))
  })
  it('opens faster with sappers', () => {
    const open = (sapper: number) => resolveBattle(input({ gate: { spear: 100, sapper } }, men), { seed: 3 }).fronts[0]!.breached
    expect(open(0)).toBe(false)
    expect(open(50)).toBe(true)
  })
  it('spends traps in the fields and names them in the report', () => {
    const r = resolveBattle(input({ fields: { spear: 100 } }, { fields: { spear: 80 } }, { mission: 'raid', works: { walls: 0, gate: 0, towers: 0, traps: 4, keep: 1 } }), { seed: 1 })
    expect(r.trapsUsed).toBe(true)
    expect(r.reasons.find((f) => f.key === 'traps')!.edge).toBeLessThan(0)
  })
})

describe('reports', () => {
  it('blames numbers when a small army fails', () => {
    const r = resolveBattle(input({ gate: { spear: 40 } }, { gate: { spear: 160 } }), { seed: 1 })
    expect(r.won).toBe(false)
    expect(r.reasons[0]!.key).toBe('numbers')
    expect(r.reasons[0]!.edge).toBeLessThan(0)
  })
  it('never loses more men than came', () => {
    const r = resolveBattle(input({ gate: { spear: 90 }, wall: { archer: 50 }, fields: { cavalry: 30 } }, { gate: { spear: 60 }, wall: { archer: 40 }, fields: { spear: 20 }, keep: { samurai: 25 } }), { seed: 5 })
    for (const f of r.fronts) for (const u of ['spear', 'archer', 'cavalry', 'samurai'] as const) {
      expect(f.attackersLost[u]).toBeLessThanOrEqual(f.attackers[u])
      expect(f.defendersLost[u]).toBeLessThanOrEqual(f.defenders[u])
    }
    expect(emptyWings().gate.units).toEqual(noUnits())
  })
  it('takes an empty fief', () => expect(chance(input({ gate: { spear: 60, sapper: 20 } }, {}))).toBe(1))
})

describe('mixed armies', () => {
  it('gives one kind of troop nothing and four kinds the most', () => {
    expect(mixPower(unitsOf({ spear: 200 }))).toBe(1)
    expect(mixPower(unitsOf({ spear: 100, archer: 100 }))).toBeCloseTo(1.13)
    expect(mixPower(unitsOf({ spear: 50, archer: 50, cavalry: 50, samurai: 50 }))).toBeGreaterThan(mixPower(unitsOf({ spear: 100, archer: 100 })))
    expect(mixPower(unitsOf({ spear: 100, sapper: 100 }))).toBe(1)
  })
})

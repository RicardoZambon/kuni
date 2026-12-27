import { describe, expect, it } from 'vitest'
import { advance, armySize, count, fiefsOf, helpFor, inTruce, newGame, order, sumPosts, type Game } from '../src/engine'

const start = (way: 'blade' | 'tide' = 'blade'): Game => {
  const g = newGame({ seed: 42, difficulty: 'even', tutorial: false, clanName: 'Tsubame', lordName: 'Aki', way })
  Object.assign(g.clans[0]!.stores, { rice: 1000, wood: 1000, iron: 1000 })
  return g
}
const sworn = (): Game => { const g = start(); g.clans[0]!.ally = 1; g.clans[1]!.ally = 0; g.moon = 10; return g }

describe('oaths', () => {
  it('need a truce first', () => {
    const g = start()
    expect(order(g, 0, { type: 'oath', clan: 1 })).toEqual({ ok: false, error: 'needsTruce' })
    g.clans[0]!.truces[1] = g.clans[1]!.truces[0] = 9
    expect(order(g, 0, { type: 'oath', clan: 1 }).ok).toBe(true)
  })
  it('keep the peace without a date', () => {
    const g = sworn()
    expect(inTruce(g, 0, 1) && inTruce(g, 1, 0)).toBe(true)
  })
  it('bring men who stay', () => {
    const g = sworn(), before = count(sumPosts(g.fiefs[1]!.posts)), help = helpFor(g, 0, 1)!, all = armySize(g, 0) + armySize(g, 1)
    expect(order(g, 0, { type: 'call', to: 1 }).ok).toBe(true)
    expect(armySize(g, 0) + armySize(g, 1)).toBe(all)
    expect(order(g, 0, { type: 'call', to: 1 })).toEqual({ ok: false, error: 'tooSoon' })
    for (let i = 0; i < help.moons; i++) advance(g)
    expect(count(sumPosts(g.fiefs[1]!.posts))).toBe(before + count(help.units))
  })
  it('strike an enemy under the banner of the ally', () => {
    const g = sworn(), target = fiefsOf(g, 2)[0]!, help = helpFor(g, 0, target.id)
    expect(help).not.toBeNull()
    expect(order(g, 0, { type: 'call', to: target.id }).ok).toBe(true)
    for (let i = 0; i < help!.moons; i++) advance(g)
    expect(g.reports.some((r) => r.attacker === 1 && r.defender === 2 && r.mission === 'raid')).toBe(true)
  })
  it('end when one side comes close to winning', () => {
    const g = sworn()
    for (const f of g.fiefs.filter((x) => x.owner === null).slice(0, 6)) f.owner = 0
    advance(g)
    expect(g.clans[0]!.ally).toBeNull()
    expect(g.clans[1]!.ally).toBeNull()
  })
})

describe('caravans', () => {
  it('take goods away and bring others back', () => {
    const g = start(), iron = g.clans[0]!.stores.iron
    expect(order(g, 0, { type: 'caravan', give: 'rice', get: 'iron' }).ok).toBe(true)
    expect(g.clans[0]!.stores.rice).toBe(910)
    expect(order(g, 0, { type: 'caravan', give: 'rice', get: 'iron' })).toEqual({ ok: false, error: 'caravanFull' })
    for (let i = 0; i < 3; i++) advance(g)
    expect(g.log.some((e) => e.kind === 'caravan' && e.clan === 0 && e.amount === 21)).toBe(true)
    expect(g.clans[0]!.stores.iron).toBeGreaterThanOrEqual(iron + 21)
  })
  it('go two at a time on the way of the tide', () => {
    const g = start('tide')
    for (const ok of [true, true, false]) expect(order(g, 0, { type: 'caravan', give: 'wood', get: 'rice' }).ok).toBe(ok)
  })
})

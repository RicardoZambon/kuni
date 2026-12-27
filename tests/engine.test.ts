import { describe, expect, it } from 'vitest'
import {
  CAPITAL, LAST_MOON, POSTS, UNITS, advance, armySize, canSeeMarch, copy, count, emptyWings, endMoon, fiefsOf, forecast, income, lordOf, marchMoons, newGame,
  noUnits, order, postOfficers, seasonOf, suggestPosts, sumPosts, unitsOf, xpNeeded, gainXp, type Game, type Setup,
} from '../src/engine'
import { play } from '../src/sim/play'

const setup: Setup = { seed: 42, difficulty: 'even', tutorial: false, clanName: 'Tsubame', lordName: 'Aki', way: 'blade' }
const start = (over: Partial<Setup> = {}): Game => newGame({ ...setup, ...over })
const rich = (g: Game): Game => { Object.assign(g.clans[0]!.stores, { rice: 5000, wood: 5000, iron: 5000 }); return g }
const moons = (g: Game, n: number): void => { for (let i = 0; i < n; i++) advance(g) }

describe('determinism', () => {
  it('plays the same game from the same seed', () => {
    const a = start(), b = start()
    for (let i = 0; i < 12; i++) { endMoon(a); endMoon(b) }
    expect(a).toEqual(b)
  })
  it('continues the same game after a save and a load', () => {
    const a = start()
    for (let i = 0; i < 6; i++) endMoon(a)
    const b = JSON.parse(JSON.stringify(a)) as Game
    for (let i = 0; i < 6; i++) { endMoon(a); endMoon(b) }
    expect(b).toEqual(a)
  })
  it('changes with the seed', () => {
    const a = start(), b = start({ seed: 43 })
    for (let i = 0; i < 4; i++) { endMoon(a); endMoon(b) }
    expect(a.fiefs).not.toEqual(b.fiefs)
  })
  it('does not change the game when the council thinks', () => {
    const g = start()
    g.clans[0]!.intel[2] = { moon: 1, tier: 1, total: 80, units: null, posts: null, buildings: null, owner: null }
    const before = copy(g)
    const wings = emptyWings()
    wings.gate.units.spear = 100
    expect(forecast(g, 0, 2, wings, 20, 'conquer')).not.toBeNull()
    expect(g).toEqual(before)
  })
})

describe('building', () => {
  it('takes stores, takes time and raises one level', () => {
    const g = start(), wood = g.clans[0]!.stores.wood
    expect(order(g, 0, { type: 'build', fief: 1, building: 'paddies' })).toEqual({ ok: false, error: 'keepFirst' })
    expect(order(g, 0, { type: 'build', fief: 1, building: 'lumber' }).ok).toBe(true)
    expect(g.clans[0]!.stores.wood).toBeLessThan(wood)
    expect(order(g, 0, { type: 'build', fief: 1, building: 'mine' })).toEqual({ ok: false, error: 'busy' })
    advance(g)
    expect(g.fiefs[1]!.buildings.lumber).toBe(2)
  })
  it('refuses the fief of another clan', () => {
    expect(order(start(), 0, { type: 'build', fief: 4, building: 'mine' })).toEqual({ ok: false, error: 'notYours' })
  })
})

describe('people and seasons', () => {
  it('turns people into soldiers, and lowers the harvest', () => {
    const g = rich(start()), f = g.fiefs[1]!, before = income(g, f).rice, people = f.people
    f.buildings.dojo = 3
    expect(order(g, 0, { type: 'train', fief: 1, unit: 'spear', count: 150 }).ok).toBe(true)
    expect(f.people).toBe(people - 150)
    expect(income(g, f).rice).toBeLessThan(before)
    const men = count(sumPosts(f.posts))
    advance(g)
    expect(count(sumPosts(f.posts))).toBe(men + 150)
  })
  it('harvests most in autumn and least in winter', () => {
    const g = start(), f = g.fiefs[1]!
    const [spring, summer, autumn, winter] = (['spring', 'summer', 'autumn', 'winter'] as const).map((s) => income(g, f, s).rice)
    expect(autumn).toBeGreaterThan(summer!)
    expect(summer).toBeGreaterThan(spring!)
    expect(spring).toBeGreaterThan(winter!)
    expect([1, 4, 7, 10, 13].map(seasonOf)).toEqual(['spring', 'summer', 'autumn', 'winter', 'spring'])
  })
  it('loses men when there is no rice', () => {
    const g = start()
    g.moon = 11
    g.clans[0]!.stores.rice = 0
    g.fiefs[1]!.posts.keep.units.samurai = 400
    const before = armySize(g, 0)
    advance(g)
    expect(armySize(g, 0)).toBeLessThan(before)
    expect(g.clans[0]!.stores.rice).toBe(0)
  })
})

describe('posts and marches', () => {
  it('only moves men who are there', () => {
    const g = start(), f = g.fiefs[1]!
    const good = suggestPosts(sumPosts(f.posts), postOfficers(f.posts))
    expect(order(g, 0, { type: 'post', fief: 1, posts: good }).ok).toBe(true)
    const bad = copy(good)
    bad.gate.units.samurai += 1
    expect(order(g, 0, { type: 'post', fief: 1, posts: bad })).toEqual({ ok: false, error: 'badCount' })
    const lost = copy(good)
    for (const p of POSTS) lost[p].officers = []
    expect(order(g, 0, { type: 'post', fief: 1, posts: lost }).ok).toBe(false)
  })
  it('needs a leader, a road and real men', () => {
    const g = start(), wings = emptyWings()
    wings.gate.units.spear = 30
    const go = (to: number) => order(g, 0, { type: 'march', from: 1, to, mission: 'conquer', wings })
    expect(go(2)).toEqual({ ok: false, error: 'noLeader' })
    wings.gate.officers = [lordOf(g.clans[0]!).id]
    expect(go(11)).toEqual({ ok: false, error: 'noRoad' })
    wings.gate.units.spear = 999
    expect(go(2)).toEqual({ ok: false, error: 'badCount' })
    wings.gate.units.spear = -5
    expect(go(2)).toEqual({ ok: false, error: 'badCount' })
  })
  it('leaves the fief weaker, takes time and takes the land', () => {
    const g = rich(start()), f = g.fiefs[1]!, lord = lordOf(g.clans[0]!).id
    f.posts.keep.units = unitsOf({ spear: 100, samurai: 100, sapper: 20 })
    const before = count(sumPosts(f.posts))
    const wings = emptyWings()
    wings.gate = { units: unitsOf({ spear: 100, samurai: 100, sapper: 20 }), officers: [lord] }
    expect(order(g, 0, { type: 'march', from: 1, to: 2, mission: 'conquer', wings }).ok).toBe(true)
    expect(count(sumPosts(f.posts))).toBe(before - 220)
    expect(postOfficers(f.posts)).not.toContain(lord)
    advance(g)
    expect(g.fiefs[2]!.owner).toBeNull()
    advance(g)
    expect(g.fiefs[2]!.owner).toBe(0)
    expect(g.reports).toHaveLength(1)
    expect(g.reports[0]!.reasons.length).toBeGreaterThan(1)
    expect(postOfficers(g.fiefs[2]!.posts)).toContain(lord)
  })
  it('keeps the opening peace between clans', () => {
    const g = start(), wings = emptyWings()
    g.fiefs[4]!.owner = 1
    wings.gate = { units: unitsOf({ spear: 20 }), officers: [lordOf(g.clans[0]!).id] }
    const go = () => order(g, 0, { type: 'march', from: 1, to: 4, mission: 'conquer', wings })
    expect(go()).toEqual({ ok: false, error: 'peace' })
    g.moon = 7
    expect(go().ok).toBe(true)
  })
  it('marches longer in winter and faster on horses', () => {
    const g = start()
    expect(marchMoons(g, 0, 1, 2, unitsOf({ spear: 10 }))).toBe(2)
    expect(marchMoons(g, 0, 1, 2, unitsOf({ cavalry: 10 }))).toBe(1)
    g.moon = 10
    expect(marchMoons(g, 0, 1, 2, unitsOf({ spear: 10 }))).toBe(3)
  })
  it('keeps truces and stops marches between friends', () => {
    const g = start(), wings = emptyWings()
    g.fiefs[4]!.owner = 1
    g.clans[0]!.truces[1] = g.clans[1]!.truces[0] = 9
    wings.gate = { units: unitsOf({ spear: 20 }), officers: [lordOf(g.clans[0]!).id] }
    expect(order(g, 0, { type: 'march', from: 1, to: 4, mission: 'conquer', wings })).toEqual({ ok: false, error: 'truce' })
  })
})

describe('incomplete information', () => {
  it('gives reports from scouts, not from the start', () => {
    const g = start()
    expect(g.clans[0]!.intel).toEqual({})
    g.clans[0]!.attributes.cunning = 10
    g.fiefs[1]!.buildings.shinobi = 4
    expect(order(g, 0, { type: 'scout', from: 1, to: 2 }).ok).toBe(true)
    advance(g)
    expect(g.clans[0]!.intel[2]?.tier).toBe(3)
    expect(g.clans[0]!.intel[2]?.units).toEqual(sumPosts(g.fiefs[2]!.posts))
  })
  it('shows an enemy march only near the end', () => {
    const g = start()
    g.marches.push({ id: 900, clan: 1, from: 4, to: 1, mission: 'conquer', wings: emptyWings(), drill: 0, left: 3, total: 3, loot: { rice: 0, wood: 0, iron: 0 } })
    expect(canSeeMarch(g, 0, g.marches[0]!)).toBe(false)
    g.marches[0]!.left = 1
    expect(canSeeMarch(g, 0, g.marches[0]!)).toBe(true)
  })
})

describe('lord and events', () => {
  it('gives points and talents with levels', () => {
    const g = start(), c = g.clans[0]!
    gainXp(g, c, xpNeeded(1) + xpNeeded(2))
    expect([c.level, c.points, c.talentChoices]).toEqual([3, 2, 1])
    expect(order(g, 0, { type: 'talent', talent: 'nightMarch' }).ok).toBe(false)
    expect(order(g, 0, { type: 'talent', talent: 'mason' }).ok).toBe(true)
    expect(order(g, 0, { type: 'attribute', attribute: 'war' }).ok).toBe(true)
    expect(c.attributes.war).toBe(5)
  })
  it('sends bandits in the first game', () => {
    const g = start({ tutorial: true })
    moons(g, 6)
    expect(g.reports.some((r) => r.attacker === null && r.defender === 0)).toBe(true)
  })
})

describe('whole games', () => {
  it.each([1, 2, 3])('ends with a winner and sane numbers (seed %i)', (seed) => {
    const row = play({ group: 'test', seed, character: 'balanced' }, (g) => {
      const seen = new Set<number>()
      for (const f of g.fiefs) {
        expect(f.people).toBeGreaterThanOrEqual(0)
        for (const p of POSTS) for (const u of UNITS) expect(Number.isInteger(f.posts[p].units[u]) && f.posts[p].units[u] >= 0).toBe(true)
        for (const id of postOfficers(f.posts)) { expect(seen.has(id)).toBe(false); seen.add(id) }
      }
      for (const m of g.marches) for (const w of Object.values(m.wings)) for (const id of w.officers) { expect(seen.has(id)).toBe(false); seen.add(id) }
      for (const c of g.clans) {
        for (const v of Object.values(c.stores)) expect(Number.isFinite(v) && v >= 0).toBe(true)
        if (c.alive) { expect(fiefsOf(g, c.id).length).toBeGreaterThan(0); expect(c.officers.every((o) => seen.has(o.id))).toBe(true) }
      }
    })
    expect(row.moons).toBeLessThanOrEqual(LAST_MOON)
    expect(row.winner).toBeGreaterThanOrEqual(0)
  })
  it('has a stronger capital', () => {
    const g = start()
    const men = (id: number) => count(sumPosts(g.fiefs[id]!.posts))
    expect(men(CAPITAL)).toBeGreaterThan(men(0) * 1.7)
    expect(count(noUnits())).toBe(0)
  })
})

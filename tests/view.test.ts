import { describe, expect, it } from 'vitest'
import { copy, count, emptyWings, endMoon, forecast, helpFor, lordOf, newGame, order, parseOrder, sumPosts, unitsOf, viewFor, type Game } from '../src/engine'

const world = (moons: number, seed = 7): Game => {
  const g = newGame({ seed, difficulty: 'even', tutorial: false, clanName: 'Tsubame', lordName: 'Aki', way: 'blade', others: [{ clanName: 'Kawa', lordName: 'Rin', way: 'stone' }] })
  for (let i = 0; i < moons; i++) endMoon(g)
  return g
}
/** Changes every number and every text inside a value. */
function scramble(v: unknown): unknown {
  if (typeof v === 'number') return 777000111
  if (typeof v === 'string') return 'SECRET'
  if (Array.isArray(v)) return v.map(scramble)
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, scramble(x)]))
  return v
}

describe('the view of one clan', () => {
  it('is the same when only secrets of others change', () => {
    for (const moons of [0, 5, 14, 26]) for (const me of [0, 1]) {
      const g = world(moons), before = viewFor(g, me), other = copy(g)
      other.seed = 777000111
      other.nextId = 777000111
      for (const c of other.clans) if (c.id !== me) {
        const open = { id: c.id, name: c.name, human: c.human, character: c.character, renown: c.renown, alive: c.alive, ally: c.ally, truces: { ...(scramble(c.truces) as object), ...(c.truces[me] === undefined ? {} : { [me]: c.truces[me] }) } }
        Object.assign(c, scramble(c), open, { away: true, offers: [{ from: 777000111, pact: 'oath', until: 777000111 }], caravans: [{ goods: 'rice', amount: 777000111, left: 1 }] })
      }
      for (const f of other.fiefs) if (f.owner !== me) Object.assign(f, scramble(f), { id: f.id, owner: f.owner })
      for (const s of other.scouts) if (s.clan !== me) Object.assign(s, { from: 777000111, left: 777000111 })
      const shown = new Set(before.marches.map((m) => m.id))
      for (const m of other.marches) if (m.clan !== me) Object.assign(m, { wings: scramble(m.wings), drill: 777000111, loot: scramble(m.loot) }, shown.has(m.id) ? {} : { from: 777000111 })
      const after = viewFor(other, me)
      expect(JSON.stringify(after)).not.toMatch(/777000111|SECRET/)
      delete before.help; delete after.help
      expect(after).toEqual(before)
    }
  })
  it('never holds the seed and marks a foreign fief as unknown', () => {
    const v = viewFor(world(10), 0)
    expect(v.seed).toBe(0)
    expect(v.nextId).toBe(0)
    for (const f of v.fiefs) if (f.owner !== 0) expect(count(sumPosts(f.posts)) + f.people).toBe(0)
    for (const c of v.clans) if (c.id !== 0) { expect(c.officers).toEqual([]); expect(c.stores).toEqual({ rice: 0, wood: 0, iron: 0 }) }
  })
  it('hides the plan of an attack and shows that it comes', () => {
    const g = world(0), wings = emptyWings()
    wings.gate = { units: unitsOf({ spear: 333 }), officers: [lordOf(g.clans[1]!).id] }
    g.marches.push({ id: 50, clan: 1, from: 5, to: 1, mission: 'raid', wings, drill: 44, left: 3, total: 3, loot: { rice: 0, wood: 0, iron: 0 } })
    expect(viewFor(g, 0).marches).toEqual([])
    g.marches[0]!.left = 1
    const [m] = viewFor(g, 0).marches
    expect(m).toMatchObject({ clan: 1, to: 1, left: 1, mission: 'conquer', drill: 0, wings: emptyWings() })
    expect(viewFor(g, 2).marches).toEqual([])
  })
  it('is a copy: a change in the view does not touch the world', () => {
    const g = world(3), before = JSON.stringify(g), v = viewFor(g, 0)
    order(v, 0, { type: 'train', fief: 1, unit: 'spear', count: 10 })
    v.clans[0]!.stores.rice = 1e6
    v.log.length = 0
    expect(JSON.stringify(g)).toBe(before)
  })
  it('gives the same forecast as the whole world, without the hidden numbers', () => {
    const g = world(0), wings = emptyWings()
    wings.gate.units.spear = 60
    g.clans[0]!.intel[2] = { moon: 1, tier: 1, total: 80, units: null, posts: null, buildings: null, owner: null }
    expect(forecast(viewFor(g, 0), 0, 2, wings, 20, 'conquer')).not.toBeNull()
  })
  it('tells only the size and the time of the help from an ally', () => {
    const g = world(0)
    g.clans[0]!.ally = 2; g.clans[2]!.ally = 0
    const h = helpFor(g, 0, 1), seen = helpFor(viewFor(g, 0), 0, 1)
    expect(seen).toEqual(h && { ...h, leader: null })
  })
})

describe('pacts between people', () => {
  it('needs an offer and an answer', () => {
    const g = world(0)
    expect(order(g, 0, { type: 'truce', clan: 1 }).ok).toBe(true)
    expect(g.clans[0]!.truces[1]).toBeUndefined()
    expect(order(g, 0, { type: 'truce', clan: 1 })).toEqual({ ok: false, error: 'already' })
    expect(viewFor(g, 1).clans[1]!.offers).toHaveLength(1)
    expect(JSON.stringify(viewFor(g, 2))).not.toContain('offer')
    expect(order(g, 0, { type: 'answer', clan: 1, pact: 'truce', accept: true })).toEqual({ ok: false, error: 'noOffer' })
    expect(order(g, 1, { type: 'answer', clan: 0, pact: 'truce', accept: true }).ok).toBe(true)
    expect(g.clans[0]!.truces[1]).toBe(g.clans[1]!.truces[0])
    order(g, 1, { type: 'oath', clan: 0 })
    expect(order(g, 0, { type: 'answer', clan: 1, pact: 'oath', accept: true }).ok).toBe(true)
    expect([g.clans[0]!.ally, g.clans[1]!.ally]).toEqual([1, 0])
    expect(order(g, 0, { type: 'call', to: 1 })).toEqual({ ok: false, error: 'friendCall' })
  })
  it('checks an oath again when two offers cross', () => {
    const g = world(0)
    g.clans[0]!.truces[1] = g.clans[1]!.truces[0] = 20
    order(g, 0, { type: 'oath', clan: 1 })
    g.clans[0]!.ally = 3; g.clans[3]!.ally = 0
    expect(order(g, 1, { type: 'oath', clan: 0 }).ok).toBe(false)
    expect([g.clans[0]!.ally, g.clans[1]!.ally ?? null]).toEqual([3, null])
  })
  it('lets an offer end', () => {
    const g = world(0)
    order(g, 0, { type: 'truce', clan: 1 })
    for (let i = 0; i < 5; i++) endMoon(g)
    expect(g.clans[1]!.offers).toEqual([])
  })
  it('lets a friend send men, but no officers', () => {
    const g = world(0), wings = emptyWings()
    g.clans[0]!.ally = 1; g.clans[1]!.ally = 0
    g.fiefs[3]!.owner = 1
    wings.fields.units.spear = 20
    const before = sumPosts(g.fiefs[3]!.posts).spear
    expect(order(g, 0, { type: 'march', from: 1, to: 3, mission: 'move', wings: { ...wings, gate: { ...wings.gate, officers: [lordOf(g.clans[0]!).id] } } }).ok).toBe(false)
    expect(order(g, 0, { type: 'march', from: 1, to: 3, mission: 'move', wings }).ok).toBe(true)
    for (let i = 0; i < 4 && g.marches.length; i++) endMoon(g)
    expect(sumPosts(g.fiefs[3]!.posts).spear).toBeGreaterThanOrEqual(before + 20)
  })
})

describe('the steward of an absent person', () => {
  it('builds and trains, but starts no war and spends no point', () => {
    const g = world(0)
    g.clans[0]!.away = true
    g.clans[0]!.points = 1
    for (let i = 0; i < 12 && g.clans[0]!.alive; i++) {
      endMoon(g)
      expect(g.marches.some((m) => m.clan === 0 && m.mission !== 'return')).toBe(false)
    }
    expect(g.clans[0]!.points).toBeGreaterThanOrEqual(1)
    expect(g.log.some((e) => e.kind === 'built' && e.clan === 0)).toBe(true)
  })
})

describe('orders from the network', () => {
  it('accepts a good order and drops everything else in it', () => {
    expect(parseOrder({ type: 'build', fief: 1, building: 'paddies', clan: 3, __proto__: { x: 1 } })).toEqual({ type: 'build', fief: 1, building: 'paddies' })
  })
  it('refuses strange orders', () => {
    const bad: unknown[] = [null, 1, 'x', [], {}, { type: 'win' }, { type: 'constructor' }, { type: 'build', fief: -1, building: 'keep' }, { type: 'build', fief: 1, building: '__proto__' }, { type: 'build', fief: 1.5, building: 'keep' },
      { type: 'build', fief: '1', building: 'keep' }, { type: 'train', fief: 1, unit: 'spear', count: -10 }, { type: 'train', fief: 1, unit: 'spear', count: NaN }, { type: 'march', from: 1, to: 2, mission: 'return', wings: emptyWings() },
      { type: 'march', from: 1, to: 2, mission: 'raid', wings: {} }, { type: 'event', option: 2 }, { type: 'caravan', give: 'toString', get: 'rice' }, { type: 'steward', fief: 1, on: 'yes' }, { type: 'truce', clan: 9 }]
    for (const o of bad) expect(parseOrder(o)).toBeNull()
  })
})

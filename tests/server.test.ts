import type { AddressInfo } from 'node:net'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { emptyWings, unitsOf, viewFor, type Order } from '../src/engine'
import { serve } from '../server/http'
import { REST_MOONS, Service } from '../server/service'

const MOON = 60_000
let folder: string, now: number, s: Service
const open = (): Service => new Service(join(folder, 'kuni.db'), () => now)
beforeEach(() => { folder = mkdtempSync(join(tmpdir(), 'kuni-')); now = 1_800_000_000_000; s = open() })
afterEach(() => { s.close(); rmSync(folder, { recursive: true, force: true }) })

const rules = { name: 'Amigos', moonMinutes: 1, seats: 3, difficulty: 'even', catchUp: 3, awayMoons: 4 }
function twoPeople(): { world: number; a: number; b: number; keys: string[] } {
  const { world, links } = s.createWorld(rules)
  const [a, b] = links.map((l) => l.seat) as [number, number]
  s.setSeat(a, { clanName: 'Tsubame', lordName: 'Aki', way: 'blade' })
  s.setSeat(b, { clanName: 'Kawa', lordName: 'Rin', way: 'stone' })
  s.start(world)
  return { world, a, b, keys: links.map((l) => l.key) }
}
const build: Order = { type: 'build', fief: 1, building: 'lumber' }
let n = 0
const id = (): string => `order-${String(n++).padStart(6, '0')}`

describe('worlds on the server', () => {
  it('gives each person their own clan and view', () => {
    const { world, a, b } = twoPeople()
    const plain = (g: unknown): string => JSON.stringify(g).replace(/"id":\d+|"officers":\[[\d,]*\]/g, '')
    expect(plain(s.state(a).game)).toBe(plain(viewFor(s.saved(world), 0)))
    expect(plain(s.state(b).game)).toBe(plain(viewFor(s.saved(world), 1)))
    expect(s.state(b).game!.clans[1]!.name).toBe('Kawa')
  })
  it('keeps orders after a restart and runs each one once', () => {
    const { world, a } = twoPeople(), first = id()
    expect(s.order(a, first, build)).toEqual({ ok: true })
    const saved = s.saved(world)
    s.close(); s = open()
    expect(s.saved(world)).toEqual(saved)
    expect(s.order(a, first, build)).toEqual({ ok: true })
    expect(() => s.order(a, first, { type: 'train', fief: 1, unit: 'spear', count: 10 })).toThrow('badRequest')
    expect(s.saved(world)).toEqual(saved)
  })
  it('refuses an order for the land of another clan', () => {
    const { b } = twoPeople()
    expect(s.order(b, id(), build)).toEqual({ ok: false, error: 'notYours' })
    expect(() => s.order(b, id(), { type: 'win' })).toThrow('badRequest')
  })
  it('plays the moons on time and gives the same world again from the orders', () => {
    const { world, a, b } = twoPeople()
    s.order(a, id(), build)
    for (let i = 0; i < 9; i++) {
      now += MOON; s.tick()
      if (i === 2) s.order(b, id(), { type: 'truce', clan: 0 })
      if (i === 3) s.order(a, id(), { type: 'answer', clan: 1, pact: 'truce', accept: true })
    }
    expect(s.saved(world).moon).toBe(10)
    expect(s.saved(world).clans[0]!.away).toBe(true)
    s.seen(a, 0)
    expect(s.saved(world).clans[0]!.away).toBe(false)
    expect(s.replay(world)).toEqual(s.saved(world))
  })
  it('plays only the allowed number of missed moons', () => {
    const { world, a } = twoPeople()
    now += 2 * MOON; s.close(); s = open(); s.tick()
    expect(s.saved(world).moon).toBe(3)
    now += 500 * MOON; s.close(); s = open(); s.tick()
    expect(s.saved(world).moon).toBe(6)
    expect(s.state(a).world.leftMs).toBe(MOON)
    s.tick()
    expect(s.saved(world).moon).toBe(6)
  })
  it('tells what happened since the last visit, once', () => {
    const { a } = twoPeople()
    s.order(a, id(), build)
    now += MOON; s.tick(); now += MOON; s.tick()
    const { news } = s.state(a)
    expect(news.some((x) => x.entry.kind === 'built' && x.entry.clan === 0)).toBe(true)
    s.seen(a, news.at(-1)!.id)
    expect(s.state(a).news).toEqual([])
  })
  it('pauses and goes on with the same time left', () => {
    const { world, a } = twoPeople()
    now += MOON / 4
    s.pause(world, true)
    now += 50 * MOON; s.tick()
    expect(s.saved(world).moon).toBe(1)
    expect(() => s.order(a, id(), build)).toThrow('paused')
    s.pause(world, false)
    expect(s.state(a).world.leftMs).toBe(MOON * 0.75)
  })
  it('starts a new era after the end and keeps the winner in the list', () => {
    const { world, a, b } = twoPeople()
    for (let i = 0; i < 70 && !s.saved(world).outcome; i++) { now += MOON; s.tick() }
    expect(s.saved(world).outcome).not.toBeNull()
    now += REST_MOONS * MOON; s.tick()
    expect(s.state(a).world.era).toBe(2)
    expect(s.state(a).world.eras).toHaveLength(1)
    expect([s.state(a).seat.clan, s.state(b).seat.clan]).toEqual([1, 0])
    expect(s.saved(world).moon).toBe(1)
  })
  it('does not tell through its numbers how busy the others are', () => {
    const { world, a, b } = twoPeople()
    s.order(a, id(), { type: 'scout', from: 1, to: 2 })
    const [one] = s.state(a).game!.scouts
    expect(one!.id).not.toBe(s.saved(world).scouts[0]!.id)
    for (let i = 0; i < 9; i++) { now += MOON; s.tick() }
    for (const seat of [a, b]) {
      const { news, game } = s.state(seat)
      expect(news.map((x) => x.id)).toEqual(news.map((_, i) => i + 1))
      expect(game!.reports.every((r) => r.id > r.moon * 1000 && r.id < r.moon * 1000 + 20)).toBe(true)
    }
  })
  it('understands the numbers that it gave to a player, and not those of others', () => {
    const { world, a, b } = twoPeople(), g = s.state(a).game!, lord = g.clans[0]!.officers.find((o) => o.lord)!.id
    const wings = emptyWings()
    wings.fields = { units: unitsOf({ spear: 20 }), officers: [lord] }
    const march: Order = { type: 'march', from: 1, to: 0, mission: 'raid', wings }
    const foreign = structuredClone(march)
    foreign.wings.fields.officers = [s.state(b).game!.clans[1]!.officers[0]!.id]
    expect(s.order(a, id(), foreign)).toEqual({ ok: false, error: 'badCount' })
    expect(s.order(a, id(), march)).toEqual({ ok: true })
    const road = s.state(a).game!.marches[0]!.id
    expect(s.order(b, id(), { type: 'recall', march: road }).ok).toBe(false)
    expect(s.order(a, id(), { type: 'recall', march: road })).toEqual({ ok: true })
    expect(s.saved(world).marches[0]!.mission).toBe('return')
  })
  it('takes new luck before each moon', () => {
    const { world } = twoPeople(), seed = s.saved(world).seed
    s.close(); s = open()
    now += MOON; s.tick()
    expect(s.saved(world).seed).not.toBe(seed)
    expect(s.replay(world)).toEqual(s.saved(world))
  })
  it('refuses names with markup and names that exist', () => {
    const { a, b } = twoPeople()
    for (const clanName of ['<b>x</b>', '', 'a"b', 'x'.repeat(40), 5, 'kogane', 'TSUBAME']) expect(() => s.setSeat(b, { clanName, lordName: 'Rin', way: 'stone' })).toThrow()
    expect(() => s.setSeat(a, { clanName: 'Mar Azul', lordName: 'João d’Ávila', way: 'tide' })).not.toThrow()
  })
  it('stores no key and no session as plain text', () => {
    const { keys } = twoPeople(), host = s.hostKey()!, { token } = s.enter(keys[0])
    s.close()
    const file = readFileSync(join(folder, 'kuni.db')).toString('latin1')
    for (const secret of [...keys, host, token]) expect(file).not.toContain(secret)
    s = open()
  })
  it('stops an old link and its browsers when the host makes a new one', () => {
    const { a, keys } = twoPeople(), { token } = s.enter(keys[0])
    expect(s.who(token)).toEqual({ host: false, seat: a })
    const { key } = s.relink(a)
    expect(s.who(token)).toBeNull()
    expect(() => s.enter(keys[0])).toThrow('badLink')
    expect(s.enter(key).host).toBe(false)
  })
})

describe('over HTTP', () => {
  it('needs a session, checks the origin and limits size and speed', async () => {
    const { keys } = twoPeople(), hostKey = s.hostKey()!
    const server = serve(s, '<html><head></head><body><script>1</script></body></html>')
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
    const call = (path: string, body?: unknown, cookie = '', more: Record<string, string> = {}): Promise<Response> =>
      fetch(base + path, { method: body === undefined ? 'GET' : 'POST', body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body), headers: { cookie, ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...more } })
    const enter = async (key: string): Promise<string> => (await call('/api/enter', { key })).headers.get('set-cookie')!.split(';')[0]!
    try {
      expect(await (await call('/')).text()).toContain('kuni-server')
      expect((await call('/health')).status).toBe(200)
      for (const path of ['/api/me', '/api/stream', '/api/nothing']) expect((await call(path)).status).toBe(401)
      expect((await call('/api/enter', { key: 'wrong' })).status).toBe(401)
      const a = await enter(keys[0]!), host = await enter(hostKey)
      const mine = await (await call('/api/me', undefined, a)).json() as { state: { game: { seed: number } } }
      expect(mine.state.game.seed).toBe(0)
      for (const path of ['/api/host/start', '/api/host/remove', '/api/host/link']) expect((await call(path, { world: 1, seat: 2 }, a)).status).toBe(401)
      expect((await call('/api/order', { id: id(), order: build }, host)).status).toBe(401)
      expect(JSON.stringify(await (await call('/api/host', undefined, host)).json())).not.toMatch(/stores|posts|seed/)
      expect((await call('/api/order', { id: id(), order: build }, a, { origin: 'http://evil.example' })).status).toBe(403)
      expect((await call('/api/order', { id: id(), order: build }, a, { 'content-type': 'text/plain' })).status).toBe(400)
      expect((await call('/api/order', '{"id":', a)).status).toBe(400)
      expect((await call('/api/order', { id: id(), order: build, more: 'x'.repeat(20_000) }, a)).status).toBe(400)
      expect(await (await call('/api/order', { id: id(), order: build }, a)).json()).toMatchObject({ ok: true })
      const flood = await Promise.all(Array.from({ length: 80 }, () => call('/api/me', undefined, a)))
      expect(flood.filter((r) => r.status === 429).length).toBeGreaterThan(10)
    } finally { server.closeAllConnections(); server.close() }
  })
})

import { createHash, randomBytes, randomInt } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { concerns, endMoon, newGame, order, parseOrder, viewFor, type Difficulty, type Game, type LogEntry, type Order, type OrderError, type Setup, type Way } from '../src/engine'
import { Disguise, reportNumbers, withReport } from './disguise'
import type { HostWorld, NetError, PlayerState, WorldRules } from './protocol'

export const hash = (key: string): string => createHash('sha256').update(key).digest('hex')
const newKey = (): string => randomBytes(32).toString('base64url')
const WAYS: Way[] = ['blade', 'stone', 'field', 'shadow', 'tide']
const LEVELS: Difficulty[] = ['calm', 'even', 'harsh']
export const SEATS = 6
/** The winner stays on the screen for this many moons. Then a new era starts. */
export const REST_MOONS = 4
const NEWS_KEPT = 200
const SESSION_LIFE = 60 * 24 * 3600_000

const TABLES = `
  CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS worlds (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL, rules TEXT NOT NULL, era INTEGER NOT NULL DEFAULT 0, state TEXT, next_at INTEGER, left_ms INTEGER, paused INTEGER NOT NULL DEFAULT 0
  ) STRICT;
  CREATE TABLE IF NOT EXISTS eras (world INTEGER NOT NULL REFERENCES worlds ON DELETE CASCADE, era INTEGER NOT NULL, setup TEXT NOT NULL, winner TEXT, reason TEXT, moon INTEGER, PRIMARY KEY (world, era)) STRICT;
  CREATE TABLE IF NOT EXISTS seats (
    id INTEGER PRIMARY KEY, world INTEGER NOT NULL REFERENCES worlds ON DELETE CASCADE, key_hash TEXT NOT NULL UNIQUE,
    clan INTEGER, clan_name TEXT, lord_name TEXT, way TEXT, last_seen INTEGER, seen_news INTEGER NOT NULL DEFAULT 0
  ) STRICT;
  CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, seat INTEGER REFERENCES seats ON DELETE CASCADE, used INTEGER NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY, world INTEGER NOT NULL REFERENCES worlds ON DELETE CASCADE, era INTEGER NOT NULL, moon INTEGER NOT NULL, clan INTEGER NOT NULL,
    body TEXT NOT NULL, seed INTEGER, seat INTEGER, nonce TEXT, sent TEXT, at INTEGER NOT NULL, UNIQUE (seat, nonce)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS orders_of ON orders (world, era, id);
  CREATE TABLE IF NOT EXISTS news (world INTEGER NOT NULL REFERENCES worlds ON DELETE CASCADE, clan INTEGER NOT NULL, id INTEGER NOT NULL, entry TEXT NOT NULL, PRIMARY KEY (world, clan, id)) STRICT;
`
interface WorldRow { id: number; name: string; rules: string; era: number; state: string | null; next_at: number | null; left_ms: number | null; paused: number }
interface SeatRow { id: number; world: number; key_hash: string; clan: number | null; clan_name: string | null; lord_name: string | null; way: Way | null; last_seen: number | null; seen_news: number }
export type Who = { host: true } | { host: false; seat: number }

/** A refusal that the client may see. */
export class Refused extends Error {
  constructor(readonly code: NetError) { super(code) }
}
const NAME = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} '’-]*$/u
export function cleanName(v: unknown, max: number): string {
  if (typeof v !== 'string') throw new Refused('badName')
  const s = v.normalize('NFC').trim().replace(/ +/g, ' ')
  if (!s || s.length > max || !NAME.test(s)) throw new Refused('badName')
  return s
}
const number = (v: unknown, min: number, max: number): number => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) throw new Refused('badRequest')
  return v
}

/** All worlds of one server. Every change runs in one transaction, one after the other. */
export class Service {
  private db: DatabaseSync
  private secret: string
  /** Called after a change of a world. */
  onChange: (world: number) => void = () => {}

  constructor(file: string, private now: () => number = Date.now) {
    this.db = new DatabaseSync(file)
    this.db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON;')
    this.db.exec(TABLES)
    this.run(`INSERT OR IGNORE INTO meta VALUES ('secret', ?)`, newKey())
    this.secret = this.row<{ value: string }>(`SELECT value FROM meta WHERE key = 'secret'`)!.value
  }
  close(): void { this.db.close() }
  private row<T>(sql: string, ...a: (string | number | null)[]): T | undefined { return this.db.prepare(sql).get(...a) as T | undefined }
  private rows<T>(sql: string, ...a: (string | number | null)[]): T[] { return this.db.prepare(sql).all(...a) as T[] }
  private run(sql: string, ...a: (string | number | null)[]): number { return Number(this.db.prepare(sql).run(...a).lastInsertRowid) }
  private write<T>(work: () => T): T {
    this.db.exec('BEGIN IMMEDIATE')
    try { const r = work(); this.db.exec('COMMIT'); return r } catch (e) { this.db.exec('ROLLBACK'); throw e }
  }

  // The door

  /** Sets the key of the host. Returns a new key when it had to make one. */
  hostKey(given?: string, renew = false): string | null {
    const old = this.row<{ value: string }>(`SELECT value FROM meta WHERE key = 'host'`)?.value
    if (given === undefined && old && !renew) return null
    const key = given ?? newKey(), h = hash(key)
    if (h !== old) this.write(() => {
      this.run(`INSERT INTO meta VALUES ('host', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value`, h)
      this.run('DELETE FROM sessions WHERE seat IS NULL')
    })
    return given === undefined ? key : null
  }
  /** Trades the key from a link for a session. */
  enter(key: unknown): { token: string; host: boolean } {
    if (typeof key !== 'string' || key.length > 200) throw new Refused('badLink')
    const h = hash(key), host = this.row(`SELECT 1 FROM meta WHERE key = 'host' AND value = ?`, h) !== undefined
    const seat = host ? null : this.row<SeatRow>('SELECT * FROM seats WHERE key_hash = ?', h)
    if (!host && !seat) throw new Refused('badLink')
    const token = newKey()
    this.write(() => {
      this.run('DELETE FROM sessions WHERE used < ?', this.now() - SESSION_LIFE)
      this.run('INSERT INTO sessions VALUES (?, ?, ?)', hash(token), seat?.id ?? null, this.now())
      // A link opens at most ten browsers. The oldest one must enter again.
      this.run('DELETE FROM sessions WHERE seat IS ? AND hash NOT IN (SELECT hash FROM sessions WHERE seat IS ? ORDER BY used DESC, rowid DESC LIMIT 10)', seat?.id ?? null, seat?.id ?? null)
    })
    return { token, host }
  }
  who(token: string | undefined): Who | null {
    if (!token) return null
    const h = hash(token), s = this.row<{ seat: number | null; used: number }>('SELECT seat, used FROM sessions WHERE hash = ?', h)
    if (!s || s.used < this.now() - SESSION_LIFE) return null
    if (s.used < this.now() - 3600_000) this.run('UPDATE sessions SET used = ? WHERE hash = ?', this.now(), h)
    return s.seat === null ? { host: true } : { host: false, seat: s.seat }
  }
  leave(token: string): void { this.run('DELETE FROM sessions WHERE hash = ?', hash(token)) }

  // The player

  private seat(id: number): SeatRow {
    const s = this.row<SeatRow>('SELECT * FROM seats WHERE id = ?', id)
    if (!s) throw new Refused('badLink')
    return s
  }
  private world(id: number): WorldRow {
    const w = this.row<WorldRow>('SELECT * FROM worlds WHERE id = ?', id)
    if (!w) throw new Refused('noWorld')
    return w
  }
  worldOf(seat: number): number { return this.seat(seat).world }

  state(seatId: number): PlayerState {
    const s = this.seat(seatId), w = this.world(s.world), g = w.state && s.clan !== null ? JSON.parse(w.state) as Game : null
    const rules = JSON.parse(w.rules) as WorldRules
    const view = g && viewFor(g, s.clan!), numbers = view && reportNumbers(view)
    return {
      world: {
        id: w.id, name: w.name, era: w.era, started: w.state !== null, paused: w.paused === 1, moonMs: rules.moonMs, awayMoons: rules.awayMoons,
        leftMs: w.paused ? w.left_ms : w.next_at === null ? null : Math.max(0, w.next_at - this.now()),
        // In the first room, people see who is there. In the game, the map tells them.
        people: this.rows<SeatRow>('SELECT * FROM seats WHERE world = ? AND clan_name IS NOT NULL ORDER BY id', w.id).map((x) => ({ clanName: x.clan_name!, lordName: x.lord_name!, you: x.id === s.id })),
        eras: this.rows<{ era: number; winner: string; reason: string; moon: number }>('SELECT era, winner, reason, moon FROM eras WHERE world = ? AND winner IS NOT NULL ORDER BY era DESC LIMIT 20', w.id).map((e) => ({ ...e })),
      },
      seat: { clan: g ? s.clan : null, clanName: s.clan_name, lordName: s.lord_name, way: s.way },
      game: view && this.disguise(s).hide(view, s.clan!),
      news: g ? this.rows<{ id: number; entry: string }>('SELECT id, entry FROM news WHERE world = ? AND clan = ? AND id > ? ORDER BY id', w.id, s.clan, s.seen_news).map((n) => ({ id: n.id, entry: withReport(JSON.parse(n.entry) as LogEntry, numbers!) })) : [],
    }
  }
  private disguise(s: SeatRow): Disguise { return new Disguise(this.secret, s.id) }
  /** The person chooses a name and a way. It counts for the next era. */
  setSeat(seatId: number, body: Record<string, unknown>): void {
    const s = this.seat(seatId), clanName = cleanName(body.clanName, 14), lordName = cleanName(body.lordName, 24)
    if (!WAYS.includes(body.way as Way)) throw new Refused('badRequest')
    const same = (a: string): string => a.normalize('NFKC').toLocaleLowerCase('en')
    const taken = [...this.rows<{ clan_name: string }>('SELECT clan_name FROM seats WHERE world = ? AND id <> ? AND clan_name IS NOT NULL', s.world, s.id).map((x) => x.clan_name), 'Iwagaki', 'Kogane', 'Kagerō', 'Hayakaze', 'Akaoni']
    if (taken.some((n) => same(n) === same(clanName))) throw new Refused('nameTaken')
    this.run('UPDATE seats SET clan_name = ?, lord_name = ?, way = ?, last_seen = ? WHERE id = ?', clanName, lordName, body.way as Way, this.now(), s.id)
    this.onChange(s.world)
  }
  /** One order. The same order number never runs twice. */
  order(seatId: number, nonce: unknown, raw: unknown): { ok: true } | { ok: false; error: OrderError } {
    const o = parseOrder(raw)
    if (!o || typeof nonce !== 'string' || !/^[\w-]{8,64}$/.test(nonce)) throw new Refused('badRequest')
    this.tick(this.seat(seatId).world)
    const r = this.write(() => {
      const s = this.seat(seatId), w = this.world(s.world)
      if (!w.state || s.clan === null) throw new Refused('notStarted')
      if (w.paused) throw new Refused('paused')
      const sent = JSON.stringify(o), known = this.row<{ sent: string }>('SELECT sent FROM orders WHERE seat = ? AND nonce = ?', s.id, nonce)
      if (known && known.sent !== sent) throw new Refused('badRequest')
      if (known) return { ok: true } as const
      const g = JSON.parse(w.state) as Game, news = this.listen(g)
      this.back(w, g, s)
      const real = this.disguise(s).reveal(o, g, g.clans[s.clan]!), seed = this.shake(g)
      const result = order(g, s.clan, real)
      if (!result.ok) return result
      this.run('INSERT INTO orders (world, era, moon, clan, body, seed, seat, nonce, sent, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', w.id, w.era, g.moon, s.clan, JSON.stringify(real), seed, s.id, nonce, sent, this.now())
      this.tell(w.id, g, news(), s.clan)
      this.run('UPDATE worlds SET state = ? WHERE id = ?', JSON.stringify(g), w.id)
      return result
    })
    if (r.ok) this.onChange(this.seat(seatId).world)
    return r
  }
  /** The person is here and has read the news up to this number. */
  seen(seatId: number, news: unknown): void {
    const upTo = Math.floor(number(news, 0, Number.MAX_SAFE_INTEGER))
    const changed = this.write(() => {
      const s = this.seat(seatId), w = this.world(s.world)
      const last = this.row<{ n: number | null }>('SELECT max(id) n FROM news WHERE world = ? AND clan = ?', w.id, s.clan)?.n ?? 0
      this.run('UPDATE seats SET seen_news = max(seen_news, ?) WHERE id = ?', Math.min(upTo, last), s.id)
      if (!w.state || s.clan === null) { this.run('UPDATE seats SET last_seen = ? WHERE id = ?', this.now(), s.id); return false }
      const g = JSON.parse(w.state) as Game
      if (!this.back(w, g, s)) return false
      this.run('UPDATE worlds SET state = ? WHERE id = ?', JSON.stringify(g), w.id)
      return true
    })
    if (changed) this.onChange(this.seat(seatId).world)
  }
  /** The steward hands the house back. */
  private back(w: WorldRow, g: Game, s: SeatRow): boolean {
    this.run('UPDATE seats SET last_seen = ? WHERE id = ?', this.now(), s.id)
    return this.setAway(w, g, s.clan!, false)
  }
  private setAway(w: WorldRow, g: Game, clan: number, away: boolean): boolean {
    const c = g.clans[clan]!
    if (!!c.away === away) return false
    c.away = away
    this.run('INSERT INTO orders (world, era, moon, clan, body, at) VALUES (?, ?, ?, ?, ?, ?)', w.id, w.era, g.moon, clan, JSON.stringify({ type: 'away', on: away }), this.now())
    return true
  }
  /** New luck before every order and every moon. A player who works out an old seed from what they saw learns nothing about the next battle. */
  private shake(g: Game): number { return (g.seed = randomInt(2 ** 32) | 0) }
  /** Finds the log entries that come after this point. */
  private listen(g: Game): () => LogEntry[] {
    const known = new Set(g.log)
    return () => g.log.filter((e) => !known.has(e))
  }
  private tell(world: number, g: Game, entries: LogEntry[], except?: number): void {
    for (const c of g.clans) {
      if (!c.human || c.id === except) continue
      const mine = entries.filter((e) => concerns(e, c.id))
      // Each clan has its own count. A shared count would tell how much happens to the others.
      for (const e of mine) this.run('INSERT INTO news SELECT ?1, ?2, coalesce(max(id), 0) + 1, ?3 FROM news WHERE world = ?1 AND clan = ?2', world, c.id, JSON.stringify(e))
      if (mine.length) this.run('DELETE FROM news WHERE world = ? AND clan = ? AND id NOT IN (SELECT id FROM news WHERE world = ? AND clan = ? ORDER BY id DESC LIMIT ?)', world, c.id, world, c.id, NEWS_KEPT)
    }
  }

  // The clock

  /** Plays the moons that are due. After a long stop, it plays only as many as the host allows. */
  tick(only?: number): void {
    for (const { id } of this.rows<{ id: number }>('SELECT id FROM worlds WHERE paused = 0 AND next_at <= ? AND (? IS NULL OR id = ?)', this.now(), only ?? null, only ?? null)) {
      const w = this.world(id), rules = JSON.parse(w.rules) as WorldRules
      // After a long stop, the clock starts again from now.
      const first = this.now() - (rules.catchUp - 1) * rules.moonMs
      if (w.next_at! < first) this.run('UPDATE worlds SET next_at = ? WHERE id = ?', first, id)
      for (let i = 0; i < rules.catchUp; i++) {
        const at = this.world(id).next_at
        if (at === null || at > this.now()) break
        if (!this.moon(id, at)) break
      }
      this.onChange(id)
    }
  }
  /** One moon, or the start of a new era after the rest. Returns false when an era ended or began. */
  private moon(id: number, at: number): boolean {
    return this.write(() => {
      const w = this.world(id), g = JSON.parse(w.state!) as Game, rules = JSON.parse(w.rules) as WorldRules
      if (g.outcome) { this.newEra(w, this.now()); return false }
      for (const s of this.rows<SeatRow>('SELECT * FROM seats WHERE world = ? AND clan IS NOT NULL', id)) {
        this.setAway(w, g, s.clan!, at - (s.last_seen ?? 0) > rules.awayMoons * rules.moonMs)
      }
      const news = this.listen(g), seed = this.shake(g)
      this.run('INSERT INTO orders (world, era, moon, clan, body, seed, at) VALUES (?, ?, ?, -1, ?, ?, ?)', id, w.era, g.moon, JSON.stringify({ type: 'moon' }), seed, this.now())
      endMoon(g)
      this.tell(id, g, news())
      const over = g.outcome as Game['outcome']
      if (over) this.run('UPDATE eras SET winner = ?, reason = ?, moon = ? WHERE world = ? AND era = ?', g.clans[over.winner]!.name, over.reason, g.moon, id, w.era)
      this.run('UPDATE worlds SET state = ?, next_at = ? WHERE id = ?', JSON.stringify(g), over ? this.now() + REST_MOONS * rules.moonMs : at + rules.moonMs, id)
      return !over
    })
  }
  private newEra(w: WorldRow, at: number): void {
    const rules = JSON.parse(w.rules) as WorldRules
    const people = this.rows<SeatRow>('SELECT * FROM seats WHERE world = ? AND clan_name IS NOT NULL ORDER BY id', w.id).slice(0, SEATS)
    if (!people.length) throw new Refused('nobody')
    // Each era turns the places, so nobody keeps the same corner of the map.
    const turn = w.era % people.length, order = [...people.slice(turn), ...people.slice(0, turn)]
    const [first, ...others] = order.map((p) => ({ clanName: p.clan_name!, lordName: p.lord_name!, way: p.way! }))
    const setup: Setup = { ...first!, others, seed: randomInt(2 ** 31), difficulty: rules.difficulty, tutorial: false }
    this.run('UPDATE seats SET clan = NULL, seen_news = 0 WHERE world = ?', w.id)
    this.run('DELETE FROM news WHERE world = ?', w.id)
    order.forEach((p, i) => this.run('UPDATE seats SET clan = ?, last_seen = CASE WHEN ? THEN ? ELSE last_seen END WHERE id = ?', i, w.era === 0 ? 1 : 0, at, p.id))
    this.run('INSERT INTO eras (world, era, setup) VALUES (?, ?, ?)', w.id, w.era + 1, JSON.stringify(setup))
    this.run('UPDATE worlds SET era = era + 1, state = ?, next_at = ?, left_ms = NULL, paused = 0 WHERE id = ?', JSON.stringify(newGame(setup)), at + rules.moonMs, w.id)
  }

  // The host. The host sees who holds a seat, never what a clan owns.

  hostView(): HostWorld[] {
    return this.rows<WorldRow>('SELECT * FROM worlds ORDER BY id').map((w) => {
      const g = w.state ? JSON.parse(w.state) as Game : null
      return {
        id: w.id, name: w.name, era: w.era, moon: g?.moon ?? null, over: !!g?.outcome, paused: w.paused === 1, rules: JSON.parse(w.rules) as WorldRules,
        leftMs: w.paused ? w.left_ms : w.next_at === null ? null : Math.max(0, w.next_at - this.now()),
        seats: this.rows<SeatRow>('SELECT * FROM seats WHERE world = ? ORDER BY id', w.id).map((s) => ({
          id: s.id, clanName: s.clan_name, lordName: s.lord_name, playing: s.clan !== null, days: s.last_seen === null ? null : Math.floor((this.now() - s.last_seen) / 86400_000),
        })),
      }
    })
  }
  createWorld(b: Record<string, unknown>): { world: number; links: { seat: number; key: string }[] } {
    if (!LEVELS.includes(b.difficulty as Difficulty)) throw new Refused('badRequest')
    const rules: WorldRules = {
      moonMs: Math.round(number(b.moonMinutes, 0.05, 7 * 24 * 60) * 60_000), difficulty: b.difficulty as Difficulty,
      catchUp: Math.floor(number(b.catchUp, 1, 60)), awayMoons: Math.floor(number(b.awayMoons, 1, 200)),
    }
    const name = cleanName(b.name, 30), seats = Math.floor(number(b.seats, 1, SEATS))
    if (this.rows('SELECT id FROM worlds').length >= 20) throw new Refused('full')
    return this.write(() => {
      const world = this.run('INSERT INTO worlds (name, rules) VALUES (?, ?)', name, JSON.stringify(rules))
      return { world, links: Array.from({ length: seats }, () => this.newSeat(world)) }
    })
  }
  private newSeat(world: number): { seat: number; key: string } {
    const key = newKey()
    return { seat: this.run('INSERT INTO seats (world, key_hash) VALUES (?, ?)', world, hash(key)), key }
  }
  addSeat(world: number): { seat: number; key: string } {
    this.world(world)
    if (this.rows('SELECT id FROM seats WHERE world = ?', world).length >= SEATS) throw new Refused('full')
    return this.write(() => this.newSeat(world))
  }
  /** A new link for a seat. The old link and every browser that used it stop working. */
  relink(seat: number): { seat: number; key: string } {
    this.seat(seat)
    const key = newKey()
    this.write(() => {
      this.run('UPDATE seats SET key_hash = ? WHERE id = ?', hash(key), seat)
      this.run('DELETE FROM sessions WHERE seat = ?', seat)
    })
    return { seat, key }
  }
  start(world: number): void {
    this.write(() => {
      const w = this.world(world)
      if (w.state && !(JSON.parse(w.state) as Game).outcome) throw new Refused('started')
      this.newEra(w, this.now())
    })
    this.onChange(world)
  }
  pause(world: number, on: boolean): void {
    this.tick(world)
    const w = this.world(world)
    if (!w.state) throw new Refused('notStarted')
    if (on && !w.paused) this.run('UPDATE worlds SET paused = 1, left_ms = ?, next_at = NULL WHERE id = ?', Math.max(0, w.next_at! - this.now()), world)
    if (!on && w.paused) this.run('UPDATE worlds SET paused = 0, next_at = ?, left_ms = NULL WHERE id = ?', this.now() + (w.left_ms ?? 0), world)
    this.onChange(world)
  }
  remove(world: number): void {
    this.world(world)
    this.run('DELETE FROM worlds WHERE id = ?', world)
    this.onChange(world)
  }

  /** Plays an era again from its orders. It must give the saved state. */
  replay(world: number): Game {
    const w = this.world(world), setup = JSON.parse(this.row<{ setup: string }>('SELECT setup FROM eras WHERE world = ? AND era = ?', world, w.era)!.setup) as Setup
    const g = newGame(setup)
    for (const o of this.rows<{ clan: number; body: string; seed: number | null }>('SELECT clan, body, seed FROM orders WHERE world = ? AND era = ? ORDER BY id', world, w.era)) {
      const body = JSON.parse(o.body) as { type: string; on?: boolean }
      if (o.seed !== null) g.seed = o.seed
      if (body.type === 'moon') endMoon(g)
      else if (body.type === 'away') g.clans[o.clan]!.away = body.on === true
      else order(g, o.clan, body as Order)
    }
    return g
  }
  saved(world: number): Game { return JSON.parse(this.world(world).state!) as Game }
}

import { createHash } from 'node:crypto'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import type { NetError } from './protocol'
import { Refused, type Service, type Who } from './service'

const BODY_LIMIT = 16 * 1024
/** The host may also play, so each role has its own cookie. */
const COOKIE = { host: 'kuni_host', player: 'kuni_seat' }
const STATUS: Partial<Record<NetError, number>> = { badLink: 401, notAllowed: 403, noWorld: 404, tooMany: 429 }

/** A bucket of tokens for each visitor. It fills again with time. */
class Limit {
  private buckets = new Map<string, { left: number; at: number }>()
  constructor(private size: number, private perSecond: number) {}
  take(who: string): boolean {
    const now = Date.now(), b = this.buckets.get(who) ?? { left: this.size, at: now }
    b.left = Math.min(this.size, b.left + ((now - b.at) / 1000) * this.perSecond)
    b.at = now
    if (this.buckets.size > 5000) this.buckets.clear()
    this.buckets.set(who, b)
    if (b.left < 1) return false
    b.left--
    return true
  }
}

function read(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    if (!/^application\/json\b/.test(req.headers['content-type'] ?? '') || Number(req.headers['content-length'] ?? 0) > BODY_LIMIT) { req.resume(); reject(new Refused('badRequest')); return }
    const parts: Buffer[] = []
    let size = 0
    req.on('data', (d: Buffer) => {
      size += d.length
      if (size > BODY_LIMIT) { reject(new Refused('badRequest')); req.destroy(); return }
      parts.push(d)
    })
    req.on('error', () => reject(new Refused('badRequest')))
    req.on('end', () => {
      try {
        const v = JSON.parse(Buffer.concat(parts).toString('utf8')) as unknown
        if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Error()
        resolve(v as Record<string, unknown>)
      } catch { reject(new Refused('badRequest')) }
    })
  })
}

export function serve(service: Service, page: string, behindProxy = false): Server {
  // The page is one file with its script inside. Only that script may run.
  const marked = page.replace('<head>', '<head><meta name="kuni-server" content="1" />')
  const scripts = [...marked.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]!).digest('base64')}'`)
  const headers = {
    'Content-Security-Policy': `default-src 'none'; script-src ${scripts.join(' ')}; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store',
  }
  const byAddress = new Limit(120, 30), byPerson = new Limit(40, 8), entering = new Limit(20, 0.5)

  interface Stream { res: ServerResponse; seat: number; token: string; last: string }
  const streams = new Set<Stream>()
  /** What this seat sees now, without the clock. A page hears of a change only when its own view changed. */
  const look = (seat: number): string => {
    const s = service.state(seat)
    return createHash('sha256').update(JSON.stringify({ ...s, world: { ...s.world, leftMs: null } })).digest('hex')
  }
  service.onChange = (world) => {
    for (const s of streams) {
      try {
        if (service.worldOf(s.seat) !== world) continue
        const now = look(s.seat)
        if (now === s.last) continue
        s.last = now
        s.res.write('data: change\n\n')
      } catch { s.res.end() }
    }
  }
  const beat = setInterval(() => { for (const s of streams) if (service.who(s.token)) s.res.write(': here\n\n'); else s.res.end() }, 20_000)

  const send = (res: ServerResponse, status: number, body: unknown, more: Record<string, string> = {}): void => {
    res.writeHead(status, { ...headers, 'Content-Type': 'application/json; charset=utf-8', ...more })
    res.end(JSON.stringify(body))
  }
  const drop = (seat: number): void => { for (const s of streams) if (s.seat === seat) s.res.end() }

  async function api(req: IncomingMessage, res: ServerResponse, path: string): Promise<void> {
    // The last address in this header comes from our own proxy.
    const address = (behindProxy ? String(req.headers['x-forwarded-for'] ?? '').split(',').at(-1)!.trim() : '') || (req.socket.remoteAddress ?? '')
    if (!byAddress.take(address)) throw new Refused('tooMany')
    const held = (name: string): string | undefined => new RegExp(`(?:^|;\\s*)${name}=([\\w-]{20,100})(?:;|$)`).exec(req.headers.cookie ?? '')?.[1]
    const cookie = (role: keyof typeof COOKIE, value: string, age: number): Record<string, string> => ({
      'Set-Cookie': `${COOKIE[role]}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`,
    })
    const post = req.method === 'POST'
    // Another site must not send orders with the cookie of a player. The strict cookie and the JSON type stop it too,
    // so a proxy that changes the host name may turn this check off.
    const origin = req.headers.origin
    if (post && !behindProxy && origin !== undefined && (!URL.canParse(origin) || new URL(origin).host !== req.headers.host)) throw new Refused('notAllowed')
    if (post && path === '/api/enter') {
      if (!entering.take(address)) throw new Refused('tooMany')
      const { token: fresh, host } = service.enter((await read(req)).key)
      const role = host ? 'host' : 'player', old = held(COOKIE[role])
      if (old) service.leave(old)
      return send(res, 200, { host }, cookie(role, fresh, 60 * 24 * 3600))
    }
    const asHost = path === '/api/host' || path.startsWith('/api/host/')
    const token = held(asHost ? COOKIE.host : COOKIE.player), who: Who | null = service.who(token)
    if (!who || !token || who.host !== asHost) throw new Refused('badLink')
    if (!byPerson.take(who.host ? 'host' : `seat ${who.seat}`)) throw new Refused('tooMany')
    if (post && path === '/api/leave') { service.leave(token); return send(res, 200, { ok: true }, cookie('player', '', 0)) }

    if (who.host) {
      if (!post && path === '/api/host') return send(res, 200, { worlds: service.hostView() })
      if (!post) throw new Refused('notAllowed')
      const b = await read(req), id = (k: string): number => { const v = b[k]; if (typeof v !== 'number' || !Number.isInteger(v)) throw new Refused('badRequest'); return v }
      let links: { seat: number; key: string }[] = []
      switch (path) {
        case '/api/host/world': links = service.createWorld(b).links; break
        case '/api/host/seat': links = [service.addSeat(id('world'))]; break
        case '/api/host/link': links = [service.relink(id('seat'))]; drop(id('seat')); break
        case '/api/host/start': service.start(id('world')); break
        case '/api/host/pause': service.pause(id('world'), b.paused === true); break
        case '/api/host/remove': service.remove(id('world')); break
        default: throw new Refused('notAllowed')
      }
      return send(res, 200, { worlds: service.hostView(), links })
    }

    const { seat } = who
    if (!post && path === '/api/me') { service.tick(service.worldOf(seat)); return send(res, 200, { state: service.state(seat) }) }
    if (!post && path === '/api/stream') {
      if (streams.size >= 200 || [...streams].filter((s) => s.seat === seat).length >= 6) throw new Refused('tooMany')
      res.writeHead(200, { ...headers, 'Content-Type': 'text/event-stream', 'X-Accel-Buffering': 'no' })
      const s: Stream = { res, seat, token, last: look(seat) }
      streams.add(s)
      res.write('data: change\n\n')
      req.on('close', () => streams.delete(s))
      res.on('close', () => streams.delete(s))
      return
    }
    if (!post) throw new Refused('notAllowed')
    const b = await read(req)
    switch (path) {
      case '/api/seat': service.setSeat(seat, b); break
      case '/api/seen': service.seen(seat, b.news); break
      case '/api/order': return send(res, 200, { ...service.order(seat, b.id, b.order), state: service.state(seat) })
      default: throw new Refused('notAllowed')
    }
    return send(res, 200, { state: service.state(seat) })
  }

  const server = createServer({ maxHeaderSize: 8192, headersTimeout: 10_000, requestTimeout: 20_000 }, (req, res) => {
    const path = (req.url ?? '/').split('?')[0]!
    if (path.startsWith('/api/')) {
      api(req, res, path).catch((e: unknown) => {
        if (!(e instanceof Refused)) console.error(e)
        if (res.headersSent) { res.end(); return }
        const code: NetError = e instanceof Refused ? e.code : 'badRequest'
        send(res, e instanceof Refused ? STATUS[code] ?? 400 : 500, { error: code }, { Connection: 'close' })
      })
      return
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, headers).end(); return }
    if (path === '/health') { res.writeHead(200, { ...headers, 'Content-Type': 'text/plain' }).end('ok'); return }
    if (path !== '/') { res.writeHead(404, headers).end(); return }
    res.writeHead(200, { ...headers, 'Content-Type': 'text/html; charset=utf-8' }).end(req.method === 'HEAD' ? undefined : marked)
  })
  server.maxConnections = 400
  server.on('close', () => clearInterval(beat))
  return server
}

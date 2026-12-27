import { computed, reactive } from 'vue'
import { order, type Order, type Result } from '../engine'
import type { HostWorld, NetError, OrderReply, PlayerState } from '../../server/protocol'
import { connect, ME, say, show, t, ui } from './store'

/** `none` is a game alone. The other pages exist only when a Kuni server sent this file. */
type Page = 'none' | 'loading' | 'closed' | 'lost' | 'room' | 'play' | 'host'
export const net = reactive({
  page: 'none' as Page, state: null as PlayerState | null, offline: false, clock: 0, nextAt: null as number | null,
  /** The first news after a visit, and the word of the steward. */
  visit: false, steward: false,
  worlds: [] as HostWorld[], links: {} as Record<number, string>,
})

class Failure extends Error { constructor(readonly code: NetError) { super(code) } }
async function api<T>(path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  } catch { throw new Failure('offline') }
  const data = await res.json().catch(() => ({ error: 'offline' })) as T & { error?: NetError }
  if (!res.ok) throw new Failure(data.error ?? 'offline')
  return data
}
const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))
const codeOf = (e: unknown): NetError => (e instanceof Failure ? e.code : 'offline')
/** Randomness that also works on a page without HTTPS. */
const ticket = (): string => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')

let stream: EventSource | null = null, sending = 0, stale = false, lastInput = 0, unread = 0, seenAt = 0
let queue: Promise<unknown> = Promise.resolve()

const readKey = (s: PlayerState): string => `kuni.read.${s.world.id}.${s.world.era}`
const stored = (key: string): number => { try { return Number(localStorage.getItem(key)) || 0 } catch { return 0 } }

function take(s: PlayerState): void {
  const before = net.state, first = net.page !== 'play' || before?.world.era !== s.world.era
  net.state = s
  net.offline = false
  net.nextAt = s.world.leftMs === null ? null : performance.now() + s.world.leftMs
  if (!s.game || s.seat.clan === null) { net.page = 'room'; ui.game = null; return }
  connect(s.seat.clan, send)
  if (!first && before?.game?.moon !== s.game.moon && performance.now() - lastInput < 120_000) { net.visit = false; net.steward = false }
  if (first) { net.visit = true; net.steward = s.game.clans[s.seat.clan]!.away === true }
  show(s.game, first, first ? stored(readKey(s)) : ui.read)
  if (first) ui.guide = -1
  if (s.news.length) {
    ui.news = s.news.slice(-40).map((n) => n.entry)
    ui.newsOpen = true
    unread = s.news.at(-1)!.id
  } else if (first && net.steward) { ui.news = []; ui.newsOpen = true }
  net.page = 'play'
  if (first || performance.now() - lastInput < 120_000) here()
}
/** Tells the server that a person is really here. An open page alone does not count, or the steward would never come. */
function here(): void {
  if (net.page !== 'play' || document.visibilityState !== 'visible') return
  seenAt = performance.now()
  void api('/api/seen', { news: unread }).catch(() => {})
}
export function newsRead(): void { ui.newsOpen = false; net.visit = false; net.steward = false }

async function refresh(): Promise<void> {
  if (sending) { stale = true; return }
  try {
    const { state } = await api<{ state: PlayerState }>('/api/me')
    if (sending) { stale = true; return }
    take(state)
  } catch (e) {
    const code = codeOf(e)
    if (code === 'badLink') { close(); net.page = net.page === 'loading' ? 'closed' : 'lost'; return }
    net.offline = true
    if (net.page === 'loading' || code === 'tooMany') { await wait(3000); void refresh() }
  }
}
function listen(): void {
  stream?.close()
  stream = new EventSource('/api/stream')
  stream.onmessage = () => { void refresh() }
  stream.onerror = () => {
    net.offline = true
    // The browser tries again by itself, but not after a refusal.
    if (stream?.readyState === EventSource.CLOSED) setTimeout(() => { if (net.page === 'play' || net.page === 'room') { void refresh().then(() => { if (stream) listen() }) } }, 3000)
  }
}
function close(): void { stream?.close(); stream = null; ui.game = null; connect(0, null) }

/** Orders go one after the other. The same ticket makes a second try safe. */
async function send(o: Order): Promise<Result> {
  sending++
  // The new places of the troops show at once. All they need is in this view.
  if (o.type === 'post') order(ui.game!, ME, o)
  const id = ticket()
  const work = queue.then(async () => {
    for (let i = 0; ; i++) {
      try { return await api<OrderReply>('/api/order', { id, order: o }) } catch (e) {
        if (!['offline', 'tooMany'].includes(codeOf(e)) || i >= 4) throw e
        await wait(500 * 2 ** i)
      }
    }
  })
  queue = work.catch(() => {})
  try {
    const r = await work
    sending--
    if (!sending) { stale = false; take(r.state) }
    return r
  } catch (e) {
    sending--
    say(t.value.net.errors[codeOf(e)])
    if (!sending) void refresh()
    throw e
  }
}

export async function chooseSeat(form: { clanName: string; lordName: string; way: string }): Promise<void> {
  try { take((await api<{ state: PlayerState }>('/api/seat', form)).state) } catch (e) { say(t.value.net.errors[codeOf(e)]) }
}
export async function leaveServer(): Promise<void> {
  await api('/api/leave', {}).catch(() => {})
  close()
  ui.menu = false
  net.page = 'closed'
}

/** Runs one action of the host. New links appear only in this answer. */
export async function host(action: 'world' | 'seat' | 'link' | 'start' | 'pause' | 'remove' | null, body: object = {}): Promise<boolean> {
  try {
    const r = await api<{ worlds: HostWorld[]; links?: { seat: number; key: string }[] }>(action ? `/api/host/${action}` : '/api/host', action ? body : undefined)
    net.worlds = r.worlds
    for (const l of r.links ?? []) net.links[l.seat] = `${location.origin}/#/enter/${l.key}`
    return true
  } catch (e) {
    if (codeOf(e) === 'badLink') net.page = 'lost'
    else say(t.value.net.errors[codeOf(e)])
    return false
  }
}

export function clockText(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), two = (n: number): string => String(n).padStart(2, '0')
  return h ? `${h}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`
}
export const left = computed(() => {
  if (net.state?.world.paused) return t.value.net.paused
  return net.nextAt === null ? '' : clockText(net.nextAt - Math.max(net.clock, 0))
})

export async function openPage(): Promise<void> {
  const key = /^#\/enter\/([\w-]+)$/.exec(location.hash)?.[1]
  close()
  net.state = null
  net.page = 'loading'
  let asHost = location.hash === '#/host'
  if (key) {
    try { asHost = (await api<{ host: boolean }>('/api/enter', { key })).host } catch (e) {
      if (codeOf(e) === 'offline') { net.offline = true; await wait(3000); return openPage() }
      say(t.value.net.errors[codeOf(e)])
      net.page = 'lost'
      return
    }
    // The key leaves the address bar, so it does not stay in the history or in a screenshot.
    history.replaceState(null, '', asHost ? '#/host' : '#/')
  }
  if (asHost) {
    if (await host(null)) net.page = 'host'
    // The host is not known in this browser yet. No link was used, so no link is wrong.
    else if (!key) net.page = 'closed'
    return
  }
  await refresh()
  if (net.state) listen()
}

/** Takes a key, or a whole link. */
export function enterWith(text: string): void { location.hash = `#/enter/${text.trim().split('/').at(-1)}` }

export function startNet(): void {
  if (!document.querySelector('meta[name="kuni-server"]')) return
  void openPage()
  addEventListener('hashchange', () => { void openPage() })
  setInterval(() => {
    net.clock = performance.now()
    if (stale && !sending) { stale = false; void refresh() }
  }, 500)
  setInterval(() => { if (net.page === 'host' && document.visibilityState === 'visible') void host(null) }, 10_000)
  const input = (): void => { lastInput = performance.now(); if (lastInput - seenAt > 60_000) here() }
  addEventListener('pointerdown', input)
  addEventListener('keydown', input)
  document.addEventListener('visibilitychange', here)
}
export function playAlone(): void { close(); net.page = 'none' }

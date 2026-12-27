import { computed, reactive, watch } from 'vue'
import {
  canSeeMarch, concerns, count, endMoon, fiefsOf, newGame, order, PLACES, sumPosts, type BattleReport, type Clan, type Fief, type Game, type LogEntry, type Order, type Setup,
} from '../engine'
import type { Result } from '../engine'
import { en, pt, type Texts } from './texts'

export type View = 'map' | 'fief' | 'defence' | 'clan' | 'reports'
/** The seat of the person at this screen. It is 0 in a game alone. A server may give another one. */
export let ME = 0
const SAVE = 'kuni.save', LANG = 'kuni.lang'

interface SaveFile { app: 'kuni'; game: Game; guide: number; read: number }
interface State {
  game: Game | null; lang: 'pt' | 'en'; view: View; fief: number; target: number | null; planning: { from: number; to: number } | null
  toast: string; battle: number | null; news: LogEntry[]; newsOpen: boolean; guide: number; help: boolean; menu: boolean; ending: boolean; read: number
}

const memory = {
  get: (key: string): string | null => { try { return localStorage.getItem(key) } catch { return null } },
  set: (key: string, value: string): boolean => { try { localStorage.setItem(key, value); return true } catch { return false } },
}

export const ui = reactive<State>({
  game: null, lang: (memory.get(LANG) as 'pt' | 'en' | null) ?? (navigator.language.toLowerCase().startsWith('pt') ? 'pt' : 'en'),
  view: 'map', fief: 1, target: null, planning: null, toast: '', battle: null, news: [], newsOpen: false, guide: -1, help: false, menu: false, ending: false, read: 0,
})

export const t = computed<Texts>(() => (ui.lang === 'pt' ? pt : en))
export const game = computed<Game>(() => ui.game!)
export const me = computed<Clan>(() => ui.game!.clans[ME]!)
export const myFiefs = computed<Fief[]>(() => fiefsOf(ui.game!, ME))
export const fief = computed<Fief>(() => {
  const f = ui.game!.fiefs[ui.fief]!
  return f.owner === ME ? f : myFiefs.value[0] ?? f
})
export const place = (id: number): string => PLACES[id]!.name
export const clanName = (id: number | null): string => (id === null ? t.value.ui.bandits : ui.game!.clans[id]!.name)
export const men = (f: Fief): number => count(sumPosts(f.posts))
export const myReports = computed<BattleReport[]>(() => ui.game!.reports.filter((r) => r.attacker === ME || r.defender === ME).reverse())

/** Sends an order to a server. Null in a game alone. */
let remote: ((o: Order) => Promise<Result>) | null = null
export function connect(seat: number, send: typeof remote): void { ME = seat; remote = send }

watch(() => ui.lang, (lang) => { memory.set(LANG, lang); if (typeof document !== 'undefined') document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en' }, { immediate: true })

let timer: ReturnType<typeof setTimeout> | undefined
export function say(text: string): void {
  ui.toast = text
  clearTimeout(timer)
  timer = setTimeout(() => { ui.toast = '' }, 3200)
}

const pack = (): string => JSON.stringify({ app: 'kuni', game: ui.game!, guide: ui.guide, read: ui.read } satisfies SaveFile)
/** The server keeps its own worlds, so only a game alone is saved here. */
export const save = (): boolean => remote !== null || memory.set(SAVE, pack())
function unpack(text: string | null): SaveFile | null {
  try {
    const file = JSON.parse(text ?? '') as SaveFile
    return file.app === 'kuni' && file.game.version === 1 && Array.isArray(file.game.fiefs) && file.game.fiefs.length === PLACES.length ? file : null
  } catch { return null }
}
export const hasSave = (): boolean => unpack(memory.get(SAVE)) !== null
function open(file: SaveFile): void {
  Object.assign(ui, { game: file.game, guide: file.guide, read: file.read, view: 'map', target: null, planning: null, battle: null, news: [], newsOpen: false, menu: false, ending: file.game.outcome !== null })
  ui.fief = fiefsOf(file.game, ME)[0]?.id ?? 1
}
export function load(): void { connect(0, null); const file = unpack(memory.get(SAVE)); if (file) open(file) }
export async function importFile(file: File): Promise<void> {
  const data = unpack(await file.text())
  if (!data) { say(t.value.ui.badFile); return }
  connect(0, null)
  open(data)
  save()
}
export function exportFile(): void {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([pack()], { type: 'application/json' }))
  a.download = `kuni-${me.value.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${game.value.moon}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export function begin(setup: Setup): void {
  connect(0, null)
  open({ app: 'kuni', game: newGame(setup), guide: setup.tutorial ? 0 : -1, read: 0 })
  save()
}

/** Gives an order for this seat. Says why when the engine refuses. */
export async function give(o: Order): Promise<boolean> {
  let r: Result
  // The connection tells about its own problems.
  try { r = remote ? await remote(o) : order(ui.game!, ME, o) } catch { return false }
  if (!r.ok) { say(t.value.errors[r.error]); return false }
  follow()
  save()
  return true
}

/** A fief on the screen can fall. Then the screen moves to another fief, or to the map. */
export function keepPlace(): void {
  if (ui.game!.fiefs[ui.fief]!.owner === ME) return
  if (myFiefs.value[0]) ui.fief = myFiefs.value[0].id
  else if (ui.view === 'fief' || ui.view === 'defence') ui.view = 'map'
}
/** Shows the world as the server sent it. The first time, the screen starts at the map. */
export function show(g: Game, first: boolean, read: number): void {
  const before = ui.game
  if (first || !before) { open({ app: 'kuni', game: g, guide: -1, read }); return }
  const known = new Set(before.reports.map((r) => r.id)), fresh = g.reports.filter((r) => !known.has(r.id))
  ui.game = g
  if (g.moon !== before.moon) ui.planning = null
  keepPlace()
  if (fresh.length) ui.battle = fresh.at(-1)!.id
  if (g.outcome && !before.outcome) ui.ending = true
}
export function passMoon(): void {
  const g = ui.game!
  if (g.outcome || remote) return
  const known = new Set(g.reports.map((r) => r.id)), before = g.log.at(-1)
  endMoon(g)
  const from = before ? g.log.lastIndexOf(before) + 1 : 0
  ui.news = g.log.slice(from).filter((e) => concerns(e, ME))
  ui.planning = null
  keepPlace()
  const fresh = g.reports.filter((r) => !known.has(r.id) && (r.attacker === ME || r.defender === ME))
  ui.newsOpen = ui.news.length > 0
  if (fresh.length) ui.battle = fresh.at(-1)!.id
  if (g.outcome) ui.ending = true
  follow()
  save()
}
export function openBattle(id: number): void { ui.battle = id; ui.read = Math.max(ui.read, id); follow() }
export function closeBattle(): void { if (ui.battle !== null) ui.read = Math.max(ui.read, ui.battle); ui.battle = null; follow(); save() }

/** Moves the counsellor forward when the player has done the step. */
export function follow(): void {
  const g = ui.game
  if (!g || ui.guide < 0) return
  const home = g.fiefs[1]!, done: (() => boolean)[] = [
    () => home.construction !== null || home.buildings.lumber > 1,
    () => home.training.length > 0 || men(home) > 95,
    () => g.scouts.some((s) => s.clan === ME) || Object.keys(g.clans[ME]!.intel).length > 0,
    () => g.moon > 1,
    () => home.owner === ME && count(home.posts.fields.units) >= 40,
    () => g.reports.some((r) => r.attacker === null),
    () => { const r = g.reports.find((x) => x.attacker === null); return !!r && ui.read >= r.id },
    () => fiefsOf(g, ME).length > 1,
  ]
  while (ui.guide < done.length && done[ui.guide]!()) ui.guide++
}
/** The nearest enemy march on its way to a fief of this seat. */
export const danger = computed(() => {
  const g = ui.game
  if (!g || g.outcome) return null
  const near = g.marches.filter((m) => m.clan !== ME && m.mission !== 'return' && m.mission !== 'move' && g.fiefs[m.to]!.owner === ME && canSeeMarch(g, ME, m)).sort((a, b) => a.left - b.left)[0]
  return near ? { fief: near.to, clan: near.clan < 0 ? null : near.clan, left: near.left } : null
})
/** What the counsellor says now. Danger comes before the lessons, except in the lesson about the bandits. */
export const tip = computed<{ title: string; text: string; danger?: number } | null>(() => {
  const d = danger.value
  if (d && (ui.guide < 4 || ui.guide > 5 || d.clan !== null)) return { ...t.value.ui.danger(clanName(d.clan), place(d.fief), d.left), danger: d.fief }
  return t.value.guide[ui.guide] ?? null
})
export const guideTarget = computed<View | 'moon' | null>(() => tip.value?.danger !== undefined ? 'defence' : (['fief', 'fief', 'map', 'moon', 'defence', 'moon', 'reports', 'map'] as const)[ui.guide] ?? null)

export function newsText(e: LogEntry): { text: string; bad?: boolean; good?: boolean; report?: number } {
  const l = t.value.ui.log
  switch (e.kind) {
    case 'built': return { text: l.built(t.value.buildings[e.building], e.level, place(e.fief)) }
    case 'trained': return { text: l.trained(e.count, t.value.units[e.unit].toLowerCase(), place(e.fief)) }
    case 'incoming': return { text: l.incoming(clanName(e.other), place(e.fief), e.left), bad: true }
    case 'scouted': return { text: l.scouted(place(e.fief), e.tier), bad: e.tier === 0 }
    case 'spyCaught': return { text: l.spyCaught(clanName(e.other), place(e.fief)) }
    case 'arrived': return { text: l.arrived(e.count, place(e.fief)) }
    case 'hunger': return { text: l.hunger(e.count), bad: true }
    case 'level': return { text: l.level(e.level), good: true }
    case 'officer': return { text: l.officer(e.name) }
    case 'wounded': return { text: l.wounded(e.name), bad: true }
    case 'truce': return { text: e.accepted ? l.truceYes(clanName(e.other)) : l.truceNo(clanName(e.other)), good: e.accepted }
    case 'oath': return { text: e.accepted ? l.oathYes(clanName(e.other)) : l.oathNo(clanName(e.other)), good: e.accepted }
    case 'oathOver': return { text: l.oathOver(clanName(e.other)), bad: true }
    case 'allyMarch': return { text: l.allyMarch(clanName(e.other), e.count, place(e.fief), e.left), good: true }
    case 'caravan': return { text: l.caravan(e.amount, t.value.ui[e.goods].toLowerCase()) }
    case 'offer': return { text: e.pact === 'truce' ? l.offerTruce(clanName(e.other)) : l.offerOath(clanName(e.other)), good: true }
    case 'gift': return { text: l.gift(clanName(e.other), e.count, place(e.fief)), good: true }
    case 'fallen': return { text: l.fallen(clanName(e.clan)) }
    case 'battle': {
      const f = place(e.fief)
      if (e.clan === ME) return { text: e.won ? l.attackWon(f) : l.attackLost(f), good: e.won, bad: !e.won, report: e.report }
      if (e.other === ME) return { text: !e.won ? l.held(f) : e.mission === 'raid' ? l.raided(f) : l.lostFief(f), good: !e.won, bad: e.won, report: e.report }
      return { text: l.took(clanName(e.clan), f) }
    }
  }
}

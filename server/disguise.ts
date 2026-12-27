import { createHmac } from 'node:crypto'
import type { Clan, Game, Group, LogEntry, Order } from '../src/engine'

/**
 * The engine counts marches, scouts and officers of all clans with one counter. Its numbers would tell a player how busy
 * the others are. So each seat gets its own secret numbers, and the server translates them back in the orders.
 */
export class Disguise {
  constructor(private secret: string, private seat: number) {}
  private code(id: number): number { return parseInt(createHmac('sha256', this.secret).update(`${this.seat}:${id}`).digest('hex').slice(0, 12), 16) }

  /** Changes the numbers in a view. The view must be a copy. */
  hide(view: Game, me: number): Game {
    const groups = (list: Record<string, Group>): void => { for (const g of Object.values(list)) g.officers = g.officers.map((id) => this.code(id)) }
    for (const o of view.clans[me]!.officers) o.id = this.code(o.id)
    for (const f of view.fiefs) groups(f.posts)
    for (const m of view.marches) { m.id = this.code(m.id); groups(m.wings) }
    for (const s of view.scouts) s.id = this.code(s.id)
    const numbers = reportNumbers(view)
    view.log = view.log.map((e) => withReport(e, numbers))
    for (const r of view.reports) r.id = numbers.get(r.id)!
    return view
  }
  /** Finds the real numbers. An unknown number becomes -1, and the engine refuses it. */
  reveal(o: Order, g: Game, clan: Clan): Order {
    const officers = new Map(clan.officers.map((x) => [this.code(x.id), x.id]))
    const groups = <T extends Record<string, Group>>(list: T): T =>
      Object.fromEntries(Object.entries(list).map(([k, v]) => [k, { ...v, officers: v.officers.map((id) => officers.get(id) ?? -1) }])) as T
    if (o.type === 'recall') return { ...o, march: g.marches.find((m) => m.clan === clan.id && this.code(m.id) === o.march)?.id ?? -1 }
    if (o.type === 'march') return { ...o, wings: groups(o.wings) }
    if (o.type === 'post') return { ...o, posts: groups(o.posts) }
    return o
  }
}
/** Battles of one clan, counted by moon. The numbers still grow with time. */
export function reportNumbers(view: Game): Map<number, number> {
  const seen = new Map<number, number>()
  return new Map(view.reports.map((r) => { const n = (seen.get(r.moon) ?? 0) + 1; seen.set(r.moon, n); return [r.id, r.moon * 1000 + n] }))
}
export const withReport = (e: LogEntry, numbers: Map<number, number>): LogEntry => (e.kind === 'battle' ? { ...e, report: numbers.get(e.report) ?? 0 } : e)

import { TALENTS, BUILDINGS, POSTS, UNITS, WINGS, type Group, type Groups, type Order, type Units } from './types'

const GOODS = ['rice', 'wood', 'iron'] as const
const ATTRIBUTES = ['war', 'command', 'rule', 'cunning'] as const
const PACTS = ['truce', 'oath'] as const
type Raw = Record<string, unknown>
class Bad extends Error {}

const int = (v: unknown, max: number): number => { if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > max) throw new Bad(); return v }
const oneOf = <T extends string>(v: unknown, list: readonly T[]): T => { if (typeof v !== 'string' || !list.includes(v as T)) throw new Bad(); return v as T }
const bool = (v: unknown): boolean => { if (typeof v !== 'boolean') throw new Bad(); return v }
const object = (v: unknown): Raw => { if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Bad(); return v as Raw }
const fief = (v: unknown): number => int(v, 13)
const clan = (v: unknown): number => int(v, 5)

function groups<P extends string>(v: unknown, names: readonly P[]): Groups<P> {
  const from = object(v)
  return Object.fromEntries(names.map((name) => {
    const g = object(from[name]), units = object(g.units)
    if (!Array.isArray(g.officers) || g.officers.length > 60) throw new Bad()
    const group: Group = { units: Object.fromEntries(UNITS.map((u) => [u, int(units[u], 1e6)])) as Units, officers: g.officers.map((id) => int(id, Number.MAX_SAFE_INTEGER)) }
    return [name, group]
  })) as Groups<P>
}

/** Builds a clean order from text that came over the network. Returns null for anything unusual. */
export function parseOrder(raw: unknown): Order | null {
  try {
    const o = object(raw)
    switch (o.type) {
      case 'build': return { type: 'build', fief: fief(o.fief), building: oneOf(o.building, BUILDINGS) }
      case 'train': return { type: 'train', fief: fief(o.fief), unit: oneOf(o.unit, UNITS), count: int(o.count, 1e6) }
      case 'post': return { type: 'post', fief: fief(o.fief), posts: groups(o.posts, POSTS) }
      case 'dismiss': return { type: 'dismiss', fief: fief(o.fief), unit: oneOf(o.unit, UNITS), count: int(o.count, 1e6) }
      case 'march': return { type: 'march', from: fief(o.from), to: fief(o.to), mission: oneOf(o.mission, ['conquer', 'raid', 'move']), wings: groups(o.wings, WINGS) }
      case 'recall': return { type: 'recall', march: int(o.march, Number.MAX_SAFE_INTEGER) }
      case 'scout': return { type: 'scout', from: fief(o.from), to: fief(o.to) }
      case 'truce': return { type: 'truce', clan: clan(o.clan) }
      case 'oath': return { type: 'oath', clan: clan(o.clan) }
      case 'answer': return { type: 'answer', clan: clan(o.clan), pact: oneOf(o.pact, PACTS), accept: bool(o.accept) }
      case 'call': return { type: 'call', to: fief(o.to) }
      case 'caravan': return { type: 'caravan', give: oneOf(o.give, GOODS), get: oneOf(o.get, GOODS) }
      case 'attribute': return { type: 'attribute', attribute: oneOf(o.attribute, ATTRIBUTES) }
      case 'talent': return { type: 'talent', talent: oneOf(o.talent, TALENTS) }
      case 'event': return { type: 'event', option: int(o.option, 1) as 0 | 1 }
      case 'hire': return { type: 'hire', fief: fief(o.fief) }
      case 'steward': return { type: 'steward', fief: fief(o.fief), on: bool(o.on) }
      default: return null
    }
  } catch (e) {
    if (e instanceof Bad) return null
    throw e
  }
}

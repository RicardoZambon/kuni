import type { Difficulty, Game, LogEntry, OrderError, Way } from '../src/engine'

/** What travels between the page and the server. Both sides use these types. */
export type NetError =
  | 'badLink' | 'badName' | 'nameTaken' | 'badRequest' | 'notStarted' | 'started' | 'paused' | 'nobody' | 'full' | 'noWorld' | 'tooMany' | 'notAllowed' | 'offline'

export interface WorldRules { moonMs: number; difficulty: Difficulty; /** Most moons to play after the server was off. */ catchUp: number; /** The steward comes after this many moons without a visit. */ awayMoons: number }

export interface PlayerState {
  world: {
    id: number; name: string; era: number; started: boolean; paused: boolean; moonMs: number; awayMoons: number
    /** Time to the next moon. The page counts from here, so a wrong clock on the player's side does no harm. */
    leftMs: number | null
    people: { clanName: string; lordName: string; you: boolean }[]
    eras: { era: number; winner: string; reason: string; moon: number }[]
  }
  seat: { clan: number | null; clanName: string | null; lordName: string | null; way: Way | null }
  game: Game | null
  news: { id: number; entry: LogEntry }[]
}
export type OrderReply = { ok: true; state: PlayerState } | { ok: false; error: OrderError; state: PlayerState }

export interface HostWorld {
  id: number; name: string; era: number; moon: number | null; over: boolean; paused: boolean; rules: WorldRules; leftMs: number | null
  seats: { id: number; clanName: string | null; lordName: string | null; playing: boolean; days: number | null }[]
}

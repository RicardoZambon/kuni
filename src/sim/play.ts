import { setRules, type Rules } from '../engine/ai'
import { armySize, endMoon, fiefsOf, newGame, type Character, type Difficulty, type Game, type Way } from '../engine'

export interface Job { group: string; seed: number; character: Character; rules?: Rules; difficulty?: Difficulty; way?: Way }
export interface Row {
  group: string; winner: number; winnerCharacter: Character; reason: string; moons: number; seatFiefs: number; seatAlive: boolean; alive: boolean[]
  conquests: number; battles: number; attackerWins: number; raids: number; raidWins: number; seatRank: number; largest: number; seatArmy: number
}

/** A whole game with computers in all seats. Seat 0 is the seat of the player. */
export function play(job: Job, watch?: (g: Game) => void): Row {
  const g = newGame({
    seed: job.seed, difficulty: job.difficulty ?? 'even', tutorial: false, clanName: 'Seat', lordName: 'Seat', way: job.way ?? 'stone', human: false, character: job.character,
  })
  setRules(0, job.rules ?? null)
  const seen = new Set<number>()
  let battles = 0, attackerWins = 0, raids = 0, raidWins = 0, conquests = 0
  while (!g.outcome) {
    endMoon(g)
    for (const r of g.reports) {
      if (seen.has(r.id)) continue
      seen.add(r.id)
      if (r.mission === 'raid') { raids++; if (r.won) raidWins++ } else { battles++; if (r.won) { attackerWins++; if (r.defender !== null) conquests++ } }
    }
    watch?.(g)
  }
  setRules(0, null)
  const sizes = g.clans.map((c) => fiefsOf(g, c.id).length)
  return {
    group: job.group, winner: g.outcome.winner, winnerCharacter: g.clans[g.outcome.winner]!.character, reason: g.outcome.reason, moons: g.moon - 1,
    seatFiefs: sizes[0]!, seatAlive: g.clans[0]!.alive, alive: g.clans.map((c) => c.alive), conquests, battles, attackerWins, raids, raidWins,
    seatRank: 1 + sizes.filter((s) => s > sizes[0]!).length, largest: Math.max(...sizes), seatArmy: armySize(g, 0),
  }
}

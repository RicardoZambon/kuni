import { newGame } from '../../engine'
import { drawTown } from './town'

/** The town behind the first page. */
export function cover(): string {
  const g = newGame({ seed: 8, difficulty: 'even', tutorial: false, clanName: '', lordName: '', way: 'blade' }), f = g.fiefs[1]!
  Object.assign(f.buildings, { keep: 4, paddies: 4, lumber: 3, mine: 3, village: 4, dojo: 3, stables: 2, shinobi: 2, walls: 3, gate: 3, towers: 2, traps: 0 })
  return drawTown(g, f)
}

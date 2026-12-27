/** Prints one game, moon by moon. Usage: npx tsx src/sim/watch.ts [seed] */
import { armySize, fiefsOf, clanIncome, upkeep } from '../engine'
import { play } from './play'

const seed = Number(process.argv[2] ?? 1)
const start = Date.now()
const row = play({ group: 'watch', seed, character: 'balanced' }, (g) => {
  if (g.moon % 4 !== 1) return
  console.log(String(g.moon).padStart(3), g.clans.map((c) =>
    `${c.name.slice(0, 4)} f${fiefsOf(g, c.id).length} a${armySize(g, c.id)} r${c.stores.rice}(${clanIncome(g, c.id).rice}-${upkeep(g, c.id)}) w${c.stores.wood} i${c.stores.iron} L${c.level}`).join(' | '))
})
console.log(row, `${Date.now() - start} ms`)

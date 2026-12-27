/** Shows how each clan grows, dies and stores goods. Usage: npx tsx src/sim/probe.ts [games] */
import { armySize, BUILDINGS, clanIncome, endMoon, fiefsOf, newGame, type Game } from '../engine'

const games = Number(process.argv[2] ?? 24), moons = [6, 12, 20, 30, 40]
const names = ['Seat', 'Iwagaki', 'Kogane', 'Kagerō', 'Hayakaze', 'Akaoni']
const sum = new Map<string, number[]>(), killers: Record<string, number> = {}, deaths: number[][] = names.map(() => [])
const add = (key: string, values: number[]): void => { const s = sum.get(key) ?? values.map(() => 0).concat(0); values.forEach((v, i) => { s[i]! += v }); s[values.length]!++; sum.set(key, s) }
for (let i = 0; i < games; i++) {
  const g: Game = newGame({ seed: 5000 + i * 31, difficulty: 'even', tutorial: false, clanName: 'Seat', lordName: 'S', way: 'stone', human: false, character: 'balanced' })
  const alive = g.clans.map(() => true)
  while (!g.outcome) {
    endMoon(g)
    for (const c of g.clans) {
      if (alive[c.id] && !c.alive) {
        alive[c.id] = false
        deaths[c.id]!.push(g.moon)
        const last = g.reports.filter((r) => r.defender === c.id && r.won && r.mission === 'conquer').at(-1)
        const key = `${names[c.id]} by ${names[last?.attacker ?? 0]}`
        killers[key] = (killers[key] ?? 0) + 1
      }
      if (c.alive && moons.includes(g.moon)) {
        const f = fiefsOf(g, c.id), i = clanIncome(g, c.id)
        add(`${c.id} ${String(g.moon).padStart(2, '0')}`, [f.length, armySize(g, c.id), c.stores.rice, c.stores.wood, c.stores.iron, i.wood, f.reduce((n, x) => n + x.buildings.lumber, 0) / f.length, f.reduce((n, x) => n + BUILDINGS.reduce((m, b) => m + x.buildings[b], 0), 0) / f.length])
      }
    }
  }
}
console.log('clan moon | fiefs army rice wood iron woodIncome lumberLevel works | alive')
for (const [k, s] of [...sum].sort(([a], [b]) => a.localeCompare(b))) { const n = s.at(-1)!; console.log(names[Number(k[0])]!.padEnd(9), k.slice(2), '|', s.slice(0, -1).map((v) => (v / n).toFixed(1).padStart(6)).join(' '), '|', n) }
console.log(Object.entries(killers).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}: ${n}`).join(', '))
console.log(deaths.map((d, i) => `${names[i]}: ${d.length} deaths, mean moon ${(d.reduce((a, b) => a + b, 0) / Math.max(1, d.length)).toFixed(0)}`).join('; '))

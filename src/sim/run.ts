/**
 * Plays many games in parallel. With --write it also records docs/simulation-data.md.
 * --lines picks single lines by name, for example --lines "plays balanced,only archer".
 * Usage: npm run sim [-- --games 10] [-- --only characters,units] [-- --write]
 */
import { writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { Worker } from 'node:worker_threads'
import { emptyPosts, emptyWings, newGame, noUnits, plans, resolveBattle, suggestPosts, UNIT, UNITS, type Character, type Groups, type Post, type Unit, type Units } from '../engine'
import type { BattleInput } from '../engine/battle'
import type { Job, Row } from './play'

const arg = (name: string): string | undefined => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? undefined : process.argv[i + 1] }
const games = Number(arg('games') ?? 10)
const only = arg('only')?.split(','), lines = arg('lines')?.split(',')
const seeds = Array.from({ length: games }, (_, i) => 1000 + i * 37)

const characters: Character[] = ['balanced', 'fierce', 'patient', 'raider', 'rich', 'sly']
const batches: Record<string, [string, Omit<Job, 'seed' | 'group'>][]> = {
  characters: characters.map((c) => [`plays ${c}`, { character: c }]),
  units: UNITS.map((u) => [`only ${u}`, { character: 'balanced', rules: { onlyUnits: [u] } }]),
  without: UNITS.map((u) => [`no ${u}`, { character: 'balanced', rules: { onlyUnits: UNITS.filter((x) => x !== u) } }]),
  buildings: (['paddies', 'lumber', 'mine', 'village', 'dojo', 'stables', 'shinobi', 'walls', 'gate', 'towers', 'traps'] as const)
    .map((b) => [`no ${b}`, { character: 'balanced', rules: { forbidBuildings: [b] } }]),
  ways: (['blade', 'stone', 'field', 'shadow', 'tide'] as const).map((w) => [`way of the ${w}`, { character: 'balanced', way: w }]),
  habits: [
    ['seeks an ally', { character: 'balanced', rules: { seeksOath: true } }],
    ['never attacks', { character: 'balanced', rules: { neverAttack: true } }],
    ['no posts, all in the keep', { character: 'balanced', rules: { neverDefend: true } }],
  ],
}
const jobs: Job[] = Object.entries(batches).filter(([k]) => !only || only.includes(k))
  .flatMap(([, list]) => list.filter(([group]) => !lines || lines.includes(group)).flatMap(([group, job]) => seeds.map((seed) => ({ ...job, group, seed }))))

const started = Date.now()
const workers = Math.max(1, Math.min(Number(arg('workers') ?? 11), Math.floor(availableParallelism() / 2)))
const rows: Row[] = []
await Promise.all(Array.from({ length: workers }, (_, w) => new Promise<void>((resolve, reject) => {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { workerData: jobs.filter((_, i) => i % workers === w), execArgv: ['--import', 'tsx'] })
  worker.on('message', (r: Row) => rows.push(r))
  worker.on('error', reject)
  worker.on('exit', () => resolve())
})))

const mean = (list: number[]): number => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length)
/** Two standard errors: a gap smaller than this can be luck. */
const luck = (p: number, n: number): string => `±${Math.round(200 * Math.sqrt((p * (1 - p)) / n))}`
const pct = (n: number): string => `${Math.round(n * 100)}%`
const out: string[] = []
out.push(`${rows.length} games, ${games} seeds per line, ${((Date.now() - started) / 1000).toFixed(0)} s with ${workers} workers.`, '')
out.push('| Seat 0 | Wins | Survives | Mean fiefs | Moons | Ends by conquest |', '|---|---|---|---|---|---|')
for (const group of [...new Set(jobs.map((j) => j.group))]) {
  const r = rows.filter((x) => x.group === group)
  out.push(`| ${group} | ${pct(mean(r.map((x) => Number(x.winner === 0))))} ${luck(mean(r.map((x) => Number(x.winner === 0))), r.length)} | ${pct(mean(r.map((x) => Number(x.seatAlive))))} | ${mean(r.map((x) => x.seatFiefs)).toFixed(1)} | ${mean(r.map((x) => x.moons)).toFixed(0)} | ${pct(mean(r.map((x) => Number(x.reason === 'conquest'))))} |`)
}
out.push('', '| Clan | Share of all wins | Survives |', '|---|---|---|')
for (const [i, name] of ['Seat 0', 'Iwagaki', 'Kogane', 'Kagerō', 'Hayakaze', 'Akaoni'].entries()) out.push(`| ${name} | ${pct(mean(rows.map((x) => Number(x.winner === i))))} ${luck(mean(rows.map((x) => Number(x.winner === i))), rows.length)} | ${pct(mean(rows.map((x) => Number(x.alive[i]))))} |`)
out.push('', `Battles per game: ${mean(rows.map((x) => x.battles)).toFixed(1)}, attacker wins ${pct(mean(rows.map((x) => x.attackerWins / Math.max(1, x.battles))))}. Raids: ${mean(rows.map((x) => x.raids)).toFixed(1)}, won ${pct(rows.reduce((n, x) => n + x.raidWins, 0) / Math.max(1, rows.reduce((n, x) => n + x.raids, 0)))}.`)

/** Attacker wins when both sides spend the same on one troop type. */
function duel(a: Unit, d: Unit, front: 'gate' | 'wall' | 'fields'): number {
  const price = (u: Unit): number => { const c = UNIT[u].cost; return (c.rice + c.wood + c.iron * 3) / 10 + UNIT[u].food * 25 }
  const men = (u: Unit, spend: number): Units => ({ ...noUnits(), [u]: Math.round(spend / price(u)) })
  const host = (units: Units) => ({ units, leader: 1, nerve: 0, trait: null })
  const wings = emptyWings()
  const input: BattleInput = {
    mission: front === 'fields' ? 'raid' : 'conquer', season: 'spring', terrain: 'plain', attackDrill: 40, defenceDrill: 40, attackHungry: false, defenceHungry: false,
    dread: false, lastStand: false, trapCraft: 1, works: { walls: 1, gate: 1, towers: 0, traps: 0, keep: 1 },
    attack: { gate: host(wings.gate.units), wall: host(wings.wall.units), fields: host(wings.fields.units), [front]: host(men(a, front === 'fields' ? 700 : 1100)) },
    defence: { gate: host(noUnits()), wall: host(noUnits()), fields: host(noUnits()), keep: host(noUnits()), [front]: host(men(d, 700)) },
  }
  const rng = { seed: 5 }
  let wins = 0
  for (let i = 0; i < 200; i++) if (resolveBattle(input, rng).won) wins++
  return wins / 200
}
for (const [front, title] of [['fields', 'Fields, same cost on both sides'], ['gate', 'Gate level 1, attacker spends 1.6 times more'], ['wall', 'Wall level 1, attacker spends 1.6 times more']] as const) {
  out.push('', `**${title}** (attacker in rows, chance to win)`, '', `| | ${UNITS.join(' | ')} |`, `|---|${UNITS.map(() => '---|').join('')}`)
  for (const a of UNITS) out.push(`| ${a} | ${UNITS.map((d) => pct(duel(a, d, front))).join(' | ')} |`)
}
/** Chance to hold a fief when the attacker knows the posts and picks the best of four plans. */
function hold(posts: Groups<Post>, size: number): number {
  const host = (units: Units) => ({ units, leader: 1.05, nerve: 0.02, trait: null })
  const army: Units = { spear: Math.round(size * 0.4), archer: Math.round(size * 0.2), cavalry: Math.round(size * 0.12), samurai: Math.round(size * 0.2), sapper: Math.round(size * 0.08) }
  const rng = { seed: 9 }
  const chances = plans(army, [], newGame({ seed: 1, difficulty: 'even', tutorial: false, clanName: '', lordName: '', way: 'stone' }).clans[0]!).map((w) => {
    let held = 0
    for (let i = 0; i < 100; i++) {
      const r = resolveBattle({
        mission: 'conquer', season: 'spring', terrain: 'plain', attackDrill: 40, defenceDrill: 40, attackHungry: false, defenceHungry: false, dread: false, lastStand: false, trapCraft: 1,
        works: { walls: 2, gate: 2, towers: 1, traps: 1, keep: 2 }, attack: { gate: host(w.gate.units), wall: host(w.wall.units), fields: host(w.fields.units) },
        defence: { gate: host(posts.gate.units), wall: host(posts.wall.units), fields: host(posts.fields.units), keep: host(posts.keep.units) },
      }, rng)
      if (!r.won) held++
    }
    return held / 100
  })
  return Math.min(...chances)
}
const garrison: Units = { spear: 80, archer: 60, cavalry: 20, samurai: 30, sapper: 0 }
const all = (p: Post): Groups<Post> => ({ ...emptyPosts(), [p]: { units: garrison, officers: [] } })
const sizes = [180, 220, 260, 300, 340, 380]
out.push('', '**Where 190 defenders stand** (works at level 2, chance to hold by attacker size)', '', `| | ${sizes.join(' | ')} |`, `|---|${sizes.map(() => '---|').join('')}`)
for (const [name, posts] of [['Arranged by troop type', suggestPosts(garrison, [])], ['All at the gate', all('gate')], ['All on the wall', all('wall')], ['All in the fields', all('fields')], ['All in the keep', all('keep')]] as const) {
  out.push(`| ${name} | ${sizes.map((s) => pct(hold(posts, s))).join(' | ')} |`)
}
console.log(out.join('\n'))
if (process.argv.includes('--write')) writeFileSync(new URL('../../docs/simulation-data.md', import.meta.url), `# Simulator output\n\nMade by \`npm run sim -- --write\`.\n\n${out.join('\n')}\n`)

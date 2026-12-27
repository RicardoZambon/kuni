/** Searches for good ways to place a garrison, against an attacker who knows the posts. */
import { count, emptyPosts, newGame, plans, resolveBattle, suggestPosts, UNITS, type Groups, type Post, type Units } from '../engine'
const garrison: Units = { spear: 80, archer: 60, cavalry: 20, samurai: 30, sapper: 0 }
const clan = newGame({ seed: 1, difficulty: 'even', tutorial: false, clanName: '', lordName: '', way: 'stone' }).clans[0]!
const host = (units: Units) => ({ units, leader: 1.05, nerve: 0.02, trait: null })
export function each(posts: Groups<Post>, size: number, tries = 40): number[] {
  const army: Units = { spear: Math.round(size * 0.4), archer: Math.round(size * 0.2), cavalry: Math.round(size * 0.12), samurai: Math.round(size * 0.2), sapper: Math.round(size * 0.08) }
  const rng = { seed: 9 }
  return plans(army, [], clan).map((w) => {
    let held = 0
    for (let i = 0; i < tries; i++) if (!resolveBattle({
      mission: 'conquer', season: 'spring', terrain: 'plain', attackDrill: 40, defenceDrill: 40, attackHungry: false, defenceHungry: false, dread: false, lastStand: false, trapCraft: 1,
      works: { walls: 2, gate: 2, towers: 1, traps: 1, keep: 2 }, attack: { gate: host(w.gate.units), wall: host(w.wall.units), fields: host(w.fields.units) },
      defence: { gate: host(posts.gate.units), wall: host(posts.wall.units), fields: host(posts.fields.units), keep: host(posts.keep.units) },
    }, rng).won) held++
    return held / tries
  })
}
if (process.argv[1]?.endsWith('posts.ts')) {
  const a = suggestPosts(garrison, [])
  for (const s of [180, 220, 260, 300]) console.log('arranged', s, each(a, s))
  if (!process.argv.includes("--search")) process.exit()
  const found: { v: number; p: Groups<Post> }[] = []
  const rng = { seed: 3 }
  const rnd = () => { rng.seed = (rng.seed * 16807) % 2147483647; return rng.seed / 2147483647 }
  for (let i = 0; i < 1500; i++) {
    const p = emptyPosts()
    for (const t of UNITS) {
      const w = [rnd() ** 2, rnd() ** 2, rnd() ** 2, rnd() ** 2], sum = w[0]! + w[1]! + w[2]! + w[3]!
      const n = (['gate', 'wall', 'fields'] as Post[]).map((q, k) => (p[q].units[t] = Math.floor((garrison[t] * w[k]!) / sum)))
      p.keep.units[t] = garrison[t] - n[0]! - n[1]! - n[2]!
    }
    found.push({ v: [200, 230, 260, 290].reduce((x, s) => x + Math.min(...each(p, s, 5)), 0), p })
  }
  found.sort((x, y) => y.v - x.v)
  for (const f of found.slice(0, 6)) console.log(f.v.toFixed(2), Object.entries(f.p).map(([k, g]) => `${k}: ${UNITS.map((t) => g.units[t]).join('/')} (${count(g.units)})`).join('  '))
}

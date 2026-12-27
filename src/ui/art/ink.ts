/** Small tools to draw like a woodblock: flat inks, dark keylines, uneven edges. */
import type { Season } from '../../engine'

export const INK = { sumi: '#0f2138', ai: '#1d4373', asagi: '#5b93a7', mizu: '#b7d1d6', kami: '#e6ebea', beni: '#c02d4c' }

export interface Print {
  skyTop: string; sky: string; sea: string; seaDeep: string; land: string; hill: string; far: string; leaf: string; leafDark: string; rice: string; mist: string; roof: string
}
/** The same block, printed in four sets of inks. */
export const PRINT: Record<Season, Print> = {
  spring: { skyTop: '#2b5c92', sky: '#e9d3da', sea: '#8fb9c6', seaDeep: '#24527f', land: '#d5dfcf', hill: '#8fb09a', far: '#8aa9bd', leaf: '#dd9fb2', leafDark: '#5f8a74', rice: '#a9c7a0', mist: '#f3eef0', roof: '#2a4d74' },
  summer: { skyTop: '#174a86', sky: '#bfdde0', sea: '#6fb0bb', seaDeep: '#12487a', land: '#bcd3b4', hill: '#5f9a78', far: '#6f9ab4', leaf: '#4f8a68', leafDark: '#2f6650', rice: '#7db57a', mist: '#eaf2f0', roof: '#1f4470' },
  autumn: { skyTop: '#2a4a78', sky: '#eed9b0', sea: '#86aab5', seaDeep: '#1f466f', land: '#ddd3ae', hill: '#b3a468', far: '#8c9cb0', leaf: '#c4573d', leafDark: '#7d6b3f', rice: '#dfb544', mist: '#f3ecdc', roof: '#2a4668' },
  winter: { skyTop: '#33506f', sky: '#d5dee3', sea: '#7f9db0', seaDeep: '#1d3c5e', land: '#eef2f3', hill: '#c4d2d9', far: '#a3b5c3', leaf: '#dfe8ec', leafDark: '#4b6a78', rice: '#dfe6e6', mist: '#ffffff', roof: '#c9d6de' },
}
export const CLAN_INK = ['#1f4f8c', '#59626c', '#a97a14', '#6d4a8a', '#2f7a5a', '#b32a46']
export const FREE_INK = '#7f9197'
export const inkOf = (clan: number | null): string => (clan === null ? FREE_INK : clan < 0 ? INK.sumi : CLAN_INK[clan % CLAN_INK.length]!)

export function jitter(seed: number): () => number {
  let s = (seed * 9301 + 49297) % 233280
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280 }
}
type Point = readonly [number, number]
const n = (v: number): string => v.toFixed(1)
/** A smooth closed line through all points. */
export function blob(points: readonly Point[]): string {
  const at = (i: number): Point => points[(i + points.length) % points.length]!
  let d = `M${n(at(0)[0])} ${n(at(0)[1])}`
  for (let i = 0; i < points.length; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    d += `C${n(p1[0] + (p2[0] - p0[0]) / 6)} ${n(p1[1] + (p2[1] - p0[1]) / 6)} ${n(p2[0] - (p3[0] - p1[0]) / 6)} ${n(p2[1] - (p3[1] - p1[1]) / 6)} ${n(p2[0])} ${n(p2[1])}`
  }
  return `${d}Z`
}

export const shape = (d: string, fill: string, stroke = INK.sumi, width = 1.4, extra = ''): string =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" ${extra}/>`

/** Bands of mist with round ends, as painted screens use to hide what the painter does not tell. */
export function mist(x: number, y: number, w: number, fill: string, seed = 1, opacity = 0.95): string {
  const r = jitter(seed), bars: string[] = []
  const rows = [[0.12, 0.62], [0, 0.86], [0.2, 0.8], [0.06, 0.55]] as const
  rows.forEach(([from, width], i) => {
    const h = w * 0.105
    bars.push(`<rect x="${n(x - w / 2 + (from + r() * 0.08) * w)}" y="${n(y + i * h * 0.86 - h * 2)}" width="${n(width * w)}" height="${n(h)}" rx="${n(h / 2)}"/>`)
  })
  return `<g fill="${fill}" opacity="${opacity}">${bars.join('')}</g>`
}

export function pine(x: number, y: number, s: number, p: Print, season: Season): string {
  const c = p.leafDark
  const tier = (dy: number, w: number): string => `M${n(x - w * s)} ${n(y - dy * s)}Q${n(x)} ${n(y - (dy + 16) * s)} ${n(x + w * s)} ${n(y - dy * s)}Q${n(x)} ${n(y - (dy + 4) * s)} ${n(x - w * s)} ${n(y - dy * s)}Z`
  return `<path d="M${n(x)} ${n(y)}V${n(y - 34 * s)}" stroke="${INK.sumi}" stroke-width="${n(2.2 * s)}"/>` +
    [[10, 15], [20, 12], [30, 8]].map(([dy, w]) => shape(tier(dy!, w!), c, INK.sumi, 0.9 * s)).join('') +
    (season === 'winter' ? [[14, 12], [24, 9], [34, 5]].map(([dy, w]) => `<path d="${tier(dy!, w!)}" fill="#fff"/>`).join('') : '')
}
/** Cherry in spring, green in summer, maple in autumn, bare and white in winter. */
export function tree(x: number, y: number, s: number, p: Print, seed: number): string {
  const r = jitter(seed)
  const puffs = Array.from({ length: 5 }, (_, i) => `<ellipse cx="${n(x + (r() - 0.5) * 24 * s)}" cy="${n(y - (22 + (i % 3) * 7) * s)}" rx="${n((9 + r() * 4) * s)}" ry="${n((6 + r() * 3) * s)}"/>`).join('')
  return `<path d="M${n(x)} ${n(y)}q${n(2 * s)} ${n(-10 * s)} ${n(-1 * s)} ${n(-22 * s)}m${n(1 * s)} ${n(9 * s)}l${n(7 * s)} ${n(-8 * s)}" fill="none" stroke="${INK.sumi}" stroke-width="${n(2 * s)}"/><g fill="${p.leaf}" stroke="${INK.sumi}" stroke-width="${n(0.7 * s)}" stroke-opacity=".45">${puffs}</g>`
}
/** A roof with lifted corners. */
export function roof(x: number, y: number, w: number, h: number, fill: string, snow = false): string {
  const l = x - w / 2, r = x + w / 2, o = w * 0.09 + 3
  const d = `M${n(l - o)} ${n(y - h * 0.08)}Q${n(l + w * 0.12)} ${n(y - h * 0.2)} ${n(l + w * 0.24)} ${n(y - h)}H${n(r - w * 0.24)}Q${n(r - w * 0.12)} ${n(y - h * 0.2)} ${n(r + o)} ${n(y - h * 0.08)}L${n(r + o * 0.5)} ${n(y + h * 0.1)}H${n(l - o * 0.5)}Z`
  const ribs = Array.from({ length: 5 }, (_, i) => { const t = 0.3 + i * 0.1; return `M${n(l + w * t)} ${n(y - h * 0.95)}L${n(l + w * (t - (0.5 - t) * 0.5))} ${n(y)}` }).join('')
  return shape(d, fill, INK.sumi, 1.3) + `<path d="${ribs}" stroke="${snow ? '#8aa0b0' : INK.mizu}" stroke-width=".8" opacity=".6" fill="none"/>`
}
export function house(x: number, y: number, w: number, p: Print, snow: boolean, wall = '#dcd9cc', thatch = '#9c8a5e'): string {
  const h = w * 0.36
  return shape(`M${n(x - w * 0.42)} ${n(y)}V${n(y - h)}H${n(x + w * 0.42)}V${n(y)}Z`, wall, INK.sumi, 1) +
    `<path d="M${n(x - w * 0.1)} ${n(y)}V${n(y - h * 0.8)}H${n(x + w * 0.14)}V${n(y)}Z" fill="${INK.sumi}" opacity=".75"/>` +
    roof(x, y - h, w * 0.9, w * 0.34, snow ? p.roof : thatch, snow)
}

/** Clan crests, drawn in a circle of radius 20 around the origin. */
const CRESTS = [
  '<path d="M-15 -4Q-6 -13 0 -3Q6 -13 15 -4Q8 -6 3 3L7 14L0 6L-7 14L-3 3Q-8 -6 -15 -4Z"/>',
  '<path d="M0 -14L12 -7V7L0 14L-12 7V-7Z M0 -7.500L-6.500 -3.700V3.700L0 7.500L6.500 3.700V-3.700Z" fill-rule="evenodd"/>',
  '<path d="M0 -14A14 14 0 1 0 .01 -14Z M-5 -5H5V5H-5Z" fill-rule="evenodd"/>',
  '<path d="M-14 7Q-7 -1 0 7T14 7V11Q7 3 0 11T-14 11Z M-14 -1Q-7 -9 0 -1T14 -1V3Q7 -5 0 3T-14 3Z M-9 -10Q-4 -15 0 -10T9 -10V-6Q4 -11 0 -6T-9 -6Z"/>',
  '<g><path id="b" d="M0 0Q-3 -13 8 -14Q3 -9 0 0Z"/><path d="M0 0Q-3 -13 8 -14Q3 -9 0 0Z" transform="rotate(120)"/><path d="M0 0Q-3 -13 8 -14Q3 -9 0 0Z" transform="rotate(240)"/></g>',
  '<path d="M-13 -13Q-12 -2 -5 -3Q0 -5 5 -3Q12 -2 13 -13Q18 2 8 6Q5 14 0 14Q-5 14 -8 6Q-18 2 -13 -13Z"/>',
].map((c) => c.replace(' id="b"', ''))
export function crest(clan: number | null, x = 0, y = 0, s = 1, fill = '#fff'): string {
  if (clan === null) return `<g transform="translate(${n(x)} ${n(y)}) scale(${s})" fill="${fill}"><path d="M-11 -2.500H11V2.500H-11Z"/></g>`
  if (clan < 0) return `<g transform="translate(${n(x)} ${n(y)}) scale(${s})" stroke="${fill}" stroke-width="4"><path d="M-8 -8L8 8M8 -8L-8 8"/></g>`
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${s})" fill="${fill}">${CRESTS[clan % CRESTS.length]}</g>`
}
/** A tall war banner with its crest. (x, y) is the foot of the pole. */
export function banner(x: number, y: number, s: number, clan: number | null): string {
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${s})"><path d="M0 0V-50H17" stroke="${INK.sumi}" stroke-width="2.200" fill="none"/>` +
    `<path d="M1.500 -49H17V-17Q9 -14 1.500 -18Z" fill="${inkOf(clan)}" stroke="${INK.sumi}" stroke-width="1"/>${crest(clan, 9.200, -37, 0.36)}</g>`
}
export const bokashi = (id: string, from: string, to: string, stops: [number, number] = [0, 1]): string =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="${stops[0]}" stop-color="${from}"/><stop offset="${stops[1]}" stop-color="${to}"/></linearGradient>`
/** Wood grain and paper, over the whole print. */
export const grain = (id: string): string =>
  `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012 .22" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .06  0 0 0 0 .13  0 0 0 0 .22  0 0 0 .55 -.2"/></filter>`

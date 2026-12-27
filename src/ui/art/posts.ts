import { count, UNITS, type Buildings, type Post, type Season, type Unit, type Units } from '../../engine'
import { banner, bokashi, grain, INK, inkOf, PRINT, roof, shape } from './ink'

/** One small figure stands for ten men. */
export function figure(unit: Unit, color: string): string {
  const body = `<path d="M-5 0L-4 -14Q0 -17 4 -14L5 0Z" fill="${color}" stroke="${INK.sumi}" stroke-width="1"/>`
  const hat = `<path d="M-7 -15Q0 -23 7 -15Z" fill="#d5c18a" stroke="${INK.sumi}"/>`
  switch (unit) {
    case 'spear': return `<path d="M7 2V-34" stroke="${INK.sumi}" stroke-width="1.600"/><path d="M7 -40L4.800 -33H9.200Z" fill="#fff" stroke="${INK.sumi}" stroke-width=".8"/>${body}${hat}`
    case 'archer': return `<path d="M6 -28Q15 -13 6 3" fill="none" stroke="${INK.sumi}" stroke-width="1.900"/><path d="M6 -28V3" stroke="${INK.sumi}" stroke-width=".7"/>${body}${hat}`
    case 'cavalry': return `<path d="M-13 1L-11 -12Q-4 -16 6 -13L12 -24L18 -20L13 -8L11 1M-8 -9L-7 1M6 -9V1" fill="#6c4b35" stroke="${INK.sumi}" stroke-width="1.500" stroke-linejoin="round"/><g transform="translate(0 -13) scale(.8)">${body}<path d="M-6 -15Q0 -25 6 -15Z" fill="${INK.sumi}"/></g>`
    case 'samurai': return `<path d="M6 -8L16 -26" stroke="#fff" stroke-width="3"/><path d="M6 -8L16 -26" stroke="${INK.sumi}" stroke-width="1.200"/><path d="M-7 0L-6 -14H6L7 0Z" fill="${color}" stroke="${INK.sumi}" stroke-width="1.300"/><path d="M-6 -9H6M-6 -4H6" stroke="#fff" stroke-opacity=".6"/><path d="M-7 -14Q0 -26 7 -14Z" fill="${INK.sumi}"/><path d="M-5 -20Q-8 -27 -4 -29M5 -20Q8 -27 4 -29" fill="none" stroke="#d7ab3a" stroke-width="2"/>`
    case 'sapper': return `<path d="M5 -10L13 -24M9 -27L18 -21" stroke="${INK.sumi}" stroke-width="2.400"/>${body}<path d="M-5 -16Q0 -22 5 -16Z" fill="#fff" stroke="${INK.sumi}"/>`
  }
}

function crowd(units: Units, x: number, y: number, width: number, color: string, max: number): string {
  const list = UNITS.flatMap((u) => Array.from({ length: Math.ceil(units[u] / 10) }, () => u))
  const shown = list.slice(0, max), perRow = Math.max(1, Math.floor(width / 33))
  return shown.map((u, i) => {
    const row = Math.floor(i / perRow), inRow = Math.min(perRow, shown.length - row * perRow)
    return `<g transform="translate(${x + ((i % perRow) - (inRow - 1) / 2) * 33} ${y + row * 30}) scale(1.45)">${figure(u, color)}</g>`
  }).join('')
}

export interface Stand { units: Units; officers: number }
/** The four posts of a fief. Used for the defence screen. */
export function drawPosts(posts: Record<Post, Stand>, works: Buildings, season: Season, owner: number | null, selected: Post | null, names: Record<Post, string>): string {
  const p = PRINT[season], snow = season === 'winter', color = inkOf(owner), blue = snow ? p.roof : INK.ai
  const mark = (post: Post, x: number, y: number): string => {
    const s = posts[post], text = `${names[post]}  ${count(s.units)}`, w = text.length * 13 + 26
    return `<g transform="translate(${x} ${y})"><rect x="${-w / 2}" y="-18" width="${w}" height="36" rx="2" fill="${selected === post ? INK.beni : INK.kami}" stroke="${INK.sumi}" stroke-width="1.300"/>` +
      `<text text-anchor="middle" y="8.500" font-size="25" fill="${selected === post ? '#fff' : INK.sumi}">${text}</text></g>` +
      Array.from({ length: s.officers }, (_, i) => banner(x + w / 2 + 10 + i * 22, y + 15, 0.75, owner)).join('')
  }
  const zone = (post: Post, art: string): string => `<g data-post="${post}" class="spot">${art}</g>`
  const wh = 40 + works.walls * 9, gh = 78 + works.gate * 8, base = 392
  let keep = `<rect x="240" y="40" width="520" height="220" fill="transparent"/>` + shape('M296 292L336 176H664L704 292Z', '#8d9aa3')
  for (let i = 0; i < 22; i++) keep += `<path d="M${340 + ((i * 71) % 300)} ${186 + (i % 4) * 19}h${18 + (i % 3) * 6}v13h-${18 + (i % 3) * 6}Z" fill="none" stroke="${INK.sumi}" stroke-opacity=".28"/>`
  let top = 176
  const floors = Math.min(3, Math.max(1, works.keep))
  for (let i = 0; i < floors; i++) {
    const w = 210 - i * 50
    keep += shape(`M${500 - w / 2} ${top}v-24h${w}v24Z`, '#f3f3ee')
    for (let k = 0; k < 5 - i; k++) keep += `<rect x="${500 - w / 2 + 16 + (k * (w - 40)) / (4 - i)}" y="${top - 18}" width="8" height="12" fill="${INK.sumi}"/>`
    top -= 24
    keep += roof(500, top, w, 22, blue, snow)
    top -= 16
  }
  const stretch = (x1: number, x2: number): string => {
    if (!works.walls) { let out = ''; for (let x = x1; x < x2 - 6; x += 13) out += `<path d="M${x} ${base}V${base - 40}l5 -7l5 7V${base}Z" fill="#a88f62" stroke="${INK.sumi}"/>`; return out }
    let out = shape(`M${x1 - 6} ${base}L${x1} ${base - wh + 14}H${x2}V${base}Z`, '#8d9aa3') + shape(`M${x1} ${base - wh + 14}v-20H${x2}v20Z`, '#f3f3ee')
    for (let x = x1 + 16; x < x2 - 8; x += 30) out += `<rect x="${x}" y="${base - wh}" width="6" height="8" fill="${INK.sumi}"/>`
    return out
  }
  const wall = `<rect x="0" y="280" width="585" height="150" fill="transparent"/>` + stretch(-300, 590) + stretch(890, 1300)
  let towers = ''
  for (let i = 0; i < works.towers; i++) { const x = [30, 965, 565, 300, 170][i]!; towers += shape(`M${x - 17} ${base}V${base - 62 - wh}h34V${base}Z`, '#cbb88b') + `<path d="M${x - 15} ${base - 8}L${x + 15} ${base - 48}M${x + 15} ${base - 8}L${x - 15} ${base - 48}" stroke="${INK.sumi}"/>` + roof(x, base - 62 - wh, 50, 22, blue, snow) }
  let gate = `<rect x="600" y="260" width="280" height="170" fill="transparent"/>` + shape(`M598 ${base}V${base - gh}H882V${base}Z`, '#ece9dd') + shape(`M642 ${base}V${base + 18 - gh}H838V${base}Z`, works.gate ? '#8b6a45' : p.land) + `<path d="M740 ${base}V${base + 18 - gh}" stroke="${INK.sumi}" stroke-width="2"/>`
  for (let i = 0; i < works.gate; i++) gate += `<path d="M646 ${base - 9 - i * 11}H834" stroke="${INK.sumi}" stroke-width="2.500" opacity=".6"/>`
  gate += roof(740, base - gh, 300, 30, blue, snow)
  let fields = `<rect x="0" y="425" width="1000" height="220" fill="transparent"/>`
  for (let i = 0; i < 12; i++) fields += shape(`M${30 + (i % 6) * 165 - Math.floor(i / 6) * 30} ${448 + Math.floor(i / 6) * 84}h140l-20 58h-140Z`, p.rice, INK.sumi, 1, 'stroke-opacity=".5" opacity=".8"')
  for (let i = 0; i < works.traps * 3; i++) { const x = 60 + i * 64; fields += `<path d="M${x - 9} 606L${x + 7} 584M${x + 9} 606L${x - 7} 584" stroke="#7a5a33" stroke-width="4" stroke-linecap="round"/>` }
  return `<svg viewBox="0 0 1000 620" preserveAspectRatio="xMidYMid meet" class="print" xmlns="http://www.w3.org/2000/svg"><defs>${bokashi('skyP', p.skyTop, p.sky, [0, 0.35])}${bokashi('groundP', p.land, p.hill, [0, 1])}${grain('grainP')}</defs><rect x="-300" y="-2000" width="1600" height="1810" fill="${p.skyTop}"/><rect x="-300" y="890" width="1600" height="1500" fill="${p.hill}"/>
    <rect x="-300" y="-200" width="1600" height="500" fill="url(#skyP)"/><rect x="-300" y="250" width="1600" height="700" fill="url(#groundP)"/>${shape('M-300 250Q-80 120 90 196Q220 120 330 214Q520 150 700 212Q820 110 960 190Q1120 130 1300 240V270H-300Z', p.far, p.far)}<path d="M-300 250H1300V270H-300Z" fill="${p.land}"/><path d="M-300 250H1300" stroke="${INK.sumi}"/>
    ${zone('keep', keep + crowd(posts.keep.units, 500, 238, 330, color, 20) + mark('keep', 500, 36))}
    ${zone('wall', wall + crowd(posts.wall.units, 290, base - wh - 4, 530, color, 16) + mark('wall', 290, base + 20))}${towers}
    ${zone('gate', gate + crowd(posts.gate.units, 740, base - 34, 270, color, 16) + mark('gate', 740, base + 20))}
    ${zone('fields', fields + crowd(posts.fields.units, 500, 494, 860, color, 52) + mark('fields', 500, 588))}
    <rect x="-300" y="-200" width="1600" height="1100" filter="url(#grainP)" opacity=".16" pointer-events="none"/></svg>`
}

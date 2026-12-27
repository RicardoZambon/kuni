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
  const shown = list.slice(0, max), perRow = Math.max(1, Math.floor(width / 23))
  return shown.map((u, i) => {
    const row = Math.floor(i / perRow), inRow = Math.min(perRow, shown.length - row * perRow)
    return `<g transform="translate(${x + ((i % perRow) - (inRow - 1) / 2) * 23} ${y + row * 25}) scale(.95)">${figure(u, color)}</g>`
  }).join('')
}

export interface Stand { units: Units; officers: number }
/** The four posts of a fief. Used for the defence screen. */
export function drawPosts(posts: Record<Post, Stand>, works: Buildings, season: Season, owner: number | null, selected: Post | null, names: Record<Post, string>): string {
  const p = PRINT[season], snow = season === 'winter', color = inkOf(owner), blue = snow ? p.roof : INK.ai
  const mark = (post: Post, x: number, y: number): string => {
    const s = posts[post], text = `${names[post]}  ${count(s.units)}`, w = text.length * 10 + 26
    return `<g transform="translate(${x} ${y})"><rect x="${-w / 2}" y="-15" width="${w}" height="30" rx="2" fill="${selected === post ? INK.beni : INK.kami}" stroke="${INK.sumi}" stroke-width="1.300"/>` +
      `<text text-anchor="middle" y="6.500" font-size="19" fill="${selected === post ? '#fff' : INK.sumi}">${text}</text></g>` +
      Array.from({ length: s.officers }, (_, i) => banner(x + w / 2 + 10 + i * 22, y + 15, 0.75, owner)).join('')
  }
  const zone = (post: Post, art: string): string => `<g data-post="${post}" class="spot">${art}</g>`
  const wh = 40 + works.walls * 9, gh = 62 + works.gate * 8
  let keep = `<rect x="240" y="40" width="520" height="180" fill="transparent"/>` + shape('M330 214L356 150H644L670 214Z', '#8d9aa3')
  let top = 150
  for (let i = 0; i < Math.min(3, works.keep); i++) { const w = 200 - i * 48; keep += shape(`M${500 - w / 2} ${top}v-24h${w}v24Z`, '#f3f3ee'); top -= 24; keep += roof(500, top, w, 20, blue, snow); top -= 15 }
  let wall = `<rect x="40" y="235" width="410" height="150" fill="transparent"/>` + (works.walls ? shape(`M30 385L44 ${385 - wh}H452V385Z`, '#8d9aa3') : '')
  if (works.walls) wall += shape(`M44 ${385 - wh}v-14H452v14Z`, '#f3f3ee')
  else for (let x = 44; x < 450; x += 13) wall += `<path d="M${x} 385V352l5 -6l5 6V385Z" fill="#a88f62" stroke="${INK.sumi}"/>`
  let towers = ''
  for (let i = 0; i < works.towers; i++) { const x = [70, 940, 430, 760, 250][i]!; towers += shape(`M${x - 16} 385V${322 - wh}h32V385Z`, '#cbb88b') + roof(x, 322 - wh, 46, 20, blue, snow) }
  let gate = `<rect x="560" y="225" width="400" height="160" fill="transparent"/>` + shape(`M560 385V${385 - gh}H960V385Z`, '#e7e4d8') + shape(`M690 385V${401 - gh}H830V385Z`, works.gate ? '#8b6a45' : p.land) + `<path d="M760 385V${401 - gh}" stroke="${INK.sumi}" stroke-width="2"/>`
  for (let i = 0; i < works.gate; i++) gate += `<path d="M694 ${376 - i * 11}H826" stroke="${INK.sumi}" stroke-width="2.500" opacity=".7"/>`
  gate += roof(760, 385 - gh, 420, 26, blue, snow)
  let fields = `<rect x="0" y="425" width="1000" height="220" fill="transparent"/>`
  for (let i = 0; i < 12; i++) fields += shape(`M${30 + (i % 6) * 165 - Math.floor(i / 6) * 30} ${448 + Math.floor(i / 6) * 84}h140l-20 58h-140Z`, p.rice, INK.sumi, 1, 'stroke-opacity=".5" opacity=".8"')
  for (let i = 0; i < works.traps * 3; i++) { const x = 60 + i * 64; fields += `<path d="M${x - 9} 606L${x + 7} 584M${x + 9} 606L${x - 7} 584" stroke="#7a5a33" stroke-width="4" stroke-linecap="round"/>` }
  return `<svg viewBox="0 0 1000 620" preserveAspectRatio="xMidYMid slice" class="print" xmlns="http://www.w3.org/2000/svg"><defs>${bokashi('skyP', p.skyTop, p.sky, [0, 0.35])}${bokashi('groundP', p.land, p.hill, [0, 1])}${grain('grainP')}</defs>
    <rect x="-300" y="-200" width="1600" height="500" fill="url(#skyP)"/><rect x="-300" y="190" width="1600" height="700" fill="url(#groundP)"/><path d="M-300 190H1300" stroke="${INK.sumi}"/>
    ${zone('keep', keep + crowd(posts.keep.units, 500, 192, 420, color, 36) + mark('keep', 500, 26))}
    ${zone('wall', wall + crowd(posts.wall.units, 246, 312, 380, color, 32) + mark('wall', 246, 408))}${towers}
    ${zone('gate', gate + crowd(posts.gate.units, 760, 352, 390, color, 32) + mark('gate', 760, 408))}
    ${zone('fields', fields + crowd(posts.fields.units, 500, 486, 700, color, 60) + mark('fields', 500, 588))}
    <rect x="-300" y="-200" width="1600" height="1100" filter="url(#grainP)" opacity=".16" pointer-events="none"/></svg>`
}

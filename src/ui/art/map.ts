import { canSeeMarch, count, PLACES, ROADS, seasonOf, sumWings, type Game, type Season } from '../../engine'
import { banner, blob, bokashi, crest, grain, INK, inkOf, jitter, mist, pine, PRINT, roof, shape, tree, type Print } from './ink'

const COAST = [
  [105, 300], [150, 238], [240, 232], [318, 268], [362, 190], [430, 138], [520, 148], [572, 212], [640, 178], [690, 118], [770, 78], [840, 42], [930, 58], [950, 130],
  [935, 195], [968, 258], [945, 335], [868, 352], [858, 430], [832, 492], [745, 505], [715, 565], [645, 592], [595, 655], [500, 672], [440, 632], [372, 660], [290, 632],
  [212, 645], [130, 658], [55, 610], [62, 520], [138, 478], [122, 400],
] as const

function mountain(x: number, y: number, s: number, p: Print, snow: boolean): string {
  const d = `M${x - 46 * s} ${y}Q${x - 18 * s} ${y - 20 * s} ${x - 7 * s} ${y - 58 * s}Q${x} ${y - 63 * s} ${x + 7 * s} ${y - 57 * s}Q${x + 20 * s} ${y - 20 * s} ${x + 48 * s} ${y}Z`
  const cap = `M${x - 15 * s} ${y - 38 * s}L${x - 7 * s} ${y - 58 * s}Q${x} ${y - 63 * s} ${x + 7 * s} ${y - 57 * s}L${x + 15 * s} ${y - 38 * s}L${x + 8 * s} ${y - 43 * s}L${x + 2 * s} ${y - 35 * s}L${x - 5 * s} ${y - 44 * s}Z`
  return shape(d, 'url(#hill)', INK.sumi, 1.2) + `<path d="${cap}" fill="#fff" opacity="${snow ? 1 : 0.85}"/>` +
    `<path d="M${x + 5 * s} ${y - 30 * s}q${6 * s} ${12 * s} ${16 * s} ${22 * s}M${x - 6 * s} ${y - 28 * s}q${-5 * s} ${12 * s} ${-14 * s} ${20 * s}" stroke="${p.leafDark}" fill="none" stroke-width="1.300" opacity=".7"/>`
}

function scenery(p: Print, season: Season): string {
  const out: string[] = [], snow = season === 'winter'
  for (const [x, y, s] of [[300, 330, 0.8], [392, 318, 1], [268, 372, 0.6], [410, 385, 0.6], [670, 165, 0.8], [780, 180, 0.9], [812, 118, 0.7], [905, 105, 0.9], [540, 255, 0.65], [335, 445, 0.5], [565, 395, 0.45]] as const) out.push(mountain(x, y, s, p, snow))
  const r = jitter(11)
  const grove = (x: number, y: number, n: number, w: number, kind: 'pine' | 'tree'): void => {
    for (let i = 0; i < n; i++) {
      const tx = x + (r() - 0.5) * w, ty = y + (i / n) * w * 0.5
      out.push(kind === 'pine' ? pine(tx, ty, 0.62, p, season) : tree(tx, ty, 0.62, p, i + x))
    }
  }
  grove(150, 330, 6, 70, 'pine'); grove(255, 295, 5, 60, 'pine'); grove(405, 205, 6, 70, 'pine'); grove(510, 195, 5, 60, 'tree')
  grove(300, 505, 4, 50, 'tree'); grove(420, 590, 4, 56, 'tree'); grove(705, 385, 5, 60, 'tree'); grove(90, 545, 3, 40, 'pine'); grove(800, 330, 5, 60, 'pine'); grove(590, 590, 4, 50, 'pine')
  // Paddies: small terraces with water lines.
  for (const [x, y] of [[190, 520], [530, 500], [600, 450], [690, 465], [660, 300], [380, 520], [845, 300]] as const) {
    out.push(`<g transform="translate(${x} ${y}) skewX(-24)" stroke="${INK.sumi}" stroke-width=".7" stroke-opacity=".55" fill="${p.rice}">` +
      [[0, 0, 20], [21, 0, 16], [4, 9, 24], [29, 9, 14]].map(([a, b, w]) => `<rect x="${a! - 20}" y="${b! - 9}" width="${w}" height="8"/>`).join('') + '</g>')
  }
  return out.join('')
}

function castle(x: number, y: number, level: number, season: Season, p: Print): string {
  const s = 0.62 + level * 0.09, snow = season === 'winter'
  const base = shape(`M${x - 24 * s} ${y}L${x - 18 * s} ${y - 13 * s}H${x + 18 * s}L${x + 24 * s} ${y}Z`, '#8d9aa3', INK.sumi, 1.2)
  let out = base, top = y - 13 * s
  const floors = Math.max(1, Math.min(4, level))
  for (let i = 0; i < floors; i++) {
    const w = (30 - i * 5.5) * s
    out += shape(`M${x - w / 2} ${top}v${-9 * s}h${w}v${9 * s}Z`, '#f4f4ef', INK.sumi, 1)
    top -= 9 * s
    out += roof(x, top, w, 9 * s, snow ? p.roof : INK.ai, snow)
    top -= 7 * s
  }
  return out
}

/** The whole island as one print. `selected` gets a ring. */
export function drawMap(g: Game, me: number, selected: number | null, free: string): string {
  const season = seasonOf(g.moon), p = PRINT[season], clan = g.clans[me]!
  const land = blob(COAST)
  const waves = `<pattern id="waves" width="44" height="22" patternUnits="userSpaceOnUse"><g fill="none" stroke="#fff" stroke-width="1">${[0, 22, 44].map((x) => [18, 12, 6].map((r) => `<circle cx="${x}" cy="22" r="${r}"/>`).join('')).join('')}${[11, 33].map((x) => [18, 12, 6].map((r) => `<circle cx="${x}" cy="33" r="${r}" opacity="0"/>`).join('')).join('')}</g></pattern>`
  const roads = ROADS.map(([a, b, length], i) => {
    const A = PLACES[a]!, B = PLACES[b]!, bend = (i % 2 ? 1 : -1) * 12
    const mx = (A.x + B.x) / 2 + bend, my = (A.y + B.y) / 2 - bend
    return `<path d="M${A.x} ${A.y}Q${mx} ${my} ${B.x} ${B.y}" fill="none" stroke="${INK.sumi}" stroke-opacity=".6" stroke-width="2.400" stroke-linecap="round" stroke-dasharray="${length === 3 ? '2 9' : '9 6'}"/>`
  }).join('')

  const fiefs = [...g.fiefs].sort((a, b) => PLACES[a.id]!.y - PLACES[b.id]!.y).map((f) => {
    const { x, y, name } = PLACES[f.id]!, mine = f.owner === me, intel = clan.intel[f.id]
    const known = mine || !!intel
    const level = mine ? f.buildings.keep : intel?.buildings?.keep ?? (f.id === 6 ? 3 : 2)
    const width = name.length * 11.5 + 18
    const label = `<g transform="translate(${x} ${y + 21})"><rect x="${-width / 2}" y="-12" width="${width}" height="24" rx="2" fill="${mine ? inkOf(me) : INK.kami}" stroke="${INK.sumi}" stroke-width="1.200"/><text y="5.500" text-anchor="middle" font-size="18" fill="${mine ? '#fff' : INK.sumi}">${name}</text></g>`
    const ring = f.id === selected ? `<ellipse cx="${x}" cy="${y + 2}" rx="54" ry="25" fill="none" stroke="${INK.beni}" stroke-width="4"/>` : ''
    return `<g data-fief="${f.id}" class="spot" tabindex="0" role="button" aria-label="${name}, ${f.owner === null ? free : g.clans[f.owner]!.name.replace(/[<>&"]/g, '')}">` +
      `<ellipse cx="${x}" cy="${y}" rx="56" ry="44" fill="transparent"/>${ring}${castle(x, y + 4, level, season, p)}${banner(x + 25, y + 5, 0.9, f.owner)}` +
      `${known ? '' : mist(x - 6, y - 3, 92, p.mist, f.id + 3, 0.93)}${label}</g>`
  }).join('')

  const marches = g.marches.filter((m) => canSeeMarch(g, me, m)).map((m) => {
    const A = PLACES[m.from]!, B = PLACES[m.to]!, t = Math.min(0.82, Math.max(0.46, 1 - m.left / (m.total + 0.4))), far = Math.hypot(B.x - A.x, B.y - A.y)
    // Each march keeps to its own side of the road, so that two that meet stay readable.
    const sideX = ((A.y - B.y) / far) * 13, sideY = ((B.x - A.x) / far) * 13
    const x = A.x + (B.x - A.x) * t + sideX, y = A.y + (B.y - A.y) * t + sideY, mine = m.clan === me, friend = clan.ally === m.clan
    const n = count(sumWings(m.wings)), text = mine || friend ? (n ? `${n}` : '') : '!'
    const angle = (Math.atan2(B.y - A.y, B.x - A.x) * 180) / Math.PI
    return `<g class="march"><g transform="translate(${x} ${y}) rotate(${angle})"><path d="M-26 -5L6 -5L6 -12L24 0L6 12L6 5L-26 5Z" fill="${mine ? inkOf(me) : friend ? inkOf(m.clan) : INK.beni}" stroke="#fff" stroke-width="2"/></g>` +
      `<circle cx="${x}" cy="${y - 27}" r="15" fill="${inkOf(m.clan)}" stroke="#fff" stroke-width="2"/>${crest(m.clan, x, y - 27, 0.55)}` +
      `<text x="${x + 19}" y="${y - 20}" font-size="19" font-weight="700" fill="${mine || friend ? INK.sumi : INK.beni}" stroke="#fff" stroke-width="4" paint-order="stroke">${text}</text></g>`
  }).join('')
  const scouts = g.scouts.filter((s) => s.clan === me).map((s) => {
    const A = PLACES[s.from]!, B = PLACES[s.to]!, x = (A.x + B.x) / 2, y = (A.y + B.y) / 2
    return `<g transform="translate(${x} ${y})"><path d="M-9 7Q-9 -9 0 -13Q9 -9 9 7Z" fill="${INK.sumi}" stroke="#fff" stroke-width="1.500"/><path d="M-5 -4H5" stroke="#fff" stroke-width="3"/></g>`
  }).join('')

  return `<svg viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid meet" class="print" xmlns="http://www.w3.org/2000/svg"><defs>${bokashi('seaG', p.seaDeep, p.sea, [0, 0.75])}${bokashi('hill', p.far, p.hill)}${waves}${grain('grain')}
    <radialGradient id="landG" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="${p.land}"/><stop offset="1" stop-color="${p.hill}"/></radialGradient></defs>
    <rect x="-400" y="-300" width="1800" height="1300" fill="url(#seaG)"/><rect x="-400" y="-300" width="1800" height="1300" fill="url(#waves)" opacity=".17"/>
    <path d="${land}" fill="none" stroke="${p.sea}" stroke-width="58" opacity=".5" stroke-linejoin="round"/><path d="${land}" fill="none" stroke="#fff" stroke-width="24" opacity=".35" stroke-linejoin="round"/>
    <path d="${land}" fill="url(#landG)" stroke="${INK.sumi}" stroke-width="2.400"/>
    <path d="M330 470Q300 520 352 548Q400 600 372 658M300 420Q250 440 238 500Q190 560 212 645" fill="none" stroke="${p.sea}" stroke-width="8" stroke-linecap="round"/>
    ${roads}${scenery(p, season)}${mist(60, 150, 300, p.mist, 8, 0.8)}${mist(930, 600, 330, p.mist, 5, 0.75)}${fiefs}${scouts}${marches}
    <rect x="-400" y="-300" width="1800" height="1300" filter="url(#grain)" opacity=".2" pointer-events="none"/></svg>`
}

import { seasonOf, type Building, type Fief, type Game } from '../../engine'
import { banner, bokashi, grain, house, INK, jitter, mist, pine, PRINT, roof, shape, tree } from './ink'

/** The castle town, seen from the road. Every level of every work changes the picture. */
export function drawTown(g: Game, f: Fief): string {
  const season = seasonOf(g.moon), p = PRINT[season], snow = season === 'winter', b = f.buildings, r = jitter(f.id + 5)
  const wall = '#f3f3ee', stone = '#8d9aa3'
  const part = (key: Building, art: string): string => `<g data-building="${key}" class="spot">${art}</g>`
  const site = (key: Building, x: number, y: number): string => f.construction?.building !== key ? '' :
    `<g transform="translate(${x} ${y})" stroke="${INK.beni}" stroke-width="3" fill="none"><path d="M-26 0V-46M0 0V-46M26 0V-46M-32 -16H32M-32 -34H32M-26 -16L0 -34M0 -16L26 -34"/><circle cy="-60" r="9" fill="${INK.beni}" stroke="#fff" stroke-width="2"/></g>`
  const out: string[] = []

  // Sky and far hills.
  out.push(`<rect x="-300" y="-200" width="1600" height="600" fill="url(#skyG)"/>`)
  out.push(`<circle cx="790" cy="92" r="36" fill="${season === 'winter' ? '#fff' : INK.beni}" opacity="${season === 'winter' ? 0.8 : 0.85}"/>`)
  out.push(shape('M-300 330Q-60 220 60 262Q190 130 262 116Q290 110 318 126Q400 210 470 262Q560 226 640 258Q760 190 880 262Q1040 200 1300 300V400H-300Z', 'url(#farG)', p.far, 1))
  out.push(`<path d="M206 170Q250 116 262 116Q290 110 318 126L362 180L330 164L306 190L282 160L252 188L236 158Z" fill="#fff" opacity=".9"/>`)
  out.push(mist(560, 235, 420, p.mist, f.id + 2, 0.8), mist(60, 262, 300, p.mist, 9, 0.8))
  // Ground, printed darker near the viewer.
  out.push(shape('M-300 322Q200 288 520 306T1300 318V900H-300Z', 'url(#groundG)', INK.sumi, 1.4))

  // Mine, on the right.
  let mine = shape('M812 372Q850 292 900 276Q960 270 1010 330L1300 380H812Z', p.hill, INK.sumi, 1.4)
  if (b.mine) {
    mine += shape('M872 372V340Q890 322 908 340V372Z', INK.sumi, INK.sumi, 1) + `<path d="M868 372V338H912V372" fill="none" stroke="#a78b5a" stroke-width="4"/>`
    for (let i = 0; i < b.mine; i++) mine += shape(`M${922 + i * 17} 374l7 -13l9 3l5 10Z`, '#5e6b76', INK.sumi, 1)
    if (b.mine > 2) mine += house(948, 350, 40, p, snow)
  }
  out.push(part('mine', mine + site('mine', 890, 372)))

  // Forest and lumber, on the left.
  let wood = ''
  for (let i = 0; i < 11 - b.lumber; i++) wood += pine(20 + r() * 210, 330 + (i / 11) * 38, 0.95 + r() * 0.3, p, season)
  if (b.lumber) {
    wood += house(212, 392, 52, p, snow)
    for (let i = 0; i < b.lumber * 3; i++) { const row = i % 3; wood += `<circle cx="${140 + Math.floor(i / 3) * 0 + (i % 5) * 11}" cy="${398 - Math.floor(i / 5) * 9 - row * 0}" r="5" fill="#c3a26a" stroke="${INK.sumi}"/>` }
  }
  out.push(part('lumber', wood + site('lumber', 170, 392)))

  // The house of shadows hides in the trees behind.
  let shade = ''
  if (b.shinobi) {
    shade += house(706, 334, 50 + b.shinobi * 4, p, snow, '#4a5866', '#25384f')
    for (let i = 0; i < 5; i++) shade += pine(662 + i * 23, 340 + (i % 2) * 5, 0.75, p, season)
  } else shade += tree(690, 338, 1, p, 3) + tree(726, 334, 0.8, p, 4)
  out.push(part('shinobi', shade + site('shinobi', 706, 334)))

  // The keep stands on its stone base inside the wall.
  let keep = shape('M400 400L426 318H594L620 400Z', stone, INK.sumi, 1.6)
  for (let i = 0; i < 26; i++) { const y = 326 + (i % 5) * 15, w = 14 + r() * 10; keep += `<path d="M${430 - (y - 318) * 0.22 + ((i * 47) % (150 + (y - 318) * 0.4))} ${y}h${w}v11h${-w}Z" fill="none" stroke="${INK.sumi}" stroke-opacity=".4"/>` }
  let top = 318
  for (let i = 0; i < b.keep; i++) {
    const w = 128 - i * 20, h = 26 - i * 1.5
    keep += shape(`M${510 - w / 2} ${top}V${top - h}H${510 + w / 2}V${top}Z`, wall, INK.sumi, 1.4)
    for (let k = 0; k < 4 - Math.floor(i / 2); k++) keep += `<rect x="${510 - w / 2 + 12 + k * ((w - 24) / (3.4 - Math.floor(i / 2)))}" y="${top - h * 0.7}" width="7" height="${h * 0.45}" fill="${INK.sumi}"/>`
    top -= h
    keep += roof(510, top, w * 1.02, 22, snow ? p.roof : '#23507f', snow)
    top -= 17
  }
  keep += `<path d="M494 ${top - 5}q-5 -8 -1 -13q2 7 8 11M526 ${top - 5}q5 -8 1 -13q-2 7 -8 11" fill="#d7ab3a" stroke="${INK.sumi}"/>`
  out.push(part('keep', keep + site('keep', 510, 318)))

  // Dojo and stables, inside the wall.
  if (b.dojo) out.push(part('dojo', house(338, 402, 74 + b.dojo * 8, p, snow, '#e9e2cf', '#3b4c5f') + (b.dojo > 2 ? banner(292, 404, 0.8, f.owner) : '') + site('dojo', 338, 402)))
  else out.push(part('dojo', site('dojo', 338, 402)))
  let horses = ''
  if (b.stables) {
    const w = 60 + b.stables * 9
    horses += shape(`M${682 - w / 2} 398V364H${682 + w / 2}V398Z`, '#b99b6c', INK.sumi, 1.2) + roof(682, 366, w, 22, snow ? p.roof : '#7d6a45', snow)
    for (let i = 0; i < b.stables; i++) horses += `<path transform="translate(${682 + (i - (b.stables - 1) / 2) * 20} 392)" d="M-6 0V-10Q-6 -14 0 -13L4 -20L9 -17L6 -8V0M0 -10V0" fill="none" stroke="${INK.sumi}" stroke-width="3" stroke-linecap="round"/>`
  }
  out.push(part('stables', horses + site('stables', 682, 402)))

  // Wall, towers and gate.
  const h = 10 + b.walls * 9, y0 = 446
  let walls = ''
  for (const [x1, x2] of [[232, 452], [568, 800]] as const) {
    if (b.walls === 0) for (let x = x1; x < x2; x += 11) walls += `<path d="M${x} ${y0}V${y0 - 22}l4 -5l4 5V${y0}Z" fill="#a88f62" stroke="${INK.sumi}"/>`
    else {
      walls += shape(`M${x1 - 8} ${y0}L${x1} ${y0 - h * 0.55}H${x2}L${x2 + 8} ${y0}Z`, stone, INK.sumi, 1.4) + shape(`M${x1 + 2} ${y0 - h * 0.55}v${-14 - b.walls * 2}H${x2 - 2}v${14 + b.walls * 2}Z`, wall, INK.sumi, 1.4)
      const t = y0 - h * 0.55 - 14 - b.walls * 2
      walls += shape(`M${x1 - 6} ${t}l8 -9H${x2 - 2}l8 9Z`, snow ? p.roof : INK.ai, INK.sumi, 1.3)
      for (let x = x1 + 18; x < x2 - 8; x += 26) walls += `<rect x="${x}" y="${t + 8}" width="5" height="8" fill="${INK.sumi}"/>`
    }
  }
  out.push(part('walls', walls + site('walls', 300, 440)))
  let towers = ''
  for (let i = 0; i < b.towers; i++) {
    const x = [250, 782, 420, 602, 336][i]!, t = y0 - h - 22
    towers += shape(`M${x - 17} ${y0}L${x - 13} ${t}H${x + 13}L${x + 17} ${y0}Z`, '#cbb88b', INK.sumi, 1.3) + `<path d="M${x - 15} ${y0 - 6}L${x + 13} ${t + 8}M${x + 15} ${y0 - 6}L${x - 13} ${t + 8}" stroke="${INK.sumi}"/>` +
      shape(`M${x - 18} ${t + 4}v-20h36v20Z`, wall, INK.sumi, 1.3) + roof(x, t - 15, 40, 17, snow ? p.roof : INK.ai, snow)
  }
  out.push(part('towers', towers + site('towers', 782, 440)))
  const gh = 34 + b.gate * 7
  let gate = shape(`M462 ${y0 + 4}V${y0 - gh}H478V${y0 + 4}ZM542 ${y0 + 4}V${y0 - gh}H558V${y0 + 4}Z`, '#6d5136', INK.sumi, 1.4)
  if (b.gate) {
    gate += shape(`M478 ${y0 + 2}V${y0 - gh + 10}H542V${y0 + 2}Z`, '#8b6a45', INK.sumi, 1.4) + `<path d="M510 ${y0 + 2}V${y0 - gh + 10}" stroke="${INK.sumi}" stroke-width="2"/>`
    for (let i = 0; i < b.gate; i++) gate += `<path d="M480 ${y0 - 6 - i * 8}H540" stroke="${INK.sumi}" stroke-width="2" stroke-opacity=".7"/>`
    gate += roof(510, y0 - gh + 2, 112 + b.gate * 4, 22 + b.gate * 2, snow ? p.roof : INK.ai, snow)
  } else gate += shape(`M450 ${y0 - gh + 6}H570V${y0 - gh - 4}H450Z`, '#6d5136', INK.sumi, 1.4)
  out.push(part('gate', gate + banner(444, y0 + 6, 1, f.owner) + banner(562, y0 + 6, 1, f.owner) + site('gate', 510, y0)))

  // The road.
  out.push(`<path d="M478 448H542L640 900H330Z" fill="${snow ? '#f7fafa' : '#e6dfc8'}" stroke="${INK.sumi}" stroke-opacity=".5"/>`)
  // Paddies, on the left before the wall.
  let rice = ''
  const plots = 3 + b.paddies * 3
  for (let i = 0; i < plots; i++) {
    const row = Math.floor(i / 5), col = i % 5, y = 474 + row * 33, w = 62 + row * 5, x = 58 + col * (w + 5) - row * 26
    if (x + w > 452 - row * 8) continue
    rice += shape(`M${x} ${y}h${w}l-9 27h${-w}Z`, p.rice, INK.sumi, 1.1)
    if (!snow) for (let k = 0; k < 5; k++) rice += `<path d="M${x + 6 + k * (w / 5.6)} ${y + 20}q-3 -7 -4 -11m4 11q0 -8 1 -12m-1 12q3 -6 5 -9" stroke="${season === 'autumn' ? '#8a6417' : p.leafDark}" fill="none" stroke-width="1.300"/>`
    else rice += `<path d="M${x + 6} ${y + 14}h${w - 22}" stroke="${p.far}" stroke-width="1.500"/>`
  }
  out.push(part('paddies', rice + site('paddies', 210, 520)))
  // The village, on the right.
  let village = ''
  const homes = 2 + b.village * 2
  for (let i = 0; i < homes; i++) { const row = Math.floor(i / 4); village += house(632 + (i % 4) * 84 + row * 26, 502 + row * 40 + (i % 2) * 6, 62 + (i % 3) * 6, p, snow) }
  village += tree(985, 520, 1.5, p, 21) + tree(610, 560, 1.3, p, 8)
  const folk = Math.min(9, Math.round(f.people / 70))
  for (let i = 0; i < folk; i++) { const x = 500 + ((i * 97) % 430), y = 575 + ((i * 53) % 34); village += `<g transform="translate(${x} ${y})"><path d="M-5 0L-3 -13H3L5 0Z" fill="${['#33618f', '#7d3f4d', '#5e7a68'][i % 3]}" stroke="${INK.sumi}"/><path d="M-7 -14Q0 -21 7 -14Z" fill="#cdb67c" stroke="${INK.sumi}"/></g>` }
  out.push(part('village', village + site('village', 760, 540)))
  // Traps at the sides of the road.
  let traps = ''
  for (let i = 0; i < b.traps * 3; i++) { const x = i % 2 ? 582 + i * 5 : 440 - i * 5, y = 468 + (i % 3) * 14; traps += `<path d="M${x - 8} ${y}L${x + 6} ${y - 18}M${x + 8} ${y}L${x - 6} ${y - 18}" stroke="#7a5a33" stroke-width="3.500" stroke-linecap="round"/>` }
  out.push(part('traps', traps + site('traps', 600, 490)))
  out.push(tree(-14, 470, 2, p, 2), tree(1015, 455, 1.7, p, 6))

  // Weather.
  let sky = ''
  for (let i = 0; i < 46; i++) {
    const x = r() * 1100 - 50, y = r() * 620
    if (season === 'summer') sky += `<path d="M${x} ${y}l-7 34" stroke="${INK.ai}" stroke-width="1.100" opacity=".4"/>`
    else if (season === 'winter') sky += `<circle cx="${x}" cy="${y}" r="${1.6 + r() * 2.4}" fill="#fff"/>`
    else if (i % 2) sky += `<path transform="translate(${x} ${y}) rotate(${r() * 360})" d="M0 0Q5 -5 10 0Q5 4 0 0Z" fill="${p.leaf}" stroke="${INK.sumi}" stroke-width=".5" stroke-opacity=".5"/>`
  }
  out.push(`<g pointer-events="none">${sky}</g>`)

  return `<svg viewBox="0 0 1000 620" preserveAspectRatio="xMidYMid meet" class="print" xmlns="http://www.w3.org/2000/svg"><defs>${bokashi('skyG', p.skyTop, p.sky, [0.18, 0.72])}${bokashi('farG', p.far, p.mist)}${bokashi('groundG', p.land, p.hill, [0.1, 0.9])}${grain('grainT')}</defs><rect x="-300" y="-2000" width="1600" height="1810" fill="${p.skyTop}"/><rect x="-300" y="890" width="1600" height="1500" fill="${p.hill}"/>
    ${out.join('')}<rect x="-300" y="-200" width="1600" height="1100" filter="url(#grainT)" opacity=".18" pointer-events="none"/></svg>`
}

import type { Building, Buildings, Character, Post, Season, Stores, Talent, Terrain, Unit, Way, Attributes, Trait } from './types'

export const LAST_MOON = 60
/** Before this moon clans may only march against free land. */
export const PEACE_UNTIL = 7
export const FIEFS_TO_WIN = 8
export const MAX_LEVEL = 5

export interface UnitData {
  attack: number
  tough: number
  /** Damage to walls and gates, per man and round. */
  siege: number
  /** Cost of ten men. */
  cost: Stores
  moons: number
  /** Rice per man and moon. */
  food: number
}

export const UNIT: Record<Unit, UnitData> = {
  spear: { attack: 1, tough: 0.98, siege: 0.05, cost: { rice: 10, wood: 9, iron: 1 }, moons: 1, food: 0.1 },
  archer: { attack: 1.35, tough: 0.76, siege: 0.02, cost: { rice: 11, wood: 14, iron: 1 }, moons: 1, food: 0.1 },
  cavalry: { attack: 1.95, tough: 1.6, siege: 0.02, cost: { rice: 28, wood: 6, iron: 7 }, moons: 2, food: 0.22 },
  samurai: { attack: 2.2, tough: 2.25, siege: 0.1, cost: { rice: 26, wood: 6, iron: 10 }, moons: 2, food: 0.2 },
  sapper: { attack: 0.5, tough: 1, siege: 2, cost: { rice: 12, wood: 14, iron: 3 }, moons: 1, food: 0.11 },
}

/** Attack multiplier of the first troop against the second. */
export const MATCHUP: Record<Unit, Record<Unit, number>> = {
  spear: { spear: 1, archer: 0.95, cavalry: 1.75, samurai: 0.8, sapper: 1.1 },
  archer: { spear: 1.35, archer: 1, cavalry: 0.6, samurai: 1.7, sapper: 1 },
  cavalry: { spear: 0.7, archer: 1.7, cavalry: 1, samurai: 1, sapper: 1.6 },
  samurai: { spear: 1.4, archer: 1.15, cavalry: 1, samurai: 1, sapper: 1.3 },
  sapper: { spear: 0.9, archer: 1, cavalry: 0.7, samurai: 0.7, sapper: 1 },
}

/** How well a troop fights at each front. */
export const ON_FRONT: Record<Post, { attack: Record<Unit, number>; defend: Record<Unit, number> }> = {
  gate: {
    attack: { spear: 0.86, archer: 0.85, cavalry: 0.6, samurai: 1.15, sapper: 1 },
    defend: { spear: 1.2, archer: 1.1, cavalry: 0.6, samurai: 1.1, sapper: 0.8 },
  },
  wall: {
    attack: { spear: 0.78, archer: 1, cavalry: 0.3, samurai: 1, sapper: 1 },
    defend: { spear: 1, archer: 1.3, cavalry: 0.35, samurai: 1, sapper: 0.8 },
  },
  fields: {
    attack: { spear: 1, archer: 0.95, cavalry: 1.25, samurai: 1, sapper: 0.8 },
    defend: { spear: 1, archer: 0.95, cavalry: 1.25, samurai: 1, sapper: 0.8 },
  },
  keep: {
    attack: { spear: 1, archer: 0.8, cavalry: 0.7, samurai: 1.15, sapper: 0.8 },
    defend: { spear: 1, archer: 0.9, cavalry: 0.7, samurai: 1.2, sapper: 0.8 },
  },
}

export interface BuildingData { cost: Stores; moons: number }
/** Cost of level 1. Each level multiplies it by GROWTH. */
export const BUILDING: Record<Building, BuildingData> = {
  keep: { cost: { rice: 49, wood: 126, iron: 18 }, moons: 2 },
  paddies: { cost: { rice: 12, wood: 63, iron: 0 }, moons: 1 },
  lumber: { cost: { rice: 8, wood: 31, iron: 0 }, moons: 1 },
  mine: { cost: { rice: 29, wood: 70, iron: 0 }, moons: 1 },
  village: { cost: { rice: 37, wood: 77, iron: 0 }, moons: 1 },
  dojo: { cost: { rice: 33, wood: 84, iron: 10 }, moons: 1 },
  stables: { cost: { rice: 49, wood: 84, iron: 10 }, moons: 1 },
  shinobi: { cost: { rice: 37, wood: 56, iron: 8 }, moons: 1 },
  walls: { cost: { rice: 21, wood: 98, iron: 8 }, moons: 2 },
  gate: { cost: { rice: 16, wood: 77, iron: 12 }, moons: 1 },
  towers: { cost: { rice: 21, wood: 84, iron: 10 }, moons: 1 },
  traps: { cost: { rice: 8, wood: 42, iron: 6 }, moons: 1 },
}
export const GROWTH = 1.55

export const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter']
export const SEASON: Record<Season, { rice: number; growth: number; archer: number; cavalry: number; march: number; food: number; loot: number }> = {
  spring: { rice: 0.6, growth: 1.6, archer: 1, cavalry: 1, march: 0, food: 1, loot: 1 },
  summer: { rice: 0.9, growth: 1, archer: 0.8, cavalry: 1, march: 0, food: 1, loot: 1 },
  autumn: { rice: 2.1, growth: 1, archer: 1, cavalry: 1, march: 0, food: 1, loot: 1.6 },
  winter: { rice: 0.4, growth: 0.4, archer: 1, cavalry: 0.8, march: 1, food: 1.5, loot: 0.8 },
}

export const TERRAIN: Record<Terrain, Stores & { cover: number }> = {
  plain: { rice: 1.25, wood: 0.8, iron: 0.8, cover: 0 },
  river: { rice: 1.15, wood: 1, iron: 0.8, cover: 0.03 },
  coast: { rice: 1.05, wood: 0.95, iron: 0.9, cover: 0 },
  forest: { rice: 0.85, wood: 1.5, iron: 0.9, cover: 0.04 },
  mountain: { rice: 0.75, wood: 1.05, iron: 1.6, cover: 0.08 },
}

export interface Place { name: string; kanji: string; terrain: Terrain; x: number; y: number }
/** Positions use a 1000 by 700 map. The index is the fief id. */
export const PLACES: Place[] = [
  { name: 'Hamaura', kanji: '浜浦', terrain: 'coast', x: 125, y: 575 },
  { name: 'Kawabe', kanji: '川辺', terrain: 'river', x: 235, y: 465 },
  { name: 'Sugimori', kanji: '杉森', terrain: 'forest', x: 200, y: 325 },
  { name: 'Minase', kanji: '水瀬', terrain: 'river', x: 345, y: 575 },
  { name: 'Takamine', kanji: '高峰', terrain: 'mountain', x: 345, y: 360 },
  { name: 'Shiomi', kanji: '潮見', terrain: 'coast', x: 520, y: 595 },
  { name: 'Tokiwa', kanji: '常盤', terrain: 'plain', x: 480, y: 455 },
  { name: 'Kurotani', kanji: '黒谷', terrain: 'forest', x: 455, y: 235 },
  { name: 'Nohara', kanji: '野原', terrain: 'plain', x: 640, y: 500 },
  { name: 'Kazahara', kanji: '風原', terrain: 'plain', x: 615, y: 330 },
  { name: 'Isobe', kanji: '磯部', terrain: 'coast', x: 775, y: 420 },
  { name: 'Akamori', kanji: '赤森', terrain: 'mountain', x: 725, y: 210 },
  { name: 'Yukinami', kanji: '雪並', terrain: 'mountain', x: 850, y: 115 },
  { name: 'Kitaura', kanji: '北浦', terrain: 'coast', x: 890, y: 270 },
]

export const ROADS: [number, number, number][] = [
  [0, 1, 2], [0, 3, 2], [1, 2, 2], [1, 3, 2], [1, 4, 3], [2, 4, 2], [2, 7, 3], [3, 5, 2], [3, 6, 2],
  [4, 6, 2], [4, 7, 3], [5, 6, 2], [5, 8, 2], [6, 7, 3], [6, 8, 2], [6, 9, 2], [7, 9, 2], [8, 9, 2],
  [8, 10, 2], [9, 10, 3], [9, 11, 2], [10, 13, 2], [11, 12, 2], [11, 13, 3], [12, 13, 2],
]

export const roadLength = (a: number, b: number): number | null =>
  ROADS.find(([x, y]) => (x === a && y === b) || (x === b && y === a))?.[2] ?? null
export const neighbours = (id: number): number[] =>
  ROADS.flatMap(([x, y]) => (x === id ? [y] : y === id ? [x] : []))

export interface ClanData { name: string; character: Character; home: number; lord: string; extra?: Partial<Buildings> }
export const RIVALS: ClanData[] = [
  { name: 'Iwagaki', character: 'patient', home: 5, lord: 'Iwagaki Sadanori', extra: { keep: 2, walls: 2, gate: 2, paddies: 3, lumber: 2, village: 2 } },
  { name: 'Kogane', character: 'rich', home: 10, lord: 'Kogane Toyo', extra: { keep: 2, village: 2 } },
  { name: 'Kagerō', character: 'sly', home: 7, lord: 'Kagerō Shizuka', extra: { keep: 2, shinobi: 1, paddies: 3, towers: 1 } },
  { name: 'Hayakaze', character: 'raider', home: 9, lord: 'Hayakaze Ren', extra: { keep: 2, stables: 1, paddies: 3, village: 2, gate: 2, dojo: 2 } },
  { name: 'Akaoni', character: 'fierce', home: 11, lord: 'Akaoni Gorō' },
]
export const PLAYER_HOME = 1
export const PLAYER_WORKS: Partial<Buildings> = { keep: 2, walls: 2, gate: 2, village: 2, paddies: 3 }
/** The old capital. It has a stronger garrison and gives renown every moon. */
export const CAPITAL = 6

export const WAYS: Record<Way, Attributes> = {
  blade: { war: 4, command: 3, rule: 1, cunning: 2 },
  stone: { war: 2, command: 4, rule: 3, cunning: 1 },
  field: { war: 1, command: 2, rule: 4, cunning: 3 },
  shadow: { war: 3, command: 1, rule: 2, cunning: 4 },
  tide: { war: 2, command: 3, rule: 3, cunning: 2 },
}

export const TALENT_TIERS: Talent[][] = [
  ['vanguard', 'quartermaster', 'mason'],
  ['nightMarch', 'riceReform', 'openEyes'],
  ['dreadBanner', 'lastStand', 'greatHouse'],
]
export const TALENT_LEVELS = [3, 6, 9]

export const TRAITS: Trait[] = ['spearMaster', 'archeryMaster', 'rider', 'duelist', 'siegewright', 'warden', 'drillmaster']
export const OFFICER_NAMES = [
  'Aoki Kenta', 'Mori Haruka', 'Sakai Jun', 'Nagata Rin', 'Fujita Isamu', 'Ono Kaede', 'Hara Shinji', 'Ueda Nao',
  'Kubo Tetsuo', 'Shima Ayame', 'Wada Goro', 'Endo Yuki', 'Noda Makoto', 'Ishii Tomoe', 'Sugi Daichi', 'Kono Akira',
  'Matsui Hana', 'Okabe Sho', 'Tani Masaru', 'Yano Chika', 'Baba Ryota', 'Hirano Sumi', 'Kudo Naoki', 'Seki Mio',
  'Toda Kiyoshi', 'Asai Fumi', 'Inoue Taro', 'Murai Setsu', 'Ota Genji', 'Doi Kasumi',
]

export const emptyBuildings = (): Buildings => ({
  keep: 0, paddies: 0, lumber: 0, mine: 0, village: 0, dojo: 0, stables: 0, shinobi: 0, walls: 0, gate: 0, towers: 0, traps: 0,
})

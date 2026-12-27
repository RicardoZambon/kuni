export const UNITS = ['spear', 'archer', 'cavalry', 'samurai', 'sapper'] as const
export type Unit = (typeof UNITS)[number]
export type Units = Record<Unit, number>

export const POSTS = ['gate', 'wall', 'fields', 'keep'] as const
export type Post = (typeof POSTS)[number]
export const WINGS = ['gate', 'wall', 'fields'] as const
export type Wing = (typeof WINGS)[number]

export const BUILDINGS = [
  'keep', 'paddies', 'lumber', 'mine', 'village', 'dojo', 'stables', 'shinobi',
  'walls', 'gate', 'towers', 'traps',
] as const
export type Building = (typeof BUILDINGS)[number]
export type Buildings = Record<Building, number>

export const SEASONS_LIST = ['spring', 'summer', 'autumn', 'winter'] as const
export type Season = (typeof SEASONS_LIST)[number]
export type Terrain = 'plain' | 'forest' | 'mountain' | 'coast' | 'river'
export interface Stores { rice: number; wood: number; iron: number }

export type Attribute = 'war' | 'command' | 'rule' | 'cunning'
export type Attributes = Record<Attribute, number>
export type Way = 'blade' | 'stone' | 'field' | 'shadow'
export const TALENTS = [
  'vanguard', 'quartermaster', 'mason',
  'nightMarch', 'riceReform', 'openEyes',
  'dreadBanner', 'lastStand', 'greatHouse',
] as const
export type Talent = (typeof TALENTS)[number]

export type Trait = 'spearMaster' | 'archeryMaster' | 'rider' | 'duelist' | 'siegewright' | 'warden' | 'drillmaster'

/** The lord is an officer too, with `lord: true`. */
export interface Officer {
  id: number
  name: string
  lord: boolean
  /** 1 to 10. Strength as a leader. For the lord it comes from the attributes. */
  skill: number
  trait: Trait | null
  xp: number
  /** Moons until a wound heals. */
  wounded: number
}

export interface Group { units: Units; officers: number[] }
export type Groups<P extends string> = Record<P, Group>

export interface Construction { building: Building; left: number }
export interface Training { unit: Unit; count: number; left: number }

export interface Fief {
  id: number
  owner: number | null
  people: number
  buildings: Buildings
  construction: Construction | null
  training: Training[]
  posts: Groups<Post>
  /** 0 to 100. Average training of the garrison. */
  drill: number
  /** Moons of trouble after a conquest. */
  unrest: number
  steward: boolean
}

export type Mission = 'conquer' | 'raid' | 'move' | 'return'

export interface March {
  id: number
  clan: number
  from: number
  to: number
  mission: Mission
  wings: Groups<Wing>
  drill: number
  left: number
  total: number
  loot: Stores
}

export interface Scouting { id: number; clan: number; from: number; to: number; left: number }

/** What a clan knows about a fief. Tier 1: rough total. 2: troop types. 3: posts and works. */
export interface Intel {
  moon: number
  tier: 1 | 2 | 3
  total: number
  units: Units | null
  posts: Record<Post, Units> | null
  buildings: Buildings | null
  owner: number | null
}

export type Character = 'fierce' | 'patient' | 'raider' | 'rich' | 'sly' | 'balanced'

export interface Clan {
  id: number
  name: string
  human: boolean
  character: Character
  stores: Stores
  attributes: Attributes
  points: number
  level: number
  xp: number
  way: Way
  talents: Talent[]
  talentChoices: number
  renown: number
  officers: Officer[]
  intel: Record<number, Intel>
  /** Moon when a truce with the other clan ends. */
  truces: Record<number, number>
  event: PendingEvent | null
  alive: boolean
  hungry: boolean
}

export interface PendingEvent { key: EventKey; fief: number }
export type EventKey =
  | 'ronin' | 'monks' | 'taxes' | 'smith' | 'bandits' | 'festival' | 'horses' | 'deserters' | 'carpenters' | 'spy'

export type FactorKey =
  | 'numbers' | 'matchup' | 'cover' | 'towers' | 'traps' | 'flank' | 'drill' | 'leader' | 'season' | 'post' | 'hunger' | 'crowd' | 'stand'

/** `edge` above 0 helped the attacker. It is the logarithm of the advantage. */
export interface Factor { key: FactorKey; edge: number }

export interface FrontReport {
  front: Wing | 'keep'
  attackers: Units
  defenders: Units
  attackersLost: Units
  defendersLost: Units
  winner: 'attacker' | 'defender' | 'nobody'
  breached: boolean
  rounds: number
  factors: Factor[]
}

export interface BattleReport {
  id: number
  moon: number
  season: Season
  fief: number
  attacker: number | null
  defender: number | null
  mission: 'conquer' | 'raid'
  won: boolean
  fronts: FrontReport[]
  /** Strongest reasons over the whole battle, strongest first. */
  reasons: Factor[]
  loot: Stores
  attackLeader: string | null
  defenceLeader: string | null
}

export type LogEntry =
  | { moon: number; kind: 'built'; clan: number; fief: number; building: Building; level: number }
  | { moon: number; kind: 'trained'; clan: number; fief: number; unit: Unit; count: number }
  | { moon: number; kind: 'battle'; clan: number | null; other: number | null; fief: number; report: number; won: boolean; mission: 'conquer' | 'raid' }
  | { moon: number; kind: 'incoming'; clan: number; other: number | null; fief: number; left: number }
  | { moon: number; kind: 'scouted'; clan: number; fief: number; tier: number }
  | { moon: number; kind: 'spyCaught'; clan: number; other: number; fief: number }
  | { moon: number; kind: 'arrived'; clan: number; fief: number; count: number }
  | { moon: number; kind: 'hunger'; clan: number; count: number }
  | { moon: number; kind: 'level'; clan: number; level: number }
  | { moon: number; kind: 'officer'; clan: number; name: string }
  | { moon: number; kind: 'wounded'; clan: number; name: string }
  | { moon: number; kind: 'truce'; clan: number; other: number; accepted: boolean }
  | { moon: number; kind: 'fallen'; clan: number }

export interface Outcome { winner: number; reason: 'conquest' | 'renown' }

export interface Game {
  version: number
  seed: number
  moon: number
  difficulty: Difficulty
  tutorial: boolean
  clans: Clan[]
  fiefs: Fief[]
  marches: March[]
  scouts: Scouting[]
  reports: BattleReport[]
  log: LogEntry[]
  nextId: number
  outcome: Outcome | null
}

export type Difficulty = 'calm' | 'even' | 'harsh'

export type Order =
  | { type: 'build'; fief: number; building: Building }
  | { type: 'train'; fief: number; unit: Unit; count: number }
  | { type: 'post'; fief: number; posts: Groups<Post> }
  | { type: 'dismiss'; fief: number; unit: Unit; count: number }
  | { type: 'march'; from: number; to: number; mission: 'conquer' | 'raid' | 'move'; wings: Groups<Wing> }
  | { type: 'recall'; march: number }
  | { type: 'scout'; from: number; to: number }
  | { type: 'truce'; clan: number }
  | { type: 'attribute'; attribute: Attribute }
  | { type: 'talent'; talent: Talent }
  | { type: 'event'; option: 0 | 1 }
  | { type: 'hire'; fief: number }
  | { type: 'steward'; fief: number; on: boolean }

export type OrderError =
  | 'over' | 'notYours' | 'busy' | 'maxLevel' | 'keepFirst' | 'stores' | 'people' | 'needsDojo' | 'needsStables'
  | 'queueFull' | 'badCount' | 'noLeader' | 'noRoad' | 'tooMany' | 'truce' | 'noPoint' | 'noTalent' | 'noEvent'
  | 'tooManyOfficers' | 'unrest' | 'ownFief' | 'already' | 'refused' | 'peace'

export type Result = { ok: true } | { ok: false; error: OrderError }

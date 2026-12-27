import { MAX_LEVEL, PEACE_UNTIL, TALENT_TIERS, UNIT } from './data'
import { int, next } from './rng'
import {
  buildCost, buildMoons, canPay, capacity, copy, count, earn, emptyWings, fiefsOf, HIRE_COST, inTruce, levelLimit, log, marchMoons,
  newOfficer, officerLimit, officerOf, pay, postOfficers, sumPosts, sumWings, trainCost, trainRoom, wingOfficers, roadLength,
} from './state'
import { EVENTS } from './events'
import { agree, offer, CALL_COST, CALL_REST, caravanLimit, caravanReturn, CARAVAN_LOAD, CARAVAN_MOONS, helpFor, OATH_COST, OATH_LIMIT, oathChance } from './pacts'
import { POSTS, UNITS, WINGS, type Building, type Character, type Clan, type Fief, type Game, type Order, type OrderError, type Result, type Stores } from './types'

const fail = (error: OrderError): Result => ({ ok: false, error })
const done: Result = { ok: true }
const whole = (n: number): boolean => Number.isInteger(n) && n >= 0

export const SCOUT_COST: Stores = { rice: 15, wood: 0, iron: 0 }
export const TRUCE_COST: Stores = { rice: 60, wood: 0, iron: 0 }
export const TRUCE_MOONS = 6
export const RECRUIT_STEP = 10

export function whyNotBuild(g: Game, clan: Clan, fief: Fief, building: Building): OrderError | null {
  const level = fief.buildings[building]
  if (level >= MAX_LEVEL) return 'maxLevel'
  if (fief.construction) return 'busy'
  if (level >= levelLimit(fief, building)) return 'keepFirst'
  if (!canPay(clan.stores, buildCost(clan, building, level))) return 'stores'
  return null
}

export function whyNotTrain(clan: Clan, fief: Fief, unit: Order & { type: 'train' }): OrderError | null {
  if (!whole(unit.count) || unit.count < 1) return 'badCount'
  if (fief.unrest > 0) return 'unrest'
  if (unit.unit === 'cavalry' && fief.buildings.stables < 1) return 'needsStables'
  if (unit.unit === 'samurai' && fief.buildings.dojo < 2) return 'needsDojo'
  if (unit.unit === 'sapper' && fief.buildings.dojo < 1) return 'needsDojo'
  if (unit.count > trainRoom(fief, unit.unit)) return 'queueFull'
  if (fief.people - unit.count < 40) return 'people'
  if (!canPay(clan.stores, trainCost(clan, unit.unit, unit.count))) return 'stores'
  return null
}

/** Runs one order for one clan. The only way to change the world between two moons. */
export function order(g: Game, clanId: number, o: Order): Result {
  const clan = g.clans[clanId]
  if (g.outcome || !clan?.alive) return fail('over')
  const mine = (id: number): Fief | null => (g.fiefs[id]?.owner === clanId ? g.fiefs[id]! : null)

  switch (o.type) {
    case 'build': {
      const fief = mine(o.fief)
      if (!fief) return fail('notYours')
      const error = whyNotBuild(g, clan, fief, o.building)
      if (error) return fail(error)
      const level = fief.buildings[o.building]
      pay(clan.stores, buildCost(clan, o.building, level))
      fief.construction = { building: o.building, left: buildMoons(o.building, level) }
      return done
    }
    case 'train': {
      const fief = mine(o.fief)
      if (!fief) return fail('notYours')
      const error = whyNotTrain(clan, fief, o)
      if (error) return fail(error)
      pay(clan.stores, trainCost(clan, o.unit, o.count))
      fief.people -= o.count
      const left = UNIT[o.unit].moons
      const same = fief.training.find((t) => t.unit === o.unit && t.left === left)
      if (same) same.count += o.count
      else fief.training.push({ unit: o.unit, count: o.count, left })
      return done
    }
    case 'post': {
      const fief = mine(o.fief)
      if (!fief) return fail('notYours')
      for (const p of POSTS) for (const u of UNITS) if (!whole(o.posts[p].units[u])) return fail('badCount')
      const before = sumPosts(fief.posts), after = sumPosts(o.posts)
      if (UNITS.some((u) => before[u] !== after[u])) return fail('badCount')
      const ids = (x: Fief['posts']) => postOfficers(x).sort((a, b) => a - b).join()
      if (ids(fief.posts) !== ids(o.posts)) return fail('badCount')
      fief.posts = copy(o.posts)
      return done
    }
    case 'dismiss': {
      const fief = mine(o.fief)
      if (!fief) return fail('notYours')
      if (!whole(o.count) || o.count < 1 || sumPosts(fief.posts)[o.unit] < o.count) return fail('badCount')
      let left = o.count
      for (const p of ['keep', 'fields', 'wall', 'gate'] as const) {
        const n = Math.min(left, fief.posts[p].units[o.unit])
        fief.posts[p].units[o.unit] -= n
        left -= n
      }
      fief.people += o.count
      return done
    }
    case 'march': {
      const fief = mine(o.from)
      const target = g.fiefs[o.to]
      if (!fief || !target) return fail('notYours')
      for (const w of WINGS) for (const u of UNITS) if (!whole(o.wings[w].units[u])) return fail('badCount')
      const units = sumWings(o.wings), here = sumPosts(fief.posts)
      if (UNITS.some((u) => units[u] > here[u])) return fail('badCount')
      const officers = wingOfficers(o.wings), present = postOfficers(fief.posts)
      if (new Set(officers).size !== officers.length || officers.some((id) => !present.includes(id))) return fail('badCount')
      const moons = marchMoons(g, clanId, o.from, o.to, units)
      if (moons === null || roadLength(o.from, o.to) === null) return fail('noRoad')
      if (o.mission === 'move') {
        // Men may also go to the fief of an ally. They change their banner, so no officer goes with them.
        const gift = target.owner !== null && target.owner === clan.ally
        if (target.owner !== clanId && !gift) return fail('notYours')
        if (gift && officers.length) return fail('badCount')
        if (count(units) + officers.length < 1) return fail('badCount')
      } else {
        if (target.owner === clanId) return fail('ownFief')
        if (inTruce(g, clanId, target.owner)) return fail('truce')
        if (target.owner !== null && g.moon < PEACE_UNTIL) return fail('peace')
        if (count(units) < 10) return fail('badCount')
        if (o.mission === 'raid' && count(o.wings.gate.units) + count(o.wings.wall.units) > 0) return fail('badCount')
        const leaders = officers.map((id) => officerOf(clan, id)!).filter((x) => x.wounded === 0)
        if (!leaders.length) return fail('noLeader')
        if (count(units) > leaders.reduce((n, x) => n + capacity(clan, x), 0)) return fail('tooMany')
      }
      // Men leave the reserve first, then the other posts.
      for (const u of UNITS) {
        let left = units[u]
        for (const p of ['keep', 'fields', 'wall', 'gate'] as const) {
          const n = Math.min(left, fief.posts[p].units[u])
          fief.posts[p].units[u] -= n
          left -= n
        }
      }
      for (const p of POSTS) fief.posts[p].officers = fief.posts[p].officers.filter((id) => !officers.includes(id))
      g.marches.push({
        id: g.nextId++, clan: clanId, from: o.from, to: o.to, mission: o.mission, wings: copy(o.wings), drill: fief.drill,
        left: moons, total: moons, loot: { rice: 0, wood: 0, iron: 0 },
      })
      return done
    }
    case 'recall': {
      const m = g.marches.find((x) => x.id === o.march && x.clan === clanId)
      if (!m || m.mission === 'return') return fail('notYours')
      const gone = m.total - m.left
      Object.assign(m, { mission: 'return', to: m.from, from: m.to, left: Math.max(1, gone), total: Math.max(1, gone) })
      return done
    }
    case 'scout': {
      if (!mine(o.from)) return fail('notYours')
      if (mine(o.to)) return fail('ownFief')
      const length = roadLength(o.from, o.to)
      if (length === null) return fail('noRoad')
      if (g.scouts.some((s) => s.clan === clanId && s.to === o.to)) return fail('already')
      if (!canPay(clan.stores, SCOUT_COST)) return fail('stores')
      pay(clan.stores, SCOUT_COST)
      g.scouts.push({ id: g.nextId++, clan: clanId, from: o.from, to: o.to, left: clan.way === 'shadow' ? 1 : length - 1 })
      return done
    }
    case 'truce': {
      const other = g.clans[o.clan]
      if (!other?.alive || o.clan === clanId) return fail('refused')
      if (inTruce(g, clanId, o.clan)) return fail('already')
      if (other.human) return offer(g, clanId, o.clan, 'truce') ? done : fail('already')
      if (!canPay(clan.stores, TRUCE_COST)) return fail('stores')
      pay(clan.stores, TRUCE_COST)
      earn(other.stores, TRUCE_COST)
      const accepted = next(g) < truceChance(g, clanId, o.clan)
      if (accepted) {
        clan.truces[o.clan] = other.truces[clanId] = g.moon + TRUCE_MOONS
      }
      log(g, { moon: g.moon, kind: 'truce', clan: clanId, other: o.clan, accepted })
      return done
    }
    case 'oath': {
      const other = g.clans[o.clan]
      if (!other?.alive || o.clan === clanId) return fail('refused')
      if (clan.ally != null || other.ally != null) return fail('already')
      if (!inTruce(g, clanId, o.clan)) return fail('needsTruce')
      if (fiefsOf(g, clanId).length >= OATH_LIMIT || fiefsOf(g, o.clan).length >= OATH_LIMIT) return fail('refused')
      if (other.human) return offer(g, clanId, o.clan, 'oath') ? done : fail('already')
      if (!canPay(clan.stores, OATH_COST)) return fail('stores')
      pay(clan.stores, OATH_COST)
      earn(other.stores, OATH_COST)
      const accepted = next(g) < oathChance(g, clanId, o.clan)
      if (accepted) { clan.ally = o.clan; other.ally = clanId }
      log(g, { moon: g.moon, kind: 'oath', clan: clanId, other: o.clan, accepted })
      return done
    }
    case 'answer': {
      const open = clan.offers?.find((x) => x.from === o.clan && x.pact === o.pact && x.until >= g.moon), other = g.clans[o.clan]
      if (!open || !other?.alive) return fail('noOffer')
      if (o.accept && o.pact === 'oath') {
        if (clan.ally != null || other.ally != null) return fail('already')
        if (!inTruce(g, clanId, o.clan)) return fail('needsTruce')
        if (fiefsOf(g, clanId).length >= OATH_LIMIT || fiefsOf(g, o.clan).length >= OATH_LIMIT) return fail('refused')
      }
      if (o.accept) agree(g, clanId, o.clan, o.pact)
      else {
        clan.offers = clan.offers!.filter((x) => x !== open)
        log(g, { moon: g.moon, kind: o.pact, clan: o.clan, other: clanId, accepted: false })
      }
      return done
    }
    case 'call': {
      if (clan.ally == null) return fail('noAlly')
      if (g.clans[clan.ally]!.human) return fail('friendCall')
      if (clan.called !== undefined && g.moon - clan.called < CALL_REST) return fail('tooSoon')
      const target = g.fiefs[o.to]
      if (!target) return fail('noHelp')
      if (target.owner !== clanId) {
        if (target.owner === null) return fail('noHelp')
        if (g.moon < PEACE_UNTIL) return fail('peace')
        if (inTruce(g, clan.ally, target.owner)) return fail('truce')
      }
      const help = helpFor(g, clanId, o.to)
      if (!help) return fail('noHelp')
      if (!canPay(clan.stores, CALL_COST)) return fail('stores')
      pay(clan.stores, CALL_COST)
      clan.called = g.moon
      const from = g.fiefs[help.from]!, strike = target.owner !== clanId
      for (const u of UNITS) {
        let left = help.units[u]
        for (const p of ['keep', 'fields', 'wall', 'gate'] as const) {
          const n = Math.min(left, from.posts[p].units[u])
          from.posts[p].units[u] -= n
          left -= n
        }
      }
      if (strike) for (const p of POSTS) from.posts[p].officers = from.posts[p].officers.filter((id) => id !== help.leader)
      const wings = emptyWings()
      wings.fields = { units: help.units, officers: strike ? [help.leader!] : [] }
      // Men who come to defend change their banner. A strike stays under the ally's banner.
      g.marches.push({
        id: g.nextId++, clan: strike ? clan.ally : clanId, from: help.from, to: o.to, mission: strike ? 'raid' : 'move', wings, drill: from.drill,
        left: help.moons, total: help.moons, loot: { rice: 0, wood: 0, iron: 0 },
      })
      log(g, { moon: g.moon, kind: 'allyMarch', clan: clanId, other: clan.ally, fief: o.to, count: count(help.units), left: help.moons })
      return done
    }
    case 'caravan': {
      if (o.give === o.get || !(o.give in CARAVAN_LOAD) || !(o.get in CARAVAN_LOAD)) return fail('badCount')
      const road = clan.caravans ??= []
      if (road.length >= caravanLimit(clan)) return fail('caravanFull')
      const load = { rice: 0, wood: 0, iron: 0, [o.give]: CARAVAN_LOAD[o.give] }
      if (!canPay(clan.stores, load)) return fail('stores')
      pay(clan.stores, load)
      road.push({ goods: o.get, amount: caravanReturn(clan, o.get), left: CARAVAN_MOONS })
      return done
    }
    case 'attribute':
      if (clan.points < 1) return fail('noPoint')
      if (clan.attributes[o.attribute] >= 10) return fail('maxLevel')
      clan.points--
      clan.attributes[o.attribute]++
      return done
    case 'talent': {
      const tier = TALENT_TIERS[clan.talents.length]
      if (clan.talentChoices < 1 || !tier?.includes(o.talent)) return fail('noTalent')
      clan.talentChoices--
      clan.talents.push(o.talent)
      return done
    }
    case 'event': {
      if (!clan.event) return fail('noEvent')
      const fief = mine(clan.event.fief) ?? fiefsOf(g, clanId)[0]!
      const option = EVENTS[clan.event.key][o.option]
      if (option.cost && !canPay(clan.stores, option.cost)) return fail('stores')
      if (option.cost) pay(clan.stores, option.cost)
      clan.event = null
      option.apply(g, clan, fief)
      return done
    }
    case 'hire': {
      const fief = mine(o.fief)
      if (!fief) return fail('notYours')
      if (clan.officers.length >= officerLimit(g, clanId)) return fail('tooManyOfficers')
      if (!canPay(clan.stores, HIRE_COST)) return fail('stores')
      pay(clan.stores, HIRE_COST)
      const officer = newOfficer(g, int(g, 2, 4) + (clan.renown > 60 ? 1 : 0))
      clan.officers.push(officer)
      fief.posts.keep.officers.push(officer.id)
      log(g, { moon: g.moon, kind: 'officer', clan: clanId, name: officer.name })
      return done
    }
    case 'steward': {
      const fief = mine(o.fief)
      if (!fief) return fail('notYours')
      fief.steward = o.on
      return done
    }
  }
}

const PEACEFUL: Record<Character, number> = { fierce: 0.25, patient: 0.8, raider: 0.45, rich: 0.85, sly: 0.5, balanced: 0.6 }
/** Nobody trusts a clan that is about to win. */
export function truceChance(g: Game, asking: number, other: number): number {
  const size = fiefsOf(g, asking).length
  const hostile = g.marches.some((m) => m.clan === other && m.mission !== 'return' && g.fiefs[m.to]!.owner === asking)
  return Math.max(0.05, PEACEFUL[g.clans[other]!.character] - (size >= 5 ? 0.35 : 0) - (hostile ? 0.3 : 0))
}


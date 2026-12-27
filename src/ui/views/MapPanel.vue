<script setup lang="ts">
import { computed } from 'vue'
import { CALL_COST, CALL_REST, canSeeMarch, CAPITAL, count, helpFor, OATH_COST, OATH_LIMIT, oathChance, fiefsOf, FIEFS_TO_WIN, income, inTruce, neighbours, PLACES, SCOUT_COST, sumWings, TRUCE_COST, truceChance, UNITS, type March, type Post } from '../../engine'
import { inkOf } from '../art/ink'
import Cost from '../Cost.vue'
import Figure from '../Figure.vue'
import Icon from '../Icon.vue'
import { clanName, game, give, me, ME, men, myFiefs, place, t, ui } from '../store'

const target = computed(() => (ui.target === null ? null : game.value.fiefs[ui.target]!))
const intel = computed(() => (target.value ? me.value.intel[target.value.id] : undefined))
const bases = computed(() => (target.value ? neighbours(target.value.id).filter((n) => game.value.fiefs[n]!.owner === ME) : []))
const scouting = computed(() => game.value.scouts.some((s) => s.clan === ME && s.to === ui.target))
const truce = computed(() => (target.value?.owner != null && inTruce(game.value, ME, target.value.owner) ? (me.value.truces[target.value.owner] ?? 0) - game.value.moon : 0))
/** Another person holds this clan. */
const person = computed(() => target.value?.owner != null && game.value.clans[target.value.owner]!.human)
const marches = computed(() => game.value.marches.filter((m) => canSeeMarch(game.value, ME, m)))
const friend = computed(() => target.value?.owner != null && target.value.owner === me.value.ally)
const help = computed(() => (target.value ? helpFor(game.value, ME, target.value.id) : null))
const rest = computed(() => (me.value.called === undefined ? 0 : Math.max(0, me.value.called + CALL_REST - game.value.moon)))
/** A clan takes one oath, and none with a clan close to winning. */
const canSwear = computed(() => truce.value > 0 && me.value.ally == null && game.value.clans[target.value!.owner!]!.ally == null &&
  fiefsOf(game.value, ME).length < OATH_LIMIT && fiefsOf(game.value, target.value!.owner!).length < OATH_LIMIT)
const posts: Post[] = ['gate', 'wall', 'fields', 'keep']
const bestBase = (): number => [...bases.value].sort((a, b) => men(game.value.fiefs[b]!) - men(game.value.fiefs[a]!))[0]!
const plan = (): void => { ui.planning = { from: bestBase(), to: target.value!.id } }
const text = (m: March): string => (m.clan === ME ? `${t.value.ui.missions[m.mission]}: ${place(m.from)} – ${place(m.to)}` : `${clanName(m.clan < 0 ? null : m.clan)} – ${place(m.to)}`)
</script>
<template>
  <section v-if="target">
    <header class="fief-head"><div><h2>{{ PLACES[target.id]!.name }}</h2><p class="quiet">{{ t.terrain[PLACES[target.id]!.terrain] }}</p></div>
      <span class="owner" :style="{ background: inkOf(target.owner) }">{{ target.owner === null ? t.ui.free : target.owner === ME ? t.ui.yours : clanName(target.owner) }}</span></header>
    <p v-if="target.id === CAPITAL" class="note">{{ t.ui.capital }}</p>

    <template v-if="target.owner === ME">
      <dl class="facts"><div><dt>{{ t.ui.army }}</dt><dd>{{ men(target) }}</dd></div><div><dt>{{ t.ui.people }}</dt><dd>{{ target.people }}</dd></div>
        <div v-for="k in (['rice', 'wood', 'iron'] as const)" :key="k"><dt>{{ t.ui[k] }}</dt><dd>+{{ income(game, target)[k] }}</dd></div></dl>
      <p v-if="target.unrest" class="warn">{{ t.ui.unrest(target.unrest) }}</p>
      <div class="row wrap"><button class="main" @click="ui.fief = target.id; ui.view = 'fief'">{{ t.ui.fief }}</button><button @click="ui.fief = target.id; ui.view = 'defence'">{{ t.ui.defence }}</button><button v-if="bases.length" @click="plan">{{ t.ui.moveHere }}</button></div>
      <template v-if="me.ally != null">
        <button class="wide-button" :disabled="!help || rest > 0" @click="give({ type: 'call', to: target.id })"><span>{{ t.ui.callHelp }}</span><Cost :cost="CALL_COST" /></button>
        <small class="quiet">{{ rest ? t.ui.callRest(rest) : help ? t.ui.helpComes(count(help.units), help.moons) : t.errors.noHelp }}</small>
      </template>
    </template>
    <template v-else>
      <p v-if="target.owner !== null" class="quiet">{{ person ? t.ui.person : t.characters[game.clans[target.owner]!.character] }}</p>
      <template v-if="intel">
        <p><b>{{ t.ui.report(game.moon - intel.moon) }}.</b> {{ t.ui.tier[intel.tier] }}.</p>
        <p v-if="!intel.units" class="big-number">{{ t.ui.about(intel.total) }}</p>
        <table v-else class="troops"><thead v-if="intel.posts"><tr><th /><th v-for="p in posts" :key="p">{{ t.posts[p] }}</th></tr></thead><tbody>
          <tr v-for="u in UNITS.filter((x) => intel!.units![x] > 0)" :key="u"><th><Figure :unit="u" :color="inkOf(target.owner)" />{{ t.units[u] }}</th>
            <template v-if="intel.posts"><td v-for="p in posts" :key="p">{{ intel.posts[p][u] || '' }}</td></template><td v-else>{{ intel.units[u] }}</td></tr></tbody></table>
        <p v-if="intel.buildings" class="quiet"><template v-for="b in (['walls', 'gate', 'towers', 'traps', 'keep'] as const)" :key="b"><span v-if="intel.buildings[b]" class="tag">{{ t.buildings[b] }} {{ intel.buildings[b] }}</span></template></p>
      </template>
      <p v-else class="note">{{ t.ui.unknown }}</p>
      <p v-if="friend" class="note"><b>{{ t.ui.ally }}.</b> {{ person ? t.ui.sendMenHelp : t.ui.allyHelp }}</p>
      <p v-else-if="truce > 0" class="note">{{ t.ui.truceUntil(truce) }}</p>
      <template v-if="bases.length">
        <div class="stack">
          <button :disabled="scouting" @click="give({ type: 'scout', from: bestBase(), to: target.id })"><span>{{ scouting ? t.ui.scouting : t.ui.scout }}</span><Cost v-if="!scouting" :cost="SCOUT_COST" /></button>
          <button class="main" :disabled="!friend && truce > 0" @click="plan">{{ friend ? t.ui.sendMen : t.ui.marchHere }}</button>
        </div>
      </template>
      <p v-else class="quiet">{{ t.ui.noNeighbour }}</p>
      <template v-if="me.ally != null && !game.clans[me.ally]!.human && !friend && target.owner !== null">
        <button class="wide-button" :disabled="!help || rest > 0 || truce > 0" @click="give({ type: 'call', to: target.id })"><span>{{ t.ui.callStrike }}</span><Cost :cost="CALL_COST" /></button>
        <small class="quiet">{{ rest ? t.ui.callRest(rest) : help ? t.ui.strikeComes(count(help.units), help.moons) : t.errors.noHelp }}</small>
      </template>
      <template v-if="canSwear">
        <button class="wide-button" @click="give({ type: 'oath', clan: target.owner! })"><span>{{ person ? t.ui.offerOath : t.ui.oath }}</span><Cost v-if="!person" :cost="OATH_COST" /></button>
        <small class="quiet">{{ person ? t.ui.offerHelp : t.ui.oathHelp(Math.round(oathChance(game, ME, target.owner!) * 100)) }}</small>
      </template>
      <template v-if="target.owner !== null && truce <= 0 && !friend">
        <button class="wide-button" @click="give({ type: 'truce', clan: target.owner })"><span>{{ person ? t.ui.offerTruce : t.ui.truce }}</span><Cost v-if="!person" :cost="TRUCE_COST" /></button>
        <small class="quiet">{{ person ? t.ui.offerHelp : t.ui.truceChance(Math.round(truceChance(game, ME, target.owner) * 100)) }}</small>
      </template>
    </template>
  </section>
  <section v-else><h2>{{ me.name }}</h2><p>{{ t.ui.goal(FIEFS_TO_WIN) }}</p><p class="note">{{ t.ui.selectFief }}</p></section>

  <section v-if="me.offers?.length"><h3>{{ t.ui.offers }}</h3>
    <div v-for="o in me.offers" :key="`${o.from}-${o.pact}`" class="line"><span>{{ o.pact === 'truce' ? t.ui.log.offerTruce(clanName(o.from)) : t.ui.log.offerOath(clanName(o.from)) }}</span>
      <span class="row"><button class="small" @click="give({ type: 'answer', clan: o.from, pact: o.pact, accept: true })">{{ t.ui.accept }}</button><button class="small" @click="give({ type: 'answer', clan: o.from, pact: o.pact, accept: false })">{{ t.ui.refuse }}</button></span></div>
  </section>
  <section><h3>{{ t.ui.marches }}</h3>
    <p v-if="!marches.length" class="quiet">{{ t.ui.noMarches }}</p>
    <div v-for="m in marches" :key="m.id" class="line" :class="{ bad: m.clan !== ME && m.clan !== me.ally }">
      <span><b>{{ text(m) }}</b><br /><small><template v-if="m.clan === ME">{{ count(sumWings(m.wings)) ? `${count(sumWings(m.wings))} ${t.ui.army.toLowerCase()}` : t.ui.officers }}, </template><template v-else-if="m.clan === me.ally">{{ t.ui.ally }}, </template><template v-else>{{ t.ui.incoming }}, </template>{{ t.ui.arrives(m.left) }}</small></span>
      <button v-if="m.clan === ME && m.mission !== 'return'" class="small" @click="give({ type: 'recall', march: m.id })">{{ t.ui.recall }}</button>
    </div>
  </section>
  <section><h3>{{ t.ui.fiefs }}</h3>
    <button v-for="f in myFiefs" :key="f.id" class="line pick" @click="ui.target = f.id"><span>{{ place(f.id) }}</span><span class="quiet"><Icon name="army" />{{ men(f) }} <Icon name="people" />{{ f.people }}</span></button>
  </section>
</template>

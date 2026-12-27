<script setup lang="ts">
import { computed, reactive } from 'vue'
import { CARAVAN_LOAD, CARAVAN_MOONS, caravanLimit, caravanReturn, capacity, fiefsOf, HIRE_COST, officerLimit, postOfficers, ranking, score, TALENT_LEVELS, TALENT_TIERS, xpNeeded, type Attribute, type Officer, type Stores } from '../../engine'
import { crest, inkOf } from '../art/ink'
import Cost from '../Cost.vue'
import { fief, game, give, me, ME, myFiefs, place, t } from '../store'

const attributes: Attribute[] = ['war', 'command', 'rule', 'cunning']
const lord = computed(() => me.value.officers.find((o) => o.lord)!)
const where = (o: Officer): string => { const f = myFiefs.value.find((x) => postOfficers(x.posts).includes(o.id)); return f ? place(f.id) : t.value.ui.onRoad }
const goods = ['rice', 'wood', 'iron'] as const
const trade = reactive<{ give: keyof Stores; get: keyof Stores }>({ give: 'rice', get: 'iron' })
const nextTalent = computed(() => TALENT_LEVELS.find((l) => l > me.value.level))
const order = computed(() => [...ranking(game.value), ...game.value.clans.filter((c) => !c.alive).map((c) => c.id)])
</script>
<template>
  <section><header class="lord"><svg viewBox="-22 -22 44 44"><circle r="21" :fill="inkOf(ME)" /><g v-html="crest(ME)" /></svg><div><h2>{{ lord.name }}</h2><p class="quiet">{{ t.ways[me.way] }}, {{ where(lord) }}.</p></div></header>
    <div class="row"><b>{{ t.ui.levelN(me.level) }}</b><span class="quiet">{{ t.ui.xp }}: {{ me.level < 10 ? `${me.xp} / ${xpNeeded(me.level)}` : t.ui.max }}</span></div>
    <div class="bar"><i :style="{ width: `${me.level < 10 ? (100 * me.xp) / xpNeeded(me.level) : 100}%` }" /></div>
    <p v-if="me.points" class="note">{{ t.ui.points(me.points) }}</p>
    <div v-for="a in attributes" :key="a" class="work solo"><div><div class="row"><b>{{ t.attributes[a] }}</b><span class="row"><span class="pips ten"><i v-for="i in 10" :key="i" :class="{ full: i <= me.attributes[a] }" /></span><button v-if="me.points" class="small" :aria-label="`${t.attributes[a]} +1`" :disabled="me.attributes[a] >= 10" @click="give({ type: 'attribute', attribute: a })">+1</button></span></div><p class="quiet">{{ t.attributeHelp[a] }}</p></div></div>
  </section>
  <section><h3>{{ t.ui.talentsOwned }}</h3>
    <template v-if="me.talentChoices"><p class="note">{{ t.ui.chooseTalent }}</p>
      <button v-for="x in TALENT_TIERS[me.talents.length]" :key="x" class="choice" @click="give({ type: 'talent', talent: x })"><span><b>{{ t.talents[x] }}</b><small>{{ t.talentHelp[x] }}</small></span></button></template>
    <p v-for="x in me.talents" :key="x"><b>{{ t.talents[x] }}.</b> {{ t.talentHelp[x] }}</p>
    <p v-if="nextTalent && !me.talentChoices" class="quiet">{{ t.ui.nextTalent(nextTalent) }}</p>
  </section>
  <section><header class="row"><h3>{{ t.ui.officers }}</h3><span class="quiet">{{ t.ui.limit(me.officers.length, officerLimit(game, ME)) }}</span></header>
    <div v-for="o in me.officers" :key="o.id" class="line"><span><b>{{ o.name }}</b><template v-if="o.lord"> ({{ t.ui.you }})</template><br /><small class="quiet"><template v-if="!o.lord">{{ t.ui.skill }} {{ o.skill }}, </template><template v-if="o.trait">{{ t.traits[o.trait].toLowerCase() }}, </template>{{ t.ui.leads(capacity(me, o)) }}<template v-if="o.wounded">, {{ t.ui.wounded(o.wounded) }}</template></small></span><span class="quiet">{{ where(o) }}</span></div>
    <button class="wide-button" :disabled="!myFiefs.length || me.officers.length >= officerLimit(game, ME)" @click="give({ type: 'hire', fief: fief.id })"><span>{{ t.ui.hire }}</span><Cost :cost="HIRE_COST" /></button>
  </section>
  <section><header class="row"><h3>{{ t.ui.caravans }}</h3><span class="quiet">{{ t.ui.limit(me.caravans?.length ?? 0, caravanLimit(me)) }}</span></header>
    <p class="quiet">{{ t.ui.caravanHelp(CARAVAN_MOONS) }}</p>
    <p v-for="(c, i) in me.caravans" :key="i" class="note">{{ t.ui.caravanRoad(c.amount, t.ui[c.goods].toLowerCase(), c.left) }}</p>
    <label class="line"><span>{{ t.ui.caravanSend }}</span><select v-model="trade.give"><option v-for="k in goods" :key="k" :value="k" :disabled="k === trade.get">{{ CARAVAN_LOAD[k] }} {{ t.ui[k].toLowerCase() }}</option></select></label>
    <label class="line"><span>{{ t.ui.caravanGet }}</span><select v-model="trade.get"><option v-for="k in goods" :key="k" :value="k" :disabled="k === trade.give">{{ caravanReturn(me, k) }} {{ t.ui[k].toLowerCase() }}</option></select></label>
    <button class="wide-button" :disabled="(me.caravans?.length ?? 0) >= caravanLimit(me) || me.stores[trade.give] < CARAVAN_LOAD[trade.give]" @click="give({ type: 'caravan', ...trade })">{{ t.ui.caravanGo }}</button>
  </section>
  <section><h3>{{ t.ui.ranking }}</h3>
    <p class="note">{{ me.ally != null ? `${t.ui.ally}: ${game.clans[me.ally]!.name}.` : t.ui.noAllyYet }}</p>
    <table class="troops"><thead><tr><th /><th>{{ t.ui.fiefs }}</th><th>{{ t.ui.renown }}</th><th>{{ t.ui.score }}</th></tr></thead><tbody><tr v-for="id in order" :key="id" :class="{ faded: !game.clans[id]!.alive }"><th><svg class="mon" viewBox="-22 -22 44 44"><circle r="21" :fill="inkOf(id)" /><g v-html="crest(id)" /></svg>{{ game.clans[id]!.name }}</th>
      <template v-if="game.clans[id]!.alive"><td>{{ fiefsOf(game, id).length }}</td><td>{{ game.clans[id]!.renown }}</td><td>{{ score(game, id) }}</td></template><td v-else colspan="3">{{ t.ui.fallen }}</td></tr></tbody></table>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { BUILDINGS, buildCost, buildMoons, DEFENCES, income, labour, peopleLimit, trainCost, trainRoom, UNIT, UNITS, whyNotBuild, whyNotTrain, type Building, type Unit } from '../../engine'
import Cost from '../Cost.vue'
import Figure from '../Figure.vue'
import Icon from '../Icon.vue'
import { fief, game, give, me, men, myFiefs, place, t, ui } from '../store'

const works = BUILDINGS.filter((b) => !DEFENCES.includes(b))
const inc = computed(() => income(game.value, fief.value))
const why = (b: Building) => whyNotBuild(game.value, me.value, fief.value, b)
const whyTrain = (unit: Unit, count: number) => whyNotTrain(me.value, fief.value, { type: 'train', fief: fief.value.id, unit, count })
const lists = computed(() => [{ title: t.value.ui.works, items: works }, { title: t.value.ui.defences, items: DEFENCES }])
</script>
<template>
  <section>
    <div v-if="myFiefs.length > 1" class="chips"><button v-for="f in myFiefs" :key="f.id" :class="{ on: f.id === fief.id }" @click="ui.fief = f.id">{{ place(f.id) }}</button></div>
    <h2>{{ place(fief.id) }}</h2>
    <dl class="facts"><div><dt>{{ t.ui.people }}</dt><dd>{{ fief.people }}<small>/{{ peopleLimit(fief) }}</small></dd></div><div><dt>{{ t.ui.army }}</dt><dd>{{ men(fief) }}</dd></div>
      <div v-for="k in (['rice', 'wood', 'iron'] as const)" :key="k"><dt>{{ t.ui[k] }}</dt><dd>+{{ inc[k] }}</dd></div></dl>
    <p v-if="labour(fief) < 1" class="warn">{{ t.ui.labourLow(Math.round(labour(fief) * 100)) }}</p>
    <p v-if="fief.unrest" class="warn">{{ t.ui.unrest(fief.unrest) }}</p>
    <p v-if="fief.construction" class="note"><b>{{ t.buildings[fief.construction.building] }}.</b> {{ t.ui.building(fief.construction.left) }}</p>
    <label class="check"><input type="checkbox" :checked="fief.steward" @change="give({ type: 'steward', fief: fief.id, on: !fief.steward })" /> {{ t.ui.steward }}</label>
  </section>
  <section><h3>{{ t.ui.train }}</h3>
    <p class="quiet">{{ t.ui.room(trainRoom(fief, 'spear')) }}. {{ t.ui.drill }}: {{ Math.round(fief.drill) }}.</p>
    <p v-for="(x, i) in fief.training" :key="i" class="note">{{ t.ui.training }}: {{ x.count }} {{ t.units[x.unit].toLowerCase() }}, {{ t.ui.moons(x.left) }}</p>
    <div v-for="u in UNITS" :key="u" class="work"><Figure :unit="u" /><div><b>{{ t.units[u] }}</b><p class="quiet">{{ t.unitHelp[u] }}</p>
      <div class="row wrap"><span><Cost :cost="trainCost(me, u, 10)" /> <small class="quiet">/ 10, {{ t.ui.moons(UNIT[u].moons) }}</small></span>
        <span v-if="!whyTrain(u, 10)" class="row"><button v-for="n in [10, 20, 40]" :key="n" class="small" :disabled="!!whyTrain(u, n)" :aria-label="`${t.ui.recruit(n)} ${t.units[u]}`" @click="give({ type: 'train', fief: fief.id, unit: u, count: n })">+{{ n }}</button></span>
        <small v-else class="warn">{{ t.errors[whyTrain(u, 10)!] }}</small></div></div></div>
  </section>
  <section v-for="list in lists" :key="list.title"><h3>{{ list.title }}</h3>
    <div v-for="b in list.items" :key="b" class="work solo"><div><div class="row"><b>{{ t.buildings[b] }}</b><span class="pips" role="img" :aria-label="t.ui.level(fief.buildings[b])"><i v-for="i in 5" :key="i" :class="{ full: i <= fief.buildings[b], next: fief.construction?.building === b && i === fief.buildings[b] + 1 }" /></span></div>
      <p class="quiet">{{ t.buildingHelp[b] }}</p>
      <div v-if="why(b) !== 'maxLevel'" class="row wrap"><span><Cost :cost="buildCost(me, b, fief.buildings[b])" /> <small class="quiet"><Icon name="moon" />{{ buildMoons(b, fief.buildings[b]) }}</small></span>
        <button v-if="!why(b)" class="small" :aria-label="`${fief.buildings[b] ? t.ui.improve : t.ui.build} ${t.buildings[b]}`" @click="give({ type: 'build', fief: fief.id, building: b })">{{ fief.buildings[b] ? t.ui.improve : t.ui.build }}</button><small v-else class="quiet">{{ t.errors[why(b)!] }}</small></div>
      <small v-else class="quiet">{{ t.ui.max }}</small></div></div>
  </section>
</template>

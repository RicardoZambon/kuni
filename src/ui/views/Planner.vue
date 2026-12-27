<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  bestPlan, capacity, count, emptyWings, forecast, mapUnits, marchMoons, neighbours, noUnits, officerOf, postOfficers, sumPosts, sumWings, WIDTH, wingOfficers,
  type Unit, type Wing,
} from '../../engine'
import Allocator from '../Allocator.vue'
import { game, give, me, ME, place, t, ui } from '../store'

const to = computed(() => game.value.fiefs[ui.planning!.to]!)
const own = computed(() => to.value.owner === ME || (to.value.owner !== null && to.value.owner === me.value.ally))
const from = computed(() => game.value.fiefs[ui.planning!.from]!)
const bases = computed(() => neighbours(to.value.id).filter((n) => game.value.fiefs[n]!.owner === ME))
const mission = ref<'conquer' | 'raid' | 'move'>('conquer')
const wings = ref(emptyWings())
const wing = ref<Wing>('gate')
const reset = (): void => {
  wings.value = emptyWings()
  mission.value = own.value ? 'move' : mission.value === 'move' ? 'conquer' : mission.value
  wing.value = mission.value === 'conquer' ? 'gate' : 'fields'
}
watch([() => ui.planning!.from, () => ui.planning!.to, mission], reset, { immediate: true })
const columns = computed<Wing[]>(() => (mission.value === 'conquer' ? ['gate', 'wall', 'fields'] : ['fields']))
const have = computed(() => sumPosts(from.value.posts))
const total = computed(() => count(sumWings(wings.value)))
const stays = computed(() => count(have.value) - total.value)
const officers = computed(() => postOfficers(from.value.posts).map((id) => officerOf(me.value, id)!))
const going = computed(() => wingOfficers(wings.value))
const room = computed(() => going.value.reduce((n, id) => n + capacity(me.value, officerOf(me.value, id)!), 0))
const moons = computed(() => marchMoons(game.value, ME, from.value.id, to.value.id, sumWings(wings.value)))
const view = computed(() => (mission.value === 'move' || total.value === 0 ? null : forecast(game.value, ME, to.value.id, wings.value, from.value.drill, mission.value, 60)))
const groups = computed(() => ({ gate: wings.value.gate.units, wall: wings.value.wall.units, fields: wings.value.fields.units }))
const change = (u: Unit, n: number): void => { wings.value[wing.value].units[u] = n }
const wingOf = (id: number): Wing | '' => (['gate', 'wall', 'fields'] as Wing[]).find((w) => wings.value[w].officers.includes(id)) ?? ''
function assign(id: number, w: Wing | ''): void {
  for (const x of ['gate', 'wall', 'fields'] as Wing[]) wings.value[x].officers = wings.value[x].officers.filter((o) => o !== id)
  if (w) wings.value[w].officers.push(id)
}
/** The council takes the best leaders and leaves a guard at home. */
function council(): void {
  const fit = officers.value.filter((o) => !o.wounded).sort((a, b) => capacity(me.value, b) - capacity(me.value, a))
  // One officer is enough when they can lead three quarters of the men.
  const enough = fit[0] && capacity(me.value, fit[0]) >= 0.75 * count(have.value)
  const ids = fit.slice(0, enough ? 1 : 2).map((o) => o.id)
  const cap = ids.reduce((n, id) => n + capacity(me.value, officerOf(me.value, id)!), 0)
  const share = Math.min(0.75, cap / Math.max(1, count(have.value)))
  const units = mapUnits((u) => Math.floor(have.value[u] * (u === 'sapper' ? 1 : share)))
  while (count(units) > cap) { const u = (['spear', 'archer', 'samurai', 'cavalry', 'sapper'] as Unit[]).find((x) => units[x] > 0)!; units[u]-- }
  if (mission.value === 'conquer') {
    const best = bestPlan(game.value, ME, to.value.id, units, ids, from.value.drill, 40)
    if (best) wings.value = best.wings
    wing.value = (['gate', 'wall', 'fields'] as Wing[]).sort((a, b) => count(wings.value[b].units) - count(wings.value[a].units))[0]!
  } else {
    wings.value = emptyWings()
    wings.value.fields = { units: mission.value === 'raid' && units.cavalry >= 20 ? { ...noUnits(), cavalry: units.cavalry } : units, officers: ids.slice(0, 1) }
  }
}
async function send(): Promise<void> {
  if (await give({ type: 'march', from: from.value.id, to: to.value.id, mission: mission.value, wings: JSON.parse(JSON.stringify(wings.value)) })) ui.planning = null
}
</script>
<template>
  <section>
    <header class="row"><h2>{{ t.ui.missions[mission] }}: {{ place(to.id) }}</h2><button class="plain" :aria-label="t.ui.close" @click="ui.planning = null">✕</button></header>
    <div v-if="!own" class="tabs"><button v-for="m in (['conquer', 'raid'] as const)" :key="m" :class="{ on: mission === m }" @click="mission = m">{{ t.ui.missions[m] }}</button></div>
    <p class="quiet">{{ t.ui.missionHelp[mission] }}</p>
    <label v-if="bases.length > 1" class="inline">{{ t.ui.from }} <select v-model.number="ui.planning!.from"><option v-for="b in bases" :key="b" :value="b">{{ place(b) }}</option></select></label>
    <p v-else>{{ t.ui.from }} <b>{{ place(from.id) }}</b></p>
    <div class="row wrap"><button class="small" :disabled="mission === 'conquer' && !me.intel[to.id]" @click="council">{{ t.ui.plan }}</button><button class="small" @click="reset">{{ t.ui.none }}</button></div>
  </section>
  <section>
    <Allocator v-if="count(have)" :have="have" :groups="groups" :order="columns" :names="{ gate: t.posts.gate, wall: t.posts.wall, fields: mission === 'move' ? t.ui.goes : t.posts.fields }" :selected="wing" :limits="WIDTH" @select="wing = $event" @change="change" />
    <p v-else class="quiet">{{ t.ui.noMen }}</p>
  </section>
  <section><h3>{{ t.ui.leader }}</h3>
    <p v-if="!officers.length" class="warn">{{ t.ui.noOfficers }}</p>
    <label v-for="o in officers" :key="o.id" class="line"><span>{{ o.name }}<br /><small class="quiet">{{ o.wounded ? t.ui.wounded(o.wounded) : t.ui.leads(capacity(me, o)) }}</small></span>
      <select :value="wingOf(o.id)" :disabled="o.wounded > 0" @change="assign(o.id, ($event.target as HTMLSelectElement).value as Wing | '')"><option value="">{{ t.ui.stays }}</option><option v-for="w in columns" :key="w" :value="w">{{ mission === 'move' ? t.ui.goes : t.posts[w] }}</option></select></label>
  </section>
  <section class="verdict">
    <template v-if="mission !== 'move'">
      <h3>{{ t.ui.council }}</h3>
      <template v-if="view"><p class="big-number" :class="{ good: view.chance >= 0.65, bad: view.chance < 0.35 }">{{ t.ui.chance(view.chance * 100) }}</p>
        <p>{{ t.ui.chanceText(Math.round(view.chance * 100), Math.round(view.losses * 100)) }} <span v-if="view.age > 4" class="warn">{{ t.ui.oldReport }}</span><span v-else-if="view.tier === 1" class="warn">{{ t.ui.roughReport }}</span></p></template>
      <p v-else-if="!me.intel[to.id]" class="warn">{{ t.ui.noReport }}</p>
      <p v-if="total" :class="{ warn: total > room }">{{ t.ui.capacity(total, room) }}</p>
    </template>
    <p v-if="total || going.length"><span v-if="moons">{{ t.ui.takes(moons) }}</span> <span :class="{ warn: stays < 50 }">{{ stays < 50 ? t.ui.leftWeak(stays) : t.ui.leftBehind(stays) }}</span></p>
    <button class="main wide-button" :disabled="mission === 'move' ? total + going.length === 0 : total < 10 || !going.length || total > room" @click="send">{{ t.ui.send }}</button>
  </section>
</template>

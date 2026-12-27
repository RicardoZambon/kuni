<script setup lang="ts" generic="G extends string">
import { computed } from 'vue'
import { count, UNITS, type Unit, type Units } from '../engine'
import Figure from './Figure.vue'
import { t } from './store'

/** Shares men between groups. What is not in a group stays in `rest`. */
const props = defineProps<{ have: Units; groups: Record<G, Units>; order: readonly G[]; names: Record<G, string>; selected: G; limits?: Partial<Record<G, number>> }>()
const emit = defineEmits<{ select: [G]; change: [Unit, number] }>()
const rest = (u: Unit): number => props.have[u] - props.order.reduce((n, g) => n + props.groups[g][u], 0)
const shown = computed(() => UNITS.filter((u) => props.have[u] > 0))
const now = (u: Unit): number => props.groups[props.selected][u]
const set = (u: Unit, n: number): void => emit('change', u, Math.max(0, Math.min(now(u) + rest(u), Math.round(n))))
</script>
<template>
  <div>
    <div v-if="order.length > 1" class="tabs" role="tablist">
      <button v-for="g in order" :key="g" role="tab" :aria-selected="g === selected" :class="{ on: g === selected }" @click="emit('select', g)">{{ names[g] }}<b>{{ count(groups[g]) }}</b></button>
    </div>
    <p v-if="limits?.[selected] && count(groups[selected]) > limits[selected]!" class="warn">{{ t.ui.crowded(limits[selected]!) }}</p>
    <div v-for="u in shown" :key="u" class="share">
      <Figure :unit="u" />
      <div>
        <div class="row"><span>{{ t.units[u] }}</span><span class="quiet">{{ now(u) }} / {{ now(u) + rest(u) }}</span></div>
        <div class="slide">
          <button class="step" :aria-label="`${t.units[u]} −5`" :disabled="now(u) === 0" @click="set(u, now(u) - 5)">−</button>
          <input type="range" min="0" :max="Math.max(1, now(u) + rest(u))" :value="now(u)" :disabled="now(u) + rest(u) === 0" :aria-label="t.units[u]" @change="set(u, Number(($event.target as HTMLInputElement).value))" />
          <button class="step" :aria-label="`${t.units[u]} +5`" :disabled="rest(u) === 0" @click="set(u, now(u) + 5)">+</button>
        </div>
      </div>
    </div>
  </div>
</template>

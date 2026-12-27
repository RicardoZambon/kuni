<script setup lang="ts">
import { computed } from 'vue'
import { count, UNITS, type BattleReport, type Factor } from '../../engine'
import { inkOf } from '../art/ink'
import Figure from '../Figure.vue'
import { clanName, ME, t } from '../store'

const props = defineProps<{ report: BattleReport }>()
const iAttack = computed(() => props.report.attacker === ME)
const iWon = computed(() => iAttack.value === props.report.won)
const attackerInk = computed(() => inkOf(props.report.attacker ?? -1)), defenderInk = computed(() => inkOf(props.report.defender))
const attacker = computed(() => clanName(props.report.attacker)), defender = computed(() => (props.report.defender === null ? t.value.ui.free : clanName(props.report.defender)))
const reasons = computed(() => props.report.reasons.filter((r) => t.value.factors[r.key][r.edge > 0 ? 0 : 1]).slice(0, 5))
const widest = computed(() => Math.max(0.3, ...reasons.value.map((r) => Math.abs(r.edge))))
/** The strongest reason against the side of the player gives the advice. */
const advice = computed(() => {
  if (iWon.value) return ''
  const against = reasons.value.find((r) => (r.edge > 0) !== iAttack.value)
  return against ? t.value.advice[against.key][iAttack.value ? 0 : 1] : ''
})
const text = (r: Factor): string => t.value.factors[r.key][r.edge > 0 ? 0 : 1]
</script>
<template>
  <div class="battle">
    <p class="result" :class="{ lost: !iWon }"><span class="seal large" :class="{ lost: !iWon }">{{ iWon ? t.ui.victory : t.ui.defeat }}</span> {{ t.ui.wonBy(report.won ? attacker : defender) }}</p>
    <h3>{{ t.ui.why }}</h3>
    <ol class="reasons"><li v-for="r in reasons" :key="r.key"><span>{{ text(r) }}</span><span class="scale" :title="t.ui.helped(r.edge > 0 ? attacker : defender)"><i :style="{ width: `${(48 * Math.abs(r.edge)) / widest}%`, [r.edge > 0 ? 'right' : 'left']: '50%', background: r.edge > 0 ? attackerInk : defenderInk }" /></span></li></ol>
    <p class="row legend"><span><i :style="{ background: attackerInk }" />{{ t.ui.attacker }}: {{ attacker }}<template v-if="report.attackLeader">, {{ report.attackLeader }}</template></span><span><i :style="{ background: defenderInk }" />{{ t.ui.defender }}: {{ defender }}<template v-if="report.defenceLeader">, {{ report.defenceLeader }}</template></span></p>
    <p v-if="advice" class="note"><b>{{ t.ui.whatNow }}.</b> {{ advice }}</p>
    <div v-for="(f, i) in report.fronts" :key="i" class="front">
      <h3>{{ t.posts[f.front] }}</h3><p class="quiet">{{ t.ui.wonBy(f.winner === 'attacker' ? t.ui.attacker : t.ui.defender) }} <template v-if="f.breached">{{ t.ui.broke }}</template> <template v-if="!count(f.defenders)">{{ t.ui.nobodyFought }}</template></p>
      <div class="two"><div v-for="side in ([['attackers', 'attackersLost', attackerInk, t.ui.attacker], ['defenders', 'defendersLost', defenderInk, t.ui.defender]] as const)" :key="side[0]">
        <div class="row"><b>{{ side[3] }} {{ count(f[side[0]]) }}</b><span class="warn">−{{ count(f[side[1]]) }}</span></div><div class="bar"><i :style="{ width: `${100 - (100 * count(f[side[1]])) / Math.max(1, count(f[side[0]]))}%`, background: side[2] }" /></div>
        <p class="tags"><span v-for="u in UNITS.filter((x) => f[side[0]][x] > 0)" :key="u" class="tag" :title="t.units[u]"><Figure :unit="u" :color="side[2]" />{{ f[side[0]][u] }} <em v-if="f[side[1]][u]">−{{ f[side[1]][u] }}</em></span></p></div></div>
    </div>
    <p v-if="report.loot.rice + report.loot.wood + report.loot.iron"><b>{{ t.ui.loot }}:</b> {{ report.loot.rice }} {{ t.ui.rice.toLowerCase() }}, {{ report.loot.wood }} {{ t.ui.wood.toLowerCase() }}, {{ report.loot.iron }} {{ t.ui.iron.toLowerCase() }}</p>
  </div>
</template>

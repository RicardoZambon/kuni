<script setup lang="ts">
import type { Stores } from '../engine'
import Icon from './Icon.vue'
import { me, t } from './store'
defineProps<{ cost: Stores }>()
const keys = ['rice', 'wood', 'iron'] as const
</script>
<template>
  <span class="cost"><template v-for="k in keys" :key="k"><span v-if="cost[k]" :class="{ short: me.stores[k] < cost[k] }" :title="t.ui[k]"><Icon :name="k" />{{ cost[k] }}</span></template></span>
</template>

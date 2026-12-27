<script setup lang="ts">
import type { Unit } from '../engine'
import { figure } from './art/posts'
withDefaults(defineProps<{ unit: Unit; color?: string }>(), { color: '#1f4f8c' })
</script>
<template><svg class="figure" viewBox="-20 -42 42 46" aria-hidden="true" v-html="figure(unit, color)" /></template>

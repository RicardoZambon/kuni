<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { t } from './store'
const props = defineProps<{ title: string; must?: boolean; wide?: boolean }>()
const emit = defineEmits<{ close: [] }>()
const box = ref<HTMLElement>()
onMounted(() => box.value?.focus())
const leave = (): void => { if (!props.must) emit('close') }
</script>
<template>
  <div class="veil" @click.self="leave" @keydown.esc="leave">
    <section ref="box" class="modal paper" :class="{ wide }" role="dialog" aria-modal="true" :aria-label="title" tabindex="-1">
      <header class="row"><h2>{{ title }}</h2><button v-if="!must" class="plain" :aria-label="t.ui.close" @click="emit('close')">✕</button></header>
      <slot />
    </section>
  </div>
</template>

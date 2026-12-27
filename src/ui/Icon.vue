<script setup lang="ts">
defineProps<{ name: 'rice' | 'wood' | 'iron' | 'people' | 'army' | 'moon' | 'map' | 'fief' | 'defence' | 'clan' | 'reports' | 'menu' | 'renown' }>()
const art: Record<string, string> = {
  rice: '<path d="M5 9h14l1.500 5L19 20H5l-1.500-6Z" fill="#e0b64a"/><path d="M8 9v11M16 9v11M9 9q-3-3 0-5h6q3 2 0 5" fill="none"/>',
  wood: '<path d="M8 7h11v10H8" fill="#a97b48"/><ellipse cx="8" cy="12" rx="3.500" ry="5" fill="#dcb986"/><path d="M8 10.500v3" fill="none"/>',
  iron: '<path d="M4 18l3-8h10l3 8Z" fill="#8796a3"/><path d="M7 10l2-3h6l2 3" fill="#aebac3"/>',
  people: '<circle cx="12" cy="8" r="3.500" fill="#e6ebea"/><path d="M5 20q1-8 7-8t7 8Z" fill="#5b93a7"/>',
  army: '<path d="M4 15Q4 6 12 5q8 1 8 10-4-2-8-2t-8 2Z" fill="#1d4373"/><path d="M9 6Q6 3 7 1M15 6q3-3 2-5" fill="none" stroke="#d7ab3a" stroke-width="2"/><path d="M6 18q6-3 12 0" fill="none"/>',
  renown: '<path d="M6 21V3h12v13q-6-4-10 0" fill="#c02d4c"/>',
  moon: '<path d="M15 3a9 9 0 1 0 6 13A8 8 0 0 1 15 3Z" fill="#e0b64a"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2Z" fill="none"/><path d="M9 4v14M15 6v14" fill="none"/>',
  fief: '<path d="M3 10q4-1 5-5h8q1 4 5 5Z" fill="currentColor"/><path d="M6 10v9h12v-9M10 19v-5h4v5" fill="none"/>',
  defence: '<path d="M4 20V9h3V6h3v3h4V6h3v3h3v11Z" fill="none"/><path d="M10 20v-5h4v5" fill="none"/>',
  clan: '<path d="M6 22V3M6 3h12v12q-6-4-12 0" fill="none"/><circle cx="12" cy="8" r="2" fill="currentColor"/>',
  reports: '<path d="M5 4l14 16M19 4L5 20M4 16l4 4M20 16l-4 4" fill="none"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16" fill="none"/>',
}
</script>
<template><svg class="icon" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round" v-html="art[name]" /></template>

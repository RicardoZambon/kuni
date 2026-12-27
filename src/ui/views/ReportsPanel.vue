<script setup lang="ts">
import { seasonOf } from '../../engine'
import { ME, myReports, openBattle, place, t, ui } from '../store'
const won = (r: { attacker: number | null; won: boolean }): boolean => (r.attacker === ME) === r.won
</script>
<template>
  <section><h2>{{ t.ui.reports }}</h2><p v-if="!myReports.length" class="quiet">{{ t.ui.noReports }}</p>
    <button v-for="r in myReports" :key="r.id" class="line pick" @click="openBattle(r.id)"><span><b>{{ r.mission === 'raid' ? t.ui.raidAt(place(r.fief)) : t.ui.battleAt(place(r.fief)) }}</b><br /><small class="quiet">{{ t.ui.moonOf(r.moon, Math.floor((r.moon - 1) / 12) + 1) }}, {{ t.seasons[seasonOf(r.moon)].toLowerCase() }}</small></span>
      <span class="seal" :class="{ lost: !won(r), unread: r.id > ui.read }">{{ won(r) ? t.ui.victory : t.ui.defeat }}</span></button>
  </section>
</template>

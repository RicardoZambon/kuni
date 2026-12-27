<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { newGame, type Difficulty, type Way } from '../../engine'
import { begin, hasSave, importFile, load, t, ui } from '../store'
import { drawTown } from '../art/town'

const form = reactive({ lordName: 'Tsubame Aki', clanName: 'Tsubame', way: 'blade' as Way, difficulty: 'even' as Difficulty, tutorial: !hasSave() })
const setting = ref(false)
const saved = hasSave()
const ways: Way[] = ['blade', 'stone', 'field', 'shadow', 'tide'], levels: Difficulty[] = ['calm', 'even', 'harsh']
const scene = computed(() => {
  const g = newGame({ seed: 8, difficulty: 'even', tutorial: false, clanName: '', lordName: '', way: 'blade' })
  const f = g.fiefs[1]!
  Object.assign(f.buildings, { keep: 4, paddies: 4, lumber: 3, mine: 3, village: 4, dojo: 3, stables: 2, shinobi: 2, walls: 3, gate: 3, towers: 2, traps: 0 })
  return drawTown(g, f)
})
function start(): void {
  begin({ ...form, lordName: form.lordName.trim() || 'Tsubame Aki', clanName: form.clanName.trim() || 'Tsubame', seed: Math.floor(Math.random() * 2 ** 31) })
}
function pickFile(e: Event): void { const f = (e.target as HTMLInputElement).files?.[0]; if (f) void importFile(f) }
</script>
<template>
  <div class="start">
    <div class="stage" v-html="scene" />
    <main class="start-card paper">
      <div class="title"><div class="cartouche big" aria-hidden="true" lang="ja">国<small>くに</small></div><div><h1>Kuni</h1><p>{{ t.ui.subtitle }}</p></div></div>
      <template v-if="!setting">
        <button v-if="saved" class="main" @click="load">{{ t.ui.continue }}</button>
        <button :class="saved ? '' : 'main'" @click="setting = true">{{ t.ui.newGame }}</button>
        <label class="button">{{ t.ui.load }}<input type="file" accept=".json,application/json" hidden @change="pickFile" /></label>
        <div class="tabs" :aria-label="t.ui.language"><button :class="{ on: ui.lang === 'pt' }" @click="ui.lang = 'pt'">Português</button><button :class="{ on: ui.lang === 'en' }" @click="ui.lang = 'en'">English</button></div>
      </template>
      <form v-else @submit.prevent="start">
        <div class="two"><label>{{ t.ui.lordName }}<input v-model="form.lordName" maxlength="24" /></label><label>{{ t.ui.clanName }}<input v-model="form.clanName" maxlength="14" /></label></div>
        <fieldset><legend>{{ t.ui.way }}</legend>
          <label v-for="w in ways" :key="w" class="choice" :class="{ on: form.way === w }"><input v-model="form.way" type="radio" :value="w" /><span><b>{{ t.ways[w] }}</b><small>{{ t.wayHelp[w] }}</small></span></label>
        </fieldset>
        <fieldset><legend>{{ t.ui.difficulty }}</legend>
          <div class="tabs"><button v-for="d in levels" :key="d" type="button" :class="{ on: form.difficulty === d }" @click="form.difficulty = d">{{ t.difficulty[d] }}</button></div>
          <small>{{ t.difficultyHelp[form.difficulty] }}</small>
        </fieldset>
        <label class="check"><input v-model="form.tutorial" type="checkbox" /> {{ t.ui.guideOn }}</label>
        <p v-if="saved" class="warn">{{ t.ui.overwrite }}</p>
        <div class="row"><button type="button" @click="setting = false">{{ t.ui.back }}</button><button class="main">{{ t.ui.begin }}</button></div>
      </form>
    </main>
  </div>
</template>

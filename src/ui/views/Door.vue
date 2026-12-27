<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import type { Way } from '../../engine'
import { cover } from '../art/cover'
import { chooseSeat, enterWith, net, openPage, playAlone } from '../net'
import { t, ui } from '../store'

const scene = cover()
const ways: Way[] = ['blade', 'stone', 'field', 'shadow', 'tide']
const form = reactive({ lordName: '', clanName: '', way: 'blade' as Way })
const key = ref('')
const world = computed(() => net.state?.world)
const ready = computed(() => !!net.state?.seat.clanName)
watch(() => net.state?.seat, (s, old) => { if (s?.clanName && !old) Object.assign(form, { clanName: s.clanName, lordName: s.lordName, way: s.way }) }, { immediate: true })
</script>
<template>
  <div class="start">
    <div class="stage" v-html="scene" />
    <main class="start-card paper">
      <div class="title"><div class="cartouche big" aria-hidden="true" lang="ja">国<small>くに</small></div><div><h1>Kuni</h1><p>{{ world?.name ?? t.ui.subtitle }}</p></div></div>
      <p v-if="net.page === 'loading'" role="status">{{ net.offline ? t.net.offline : t.net.loading }}</p>
      <template v-else-if="net.page === 'closed' || net.page === 'lost'">
        <h2>{{ net.page === 'lost' ? t.net.lost : t.net.closed }}</h2><p>{{ net.page === 'lost' ? t.net.lostHelp : t.net.closedHelp }}</p>
        <form @submit.prevent="enterWith(key)"><label>{{ t.net.key }}<input v-model="key" type="password" autocomplete="current-password" required /></label><button class="main">{{ t.net.enter }}</button></form>
        <button v-if="net.page === 'lost'" @click="openPage">{{ t.net.retry }}</button><button @click="playAlone">{{ t.net.alone }}</button>
      </template>
      <template v-else-if="world">
        <p v-if="ready" class="note" role="status">{{ world.started ? t.net.nextEra : t.net.waiting }}</p>
        <form @submit.prevent="chooseSeat(form)">
          <h2>{{ t.net.room }}</h2>
          <div class="two"><label>{{ t.ui.lordName }}<input v-model="form.lordName" required maxlength="24" /></label><label>{{ t.ui.clanName }}<input v-model="form.clanName" required maxlength="14" /></label></div>
          <fieldset><legend>{{ t.ui.way }}</legend>
            <label v-for="w in ways" :key="w" class="choice" :class="{ on: form.way === w }"><input v-model="form.way" type="radio" :value="w" /><span><b>{{ t.ways[w] }}</b><small>{{ t.wayHelp[w] }}</small></span></label></fieldset>
          <button :class="{ main: !ready }">{{ ready ? t.net.change : t.net.save }}</button>
        </form>
        <template v-if="world.people.length"><h3>{{ t.net.people }}</h3><ul class="plain-list"><li v-for="p in world.people" :key="p.clanName"><b>{{ p.clanName }}</b>, {{ p.lordName }}<span v-if="p.you" class="quiet"> ({{ t.net.you }})</span></li></ul></template>
        <template v-if="world.eras.length"><h3>{{ t.net.eras }}</h3><ul class="plain-list"><li v-for="e in world.eras" :key="e.era">{{ t.net.eraLine(e.era, e.winner) }}</li></ul></template>
      </template>
      <div class="tabs" :aria-label="t.ui.language"><button :class="{ on: ui.lang === 'pt' }" @click="ui.lang = 'pt'">Português</button><button :class="{ on: ui.lang === 'en' }" @click="ui.lang = 'en'">English</button></div>
    </main>
  </div>
</template>

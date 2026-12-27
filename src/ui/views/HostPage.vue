<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { Difficulty } from '../../engine'
import type { HostWorld } from '../../../server/protocol'
import { cover } from '../art/cover'
import Modal from '../Modal.vue'
import { clockText, host, net } from '../net'
import { say, t, ui } from '../store'

const scene = cover(), levels: Difficulty[] = ['calm', 'even', 'harsh']
const form = reactive({ name: '', seats: 3, moonMinutes: 120, awayMoons: 6, catchUp: 3, difficulty: 'even' as Difficulty })
const making = ref(false), ask = ref<{ text: string; run: () => void } | null>(null)
const running = (w: HostWorld): boolean => w.moon !== null && !w.over
async function create(): Promise<void> { if (await host('world', { ...form })) { making.value = false; form.name = '' } }
/** The clipboard of the browser needs HTTPS. In a home network, the old way still works. */
async function copy(seat: number, e: Event): Promise<void> {
  const box = (e.currentTarget as HTMLElement).parentElement!.querySelector('input')!
  box.select()
  try { await navigator.clipboard.writeText(net.links[seat]!) } catch { document.execCommand('copy') }
  say(t.value.net.copied)
}
</script>
<template>
  <div class="start">
    <div class="stage" v-html="scene" />
    <main class="start-card broad paper">
      <div class="title"><div class="cartouche big" aria-hidden="true" lang="ja">国<small>くに</small></div><div><h1>Kuni</h1><p>{{ t.net.host }}</p></div></div>
      <p>{{ t.net.hostHelp }}</p>
      <form v-if="making || !net.worlds.length" @submit.prevent="create">
        <label>{{ t.net.worldName }}<input v-model="form.name" required maxlength="30" /></label>
        <div class="two">
          <label>{{ t.net.seats }}<select v-model.number="form.seats"><option v-for="n in 6" :key="n">{{ n }}</option></select></label>
          <label>{{ t.net.moonLength }}<input v-model.number="form.moonMinutes" required inputmode="decimal" /></label>
          <label>{{ t.net.awayMoons }}<input v-model.number="form.awayMoons" required inputmode="numeric" /></label>
          <label>{{ t.net.catchUp }}<input v-model.number="form.catchUp" required inputmode="numeric" /></label></div>
        <fieldset><legend>{{ t.ui.difficulty }}</legend><div class="tabs"><button v-for="d in levels" :key="d" type="button" :class="{ on: form.difficulty === d }" @click="form.difficulty = d">{{ t.difficulty[d] }}</button></div><small>{{ t.difficultyHelp[form.difficulty] }}</small></fieldset>
        <div class="row"><button v-if="net.worlds.length" type="button" @click="making = false">{{ t.ui.back }}</button><button class="main">{{ t.net.newWorld }}</button></div>
      </form>
      <button v-else @click="making = true">{{ t.net.newWorld }}</button>

      <section v-for="w in net.worlds" :key="w.id" class="world">
        <header class="row"><h2>{{ w.name }}</h2><span class="quiet">{{ w.moon === null ? t.net.notStarted : w.over ? t.net.over : t.net.status(w.era, w.moon) }}<template v-if="w.paused">, {{ t.net.paused.toLowerCase() }}</template><template v-else-if="w.leftMs !== null">, {{ clockText(w.leftMs) }}</template></span></header>
        <p v-if="w.seats.some((s) => net.links[s.id])" class="note">{{ t.net.links }}</p>
        <div>
          <div v-for="s in w.seats" :key="s.id" class="invite">
            <span><template v-if="s.clanName"><b>{{ s.clanName }}</b>, {{ s.lordName }}{{ ' ' }}<small v-if="s.days !== null" class="quiet">{{ t.net.lastVisit(s.days) }}</small></template><span v-else class="quiet">{{ t.net.free }}</span></span>
            <button class="small" @click="ask = { text: t.net.newLinkAsk, run: () => host('link', { seat: s.id }) }">{{ t.net.newLink }}</button>
            <span v-if="net.links[s.id]" class="key"><input :value="net.links[s.id]" readonly :aria-label="t.net.links" /><button class="small main" @click="copy(s.id, $event)">{{ t.net.copy }}</button></span>
          </div></div>
        <div class="row wrap">
          <button v-if="!running(w)" class="main" :disabled="!w.seats.some((s) => s.clanName)" @click="host('start', { world: w.id })">{{ t.net.start }}</button>
          <button v-else @click="host('pause', { world: w.id, paused: !w.paused })">{{ w.paused ? t.net.resume : t.net.pause }}</button>
          <button v-if="w.seats.length < 6" @click="host('seat', { world: w.id })">{{ t.net.addSeat }}</button>
          <button @click="ask = { text: t.net.removeAsk, run: () => host('remove', { world: w.id }) }">{{ t.net.remove }}</button></div>
        <small v-if="!running(w)" class="quiet">{{ t.net.startHelp }}</small>
      </section>
      <div class="tabs" :aria-label="t.ui.language"><button :class="{ on: ui.lang === 'pt' }" @click="ui.lang = 'pt'">Português</button><button :class="{ on: ui.lang === 'en' }" @click="ui.lang = 'en'">English</button></div>
    </main>
    <Modal v-if="ask" :title="t.net.host" @close="ask = null"><p>{{ ask.text }}</p><div class="row"><button @click="ask = null">{{ t.net.no }}</button><button class="main" @click="ask.run(); ask = null">{{ t.net.yes }}</button></div></Modal>
  </div>
</template>

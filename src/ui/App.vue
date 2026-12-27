<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { armySize, clanIncome, EVENTS, PLACES, POSTS, seasonOf, upkeep, yearOf, type Post } from '../engine'
import { drawMap } from './art/map'
import { drawPosts, type Stand } from './art/posts'
import { drawTown } from './art/town'
import { crest, inkOf } from './art/ink'
import Cost from './Cost.vue'
import Icon from './Icon.vue'
import Modal from './Modal.vue'
import { closeBattle, exportFile, fief, game, give, guideTarget, importFile, me, ME, myFiefs, newsText, openBattle, passMoon, place, t, tip, ui, type View } from './store'
import BattleReport from './views/BattleReport.vue'
import ClanPanel from './views/ClanPanel.vue'
import DefencePanel from './views/DefencePanel.vue'
import FiefPanel from './views/FiefPanel.vue'
import MapPanel from './views/MapPanel.vue'
import Planner from './views/Planner.vue'
import ReportsPanel from './views/ReportsPanel.vue'
import { leaveServer, left, net, newsRead } from './net'
import Door from './views/Door.vue'
import HostPage from './views/HostPage.vue'
import StartScreen from './views/StartScreen.vue'

const views: View[] = ['map', 'fief', 'defence', 'clan', 'reports']
const post = ref<Post>('gate'), stage = ref<HTMLElement>(), panel = ref<HTMLElement>()
const season = computed(() => seasonOf(game.value.moon))
/** A clan without land has no town to show. */
const onLand = computed(() => myFiefs.value.length > 0 && (ui.view === 'fief' || ui.view === 'defence'))
const scene = computed(() => {
  const g = game.value
  if (!onLand.value) return drawMap(g, ME, ui.planning?.to ?? ui.target, t.value.ui.free)
  if (ui.view === 'fief') return drawTown(g, fief.value)
  const stands = Object.fromEntries(POSTS.map((p) => [p, { units: fief.value.posts[p].units, officers: fief.value.posts[p].officers.length }])) as Record<Post, Stand>
    return drawPosts(stands, fief.value.buildings, season.value, ME, post.value, t.value.posts)
})
const gain = computed(() => { const i = clanIncome(game.value, ME); return { rice: i.rice - upkeep(game.value, ME), wood: i.wood, iron: i.iron } })
const battle = computed(() => game.value.reports.find((r) => r.id === ui.battle))
const event = computed(() => (me.value.event ? { ...me.value.event, words: t.value.events[me.value.event.key], options: EVENTS[me.value.event.key] } : null))
const sign = (n: number): string => (n < 0 ? `−${-n}` : `+${n}`)
const unread = computed(() => game.value.reports.some((r) => (r.attacker === ME || r.defender === ME) && r.id > ui.read))

function tap(e: Event): void {
  const spot = (e.target as Element).closest<SVGElement>('[data-fief],[data-post]')
  if (!spot) return
  if (spot.dataset.fief) { ui.target = Number(spot.dataset.fief); ui.planning = null; ui.view = 'map' }
  if (spot.dataset.post) post.value = spot.dataset.post as Post
}
/** On a phone the map is wider than the screen, so it moves to the chosen fief. */
async function center(): Promise<void> {
  await nextTick()
  const box = stage.value
  if (!box || onLand.value || box.scrollWidth <= box.clientWidth) return
  const at = PLACES[ui.planning?.to ?? ui.target ?? fief.value.id]!
  box.scrollTo({ left: (at.x / 1000) * box.scrollWidth - box.clientWidth / 2, top: (at.y / 700) * box.scrollHeight - box.clientHeight / 2, behavior: 'smooth' })
}
watch(() => [ui.game === null, ui.view, ui.target], center, { immediate: true })
watch(() => [ui.view, ui.target, ui.planning, ui.fief], () => panel.value?.scrollTo({ top: 0 }))
function pickFile(e: Event): void { const f = (e.target as HTMLInputElement).files?.[0]; if (f) void importFile(f) }
</script>
<template>
  <HostPage v-if="net.page === 'host'" />
  <Door v-else-if="net.page !== 'none' && net.page !== 'play'" />
  <StartScreen v-else-if="!ui.game" />
  <div v-else class="game" :class="season">
    <header class="top">
      <button class="house" @click="ui.view = 'clan'"><svg viewBox="-22 -22 44 44"><circle r="21" :fill="inkOf(ME)" stroke="#fff" /><g v-html="crest(ME)" /></svg><span>{{ me.name }}</span></button>
      <div class="when" :title="t.seasonHelp[season]"><b>{{ t.seasons[season] }}</b><small>{{ t.ui.moonOf(Math.min(60, game.moon), yearOf(Math.min(60, game.moon))) }}</small></div>
      <dl class="stores"><div v-for="k in (['rice', 'wood', 'iron'] as const)" :key="k" :class="{ low: k === 'rice' && gain.rice < 0 }" :title="t.ui[k]"><dt><Icon :name="k" /><span class="sr">{{ t.ui[k] }}</span></dt><dd>{{ me.stores[k] }}<small>{{ sign(gain[k]) }}</small></dd></div>
        <div :title="t.ui.army"><dt><Icon name="army" /><span class="sr">{{ t.ui.army }}</span></dt><dd>{{ armySize(game, ME) }}</dd></div></dl>
      <button class="menu-button" :aria-label="t.ui.menu" @click="ui.menu = true"><Icon name="menu" /></button>
    </header>

    <div ref="stage" class="stage" :class="{ wide: !onLand }" @click="tap" @keydown.enter="tap">
      <div :key="`${onLand ? ui.view : 'map'}-${season}`" class="sheet" v-html="scene" />
    </div>
    <div class="cartouche" lang="ja" aria-hidden="true">{{ onLand ? PLACES[fief.id]!.kanji : '秋津島' }}<small>{{ { spring: '春', summer: '夏', autumn: '秋', winter: '冬' }[season] }}</small></div>

    <aside ref="panel" class="panel paper">
      <section v-if="tip" class="guide" :class="{ danger: tip.danger !== undefined }"><h3>{{ tip.title }}</h3><p>{{ tip.text }}</p><button v-if="tip.danger !== undefined" @click="ui.fief = tip.danger; ui.view = 'defence'">{{ t.ui.defence }}</button><button v-if="ui.guide >= 0" class="plain" @click="ui.guide = -1">{{ ui.guide === t.guide.length - 1 ? t.ui.nextTip : t.ui.skipGuide }}</button></section>
      <section v-if="net.offline" class="alarm">{{ t.net.offline }}</section>
      <section v-if="me.hungry" class="alarm">{{ t.ui.hungry }}</section>
      <section v-if="ui.newsOpen" class="news"><header class="row"><h3>{{ net.visit ? t.net.since : t.ui.news }}</h3><button class="plain" :aria-label="t.ui.close" @click="newsRead">✕</button></header>
        <p v-if="net.steward" class="note">{{ t.net.steward }}</p>
        <ul><li v-for="(e, i) in ui.news" :key="i" :class="{ bad: newsText(e).bad, good: newsText(e).good }">{{ newsText(e).text }} <button v-if="newsText(e).report" class="link" @click="openBattle(newsText(e).report!)">{{ t.ui.seeReport }}</button></li></ul></section>
      <Planner v-if="ui.view === 'map' && ui.planning" />
      <MapPanel v-else-if="ui.view === 'map' || (!myFiefs.length && (ui.view === 'fief' || ui.view === 'defence'))" />
      <FiefPanel v-else-if="ui.view === 'fief'" />
      <DefencePanel v-else-if="ui.view === 'defence'" v-model="post" />
      <ClanPanel v-else-if="ui.view === 'clan'" />
      <ReportsPanel v-else />
    </aside>

    <nav class="nav">
      <button v-for="v in views" :key="v" :class="{ on: ui.view === v, hint: guideTarget === v && ui.view !== v }" @click="ui.view = v; ui.planning = null"><Icon :name="v" /><span>{{ t.ui[v] }}</span><i v-if="(v === 'clan' && (me.points || me.talentChoices)) || (v === 'reports' && unread)" class="dot" /></button>
      <div v-if="net.page === 'play'" class="moon clock" role="timer"><Icon name="moon" /><span>{{ game.outcome ? t.net.newEra : t.net.next }}<b>{{ left }}</b></span></div>
      <button v-else class="moon" :class="{ hint: guideTarget === 'moon' }" :disabled="!!game.outcome" @click="passMoon"><Icon name="moon" /><span>{{ t.ui.endMoon }}</span></button>
    </nav>

    <Modal v-if="battle" wide :title="battle.mission === 'raid' ? t.ui.raidAt(place(battle.fief)) : t.ui.battleAt(place(battle.fief))" @close="closeBattle"><BattleReport :report="battle" /></Modal>
    <Modal v-else-if="event" must :title="event.words.title"><p>{{ event.words.text }}</p>
      <button v-for="i in ([0, 1] as const)" :key="i" class="choice" @click="give({ type: 'event', option: i })"><span><b>{{ event.words.options[i] }}</b><small>{{ event.words.effects[i] }}</small></span><Cost v-if="event.options[i].cost" :cost="event.options[i].cost!" /></button></Modal>
    <Modal v-else-if="ui.ending && game.outcome" :title="game.outcome.winner === ME ? t.ui.won : t.ui.lostTitle" @close="ui.ending = false">
      <div class="ending"><svg viewBox="-22 -22 44 44"><circle r="21" :fill="inkOf(game.outcome.winner)" /><g v-html="crest(game.outcome.winner)" /></svg>
        <p>{{ !me.alive ? t.ui.fellText(me.name) : game.outcome.reason === 'renown' ? t.ui.wonRenown(game.clans[game.outcome.winner]!.name) : game.outcome.winner === ME ? t.ui.wonText(me.name) : t.ui.lostText(game.clans[game.outcome.winner]!.name) }}</p></div>
      <div class="row"><button @click="ui.ending = false">{{ t.ui.look }}</button><span v-if="net.page === 'play'">{{ t.net.newEra }}: <b>{{ left }}</b></span><button v-else class="main" @click="ui.game = null">{{ t.ui.again }}</button></div></Modal>
    <Modal v-if="ui.help" wide :title="t.ui.help" @close="ui.help = false"><div v-for="h in t.help" :key="h.title"><h3>{{ h.title }}</h3><p>{{ h.text }}</p></div></Modal>
    <Modal v-if="ui.menu" :title="t.ui.menu" @close="ui.menu = false"><div class="stack">
      <button class="main" @click="ui.menu = false; ui.help = true">{{ t.ui.help }}</button>
      <template v-if="net.page === 'play'"><button @click="leaveServer">{{ t.net.leave }}</button><small class="quiet">{{ t.net.leaveHelp }}</small>
        <template v-if="net.state?.world.eras.length"><h3>{{ t.net.eras }}</h3><p v-for="e in net.state.world.eras" :key="e.era">{{ t.net.eraLine(e.era, e.winner) }}</p></template></template>
      <template v-else><button @click="exportFile">{{ t.ui.save }}</button><label class="button">{{ t.ui.load }}<input type="file" accept=".json,application/json" hidden @change="pickFile" /></label>
        <button @click="ui.menu = false; ui.game = null">{{ t.ui.newGame }}</button></template></div>
      <div class="tabs"><button :class="{ on: ui.lang === 'pt' }" @click="ui.lang = 'pt'">Português</button><button :class="{ on: ui.lang === 'en' }" @click="ui.lang = 'en'">English</button></div><p v-if="net.page !== 'play'" class="quiet">{{ t.ui.saved }}</p></Modal>
  </div>
  <div v-if="ui.toast" class="toast" role="status">{{ ui.toast }}</div>
</template>

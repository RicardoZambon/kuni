<script setup lang="ts">
import { computed } from 'vue'
import { copy, count, keepRoom, officerOf, postOfficers, POSTS, suggestPosts, sumPosts, UNITS, WIDTH, type Post, type Unit } from '../../engine'
import Allocator from '../Allocator.vue'
import Figure from '../Figure.vue'
import { fief, give, me, myFiefs, place, t, ui } from '../store'

const selected = defineModel<Post>({ required: true })
const have = computed(() => sumPosts(fief.value.posts))
const active = computed<'gate' | 'wall' | 'fields'>(() => (selected.value === 'keep' ? 'gate' : selected.value))
const groups = computed(() => ({ gate: fief.value.posts.gate.units, wall: fief.value.posts.wall.units, fields: fief.value.posts.fields.units }))
const officers = computed(() => postOfficers(fief.value.posts).flatMap((id) => officerOf(me.value, id) ?? []))
const where = (id: number): Post => POSTS.find((p) => fief.value.posts[p].officers.includes(id))!
function change(u: Unit, n: number): void {
  const posts = copy(fief.value.posts)
  posts.keep.units[u] += posts[active.value].units[u] - n
  posts[active.value].units[u] = n
  give({ type: 'post', fief: fief.value.id, posts })
}
function assign(id: number, to: Post): void {
  const posts = copy(fief.value.posts)
  for (const p of POSTS) posts[p].officers = posts[p].officers.filter((o) => o !== id)
  posts[to].officers.push(id)
  give({ type: 'post', fief: fief.value.id, posts })
}
const arrange = (): void => { void give({ type: 'post', fief: fief.value.id, posts: suggestPosts(have.value, postOfficers(fief.value.posts), me.value) }) }
</script>
<template>
  <section>
    <div v-if="myFiefs.length > 1" class="chips"><button v-for="f in myFiefs" :key="f.id" :class="{ on: f.id === fief.id }" @click="ui.fief = f.id">{{ place(f.id) }}</button></div>
    <header class="row"><h2>{{ place(fief.id) }}</h2><button class="small" @click="arrange">{{ t.ui.arrange }}</button></header>
    <p v-if="!count(have)" class="warn">{{ t.ui.noMen }}</p>
    <template v-else>
      <Allocator :have="have" :groups="groups" :order="(['gate', 'wall', 'fields'] as const)" :names="t.posts" :selected="active" :limits="WIDTH" @select="selected = $event" @change="change" />
      <p class="note">{{ t.postHelp[active] }}</p>
      <h3>{{ t.ui.reserve }}: {{ count(fief.posts.keep.units) }}</h3>
      <p class="tags"><span v-for="u in UNITS.filter((x) => fief.posts.keep.units[x] > 0)" :key="u" class="tag"><Figure :unit="u" />{{ fief.posts.keep.units[u] }}</span></p>
      <p class="quiet">{{ t.postHelp.keep }} {{ t.ui.keepRun(keepRoom(fief.buildings.keep)) }}</p>
    </template>
  </section>
  <section><h3>{{ t.ui.officersHere }}</h3>
    <p v-if="!officers.length" class="warn">{{ t.ui.noOfficers }}</p>
    <label v-for="o in officers" :key="o.id" class="line"><span>{{ o.name }}<br /><small class="quiet">{{ o.lord ? t.ui.lord : `${t.ui.skill} ${o.skill}` }}<template v-if="o.trait">, {{ t.traits[o.trait].toLowerCase() }}</template><template v-if="o.wounded">, {{ t.ui.wounded(o.wounded) }}</template></small></span>
      <select :value="where(o.id)" @change="assign(o.id, ($event.target as HTMLSelectElement).value as Post)"><option v-for="p in POSTS" :key="p" :value="p">{{ t.posts[p] }}</option></select></label>
  </section>
</template>

import { renderToString } from 'vue/server-renderer'
import { createSSRApp } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../src/ui/App.vue'
import * as S from '../src/ui/store'
import { advance, emptyGroup, emptyPosts, emptyWings, noUnits } from '../src/engine'

const views: S.View[] = ['map', 'fief', 'defence', 'clan', 'reports']
const draw = (): Promise<string> => renderToString(createSSRApp(App))
const attack = (left: number): void => {
  const wings = emptyWings()
  wings.gate = { ...emptyGroup(), units: { ...noUnits(), samurai: 900 } }
  S.ui.game!.marches.push({ id: 9999, clan: 5, from: 2, to: 1, mission: 'conquer', wings, drill: 90, left, total: 3, loot: { rice: 0, wood: 0, iron: 0 } })
}
beforeEach(() => { S.begin({ seed: 4, difficulty: 'even', tutorial: true, clanName: 'Tsubame', lordName: 'Aki', way: 'blade' }) })

describe('screens', () => {
  it('draws every screen in both languages', async () => {
    for (const lang of ['pt', 'en'] as const) for (const view of views) {
      S.ui.lang = lang
      S.ui.view = view
      expect(await draw()).toContain('Tsubame')
    }
  })
  for (const open of views) it(`survives the fall of the last fief on the ${open} screen`, async () => {
    S.ui.view = open
    attack(1)
    S.passMoon()
    expect(S.me.value.alive).toBe(false)
    expect(['fief', 'defence']).not.toContain(S.ui.view)
    for (const view of views) { S.ui.view = view; await draw() }
  })
  it('moves to another fief when the open one falls', () => {
    S.ui.view = 'defence'
    Object.assign(S.ui.game!.fiefs[0]!, { owner: 0, posts: emptyPosts() })
    attack(1)
    S.passMoon()
    expect(S.ui.view).toBe('defence')
    expect(S.fief.value.id).toBe(0)
  })
})

describe('the counsellor', () => {
  it('warns about an attack before any lesson', () => {
    expect(S.ui.guide).toBe(0)
    expect(S.tip.value?.danger).toBeUndefined()
    attack(1)
    expect(S.tip.value?.danger).toBe(1)
    expect(S.guideTarget.value).toBe('defence')
  })
  it('does not reveal a march that nobody can see yet', () => {
    attack(3)
    expect(S.tip.value?.danger).toBeUndefined()
    advance(S.ui.game!); advance(S.ui.game!)
    expect(S.tip.value?.danger).toBe(1)
  })
})

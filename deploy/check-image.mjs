// Starts an image like Umbrel does and checks it: node deploy/check-image.mjs IMAGE DATA_FOLDER
// It checks that the server answers, runs as user 1000, writes to the mounted folder, and keeps a world after a restart.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { statSync } from 'node:fs'
import { join } from 'node:path'

const [image, folder] = process.argv.slice(2), name = 'kuni-check', base = 'http://127.0.0.1:8642', hostKey = 'only-for-this-check-0123456789'
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8' }).trim()
const start = async () => {
  docker('run', '-d', '--name', name, '--user', '1000:1000', '--init', '--read-only', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges:true',
    '-p', '127.0.0.1:8642:8080', '-e', `KUNI_HOST_KEY=${hostKey}`, '-v', `${folder}:/data`, image)
  for (let i = 0; i < 60; i++) {
    if (await fetch(`${base}/health`).then((r) => r.ok, () => false)) return
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error('The server does not answer.')
}
/** One person with their own cookies. */
const person = () => {
  let cookie = ''
  return async (path, body) => {
    const r = await fetch(base + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(body) } : { headers: { cookie } })
    const data = await r.json()
    assert.equal(r.status, 200, `${path}: ${JSON.stringify(data)}`)
    const set = r.headers.get('set-cookie')
    if (set) cookie = set.split(';')[0]
    return data
  }
}

try {
  await start()
  assert.match(await (await fetch(base)).text(), /<meta name="kuni-server"/)
  assert.equal(docker('exec', name, 'id', '-u'), '1000')
  assert.equal(statSync(join(folder, 'kuni.db')).uid, 1000)
  console.log('The server answers and runs as user 1000.')

  const host = person(), player = person()
  assert.equal((await host('/api/enter', { key: hostKey })).host, true)
  const { worlds, links } = await host('/api/host/world', { name: 'Check', seats: 1, moonMinutes: 120, catchUp: 3, awayMoons: 30, difficulty: 'even' })
  await player('/api/enter', { key: links[0].key })
  await player('/api/seat', { clanName: 'Tsubame', lordName: 'Aki', way: 'blade' })
  await host('/api/host/start', { world: worlds[0].id })
  const reply = await player('/api/order', { id: 'a'.repeat(32), order: { type: 'build', fief: 1, building: 'lumber' } })
  assert.equal(reply.ok, true, JSON.stringify(reply.error))
  const before = (await player('/api/me')).state.game

  docker('rm', '-f', name)
  await start()
  assert.deepEqual((await player('/api/me')).state.game, before)
  assert.equal((await host('/api/host')).worlds.length, 1)
  console.log('A new container opened the same world, with the order and both sign-ins.')

  for (let i = 0; docker('inspect', '-f', '{{.State.Health.Status}}', name) !== 'healthy'; i++) {
    assert.ok(i < 45, 'The container does not become healthy.')
    await new Promise((r) => setTimeout(r, 1000))
  }
  console.log('The container is healthy.')
} catch (e) {
  try { console.error(docker('logs', name)) } catch { /* No container, so no log. */ }
  throw e
} finally {
  try { docker('rm', '-f', name) } catch { /* It is already gone. */ }
}

import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { serve } from './http'
import { Service } from './service'

const data = process.env.KUNI_DATA ?? 'data', port = Number(process.env.KUNI_PORT ?? 8080), address = process.env.KUNI_ADDRESS ?? '0.0.0.0'
const page = readFileSync(process.env.KUNI_PAGE ?? 'dist/index.html', 'utf8')
mkdirSync(data, { recursive: true })
const service = new Service(join(data, 'kuni.db'))

const given = process.env.KUNI_HOST_KEY || undefined
if (given !== undefined && given.length < 16) { console.error('KUNI_HOST_KEY needs 16 characters or more.'); process.exit(1) }
const fresh = service.hostKey(given, process.argv.includes('--new-host-link'))
if (fresh) console.log(`\nLink of the host. Keep it: it is shown only once.\n  http://localhost:${port}/#/enter/${fresh}\nTo get another one, start the server once with --new-host-link.\n`)

const server = serve(service, page, process.env.KUNI_BEHIND_PROXY === '1')
const tick = (): void => { try { service.tick() } catch (e) { console.error(e) } }
tick()
const clock = setInterval(tick, 1000)
server.listen(port, address, () => console.log(`Kuni is open on port ${port}.`))

const stop = (): void => {
  clearInterval(clock)
  server.close()
  server.closeAllConnections()
  service.close()
  process.exit(0)
}
process.on('SIGTERM', stop)
process.on('SIGINT', stop)

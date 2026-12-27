import { defineConfig } from 'vite'

/** Puts the server and the engine in one file. It needs only Node. */
export default defineConfig({
  build: { ssr: 'server/main.ts', outDir: 'dist-server', target: 'node24', emptyOutDir: true, rolldownOptions: { output: { entryFileNames: 'main.js' } } },
})

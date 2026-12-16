import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

// The root index is the branch deployment. Dev and build always start from source.
export default defineConfig({
  base: './',
  build: { target: 'es2022' },
  plugins: [{
    name: 'game-template',
    transformIndexHtml: {
      order: 'pre',
      handler: () => readFileSync(new URL('./src/game.html', import.meta.url), 'utf8'),
    },
    handleHotUpdate(ctx) {
      if (ctx.file.endsWith('/src/game.html')) ctx.server.ws.send({ type: 'full-reload' })
    },
  }],
})

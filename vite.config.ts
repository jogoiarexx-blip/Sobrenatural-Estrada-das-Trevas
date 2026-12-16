import { readFileSync, readdirSync } from 'node:fs'
import { defineConfig } from 'vite'

// Only names go in the player. Keep the user's original files at their existing URLs.
const radio = readdirSync('Radio', { withFileTypes:true })
  .filter(file => file.isFile() && /^[a-z0-9][a-z0-9_ ()-]*\.(aac|mp3|ogg|m4a|opus)$/i.test(file.name))
  .map(file => file.name).sort()

// The root index is the branch deployment. Dev and build always start from source.
export default defineConfig({
  base: './',
  define: { __RADIO_FILES__: JSON.stringify(radio) },
  build: { target: 'es2022' },
  plugins: [{
    name: 'game-template',
    generateBundle() {
      for (const file of radio) {
        const fileName = 'Radio/' + file
        this.emitFile({ type:'asset', fileName, source:readFileSync(fileName) })
      }
    },
    transformIndexHtml: {
      order: 'pre',
      handler: () => readFileSync(new URL('./src/game.html', import.meta.url), 'utf8'),
    },
    handleHotUpdate(ctx) {
      if (ctx.file.endsWith('/src/game.html')) ctx.server.ws.send({ type: 'full-reload' })
    },
  }],
})

import { readFile, writeFile, readdir, mkdir, unlink } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { execFileSync } from 'node:child_process'

// Only the generated root entry, assets, notices and checksums belong to Pages.
const write = process.argv[2] === 'prepare'
if (!write && process.argv[2] !== 'check') throw Error('Use prepare ou check')
const manifest = 'pages-integrity.json'
execFileSync(process.execPath, ['scripts/pages-integrity.mjs','create','dist'])
const paths = Object.keys(JSON.parse(await readFile(join('dist', manifest),'utf8')).files)
const expected = new Set([...paths,manifest])
for (const path of expected) {
  // These are input files, not generated assets. Never overwrite the originals.
  if (path.startsWith('Radio/')) {
    if (!(await readFile(path)).equals(await readFile(join('dist',path)))) throw Error('Faixa divergente: '+path)
    continue
  }
  if (!['index.html','third-party-notices.txt',manifest].includes(path) && !path.startsWith('assets/')) {
    throw Error('Fora do pacote público: '+path)
  }
  const content = await readFile(join('dist',path))
  if (path === 'index.html' && (content.includes('/src/main.ts') || !content.includes('./assets/'))) throw Error('HTML sem build')
  if (write) {
    await mkdir(dirname(path),{recursive:true})
    await writeFile(path,content)
  } else if (!content.equals(await readFile(path))) {
    throw Error('Build desatualizada em '+path+'. Rode npm run pages:prepare.')
  }
}
for (const entry of await readdir('assets',{recursive:true,withFileTypes:true})) {
  const path = join(entry.parentPath,entry.name).replaceAll('\\','/')
  if (entry.isDirectory() || expected.has(path)) continue
  if (write && /^assets\/(index|start-scene|archive|cycle|journal|sequence|training-car|exploration|jim-model|maneuvers|weather-view)-[\w-]+\.(js|css)$/.test(path)) await unlink(path)
  else throw Error('Arquivo inesperado em '+path)
}
console.log('Pacote do Pages conferido com '+paths.length+' arquivos.')

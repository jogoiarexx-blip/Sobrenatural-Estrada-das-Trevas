import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const manifestName = 'pages-integrity.json'
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const checksumPattern = /^[a-f0-9]{64}$/
const pathPattern = /^(?:(?:[\w-][\w.-]*\/)*[\w-][\w.-]*|Radio\/[a-z0-9][a-z0-9_ ()-]*\.(?:aac|mp3|ogg|m4a|opus))$/i

async function entries(directory, prefix = '') {
  const result = []
  for (const item of await readdir(join(directory, prefix), { withFileTypes: true })) {
    const path = prefix + item.name
    if (item.isDirectory()) result.push(...await entries(directory, path + '/'))
    else if (item.isFile() && path !== manifestName) {
      if (!pathPattern.test(path)) throw new Error(`Caminho inválido no build: ${path}`)
      result.push([path, digest(await readFile(join(directory, path)))])
    } else if (!item.isFile()) throw new Error(`Entrada inválida no build: ${path}`)
  }
  return result
}

async function create(directory) {
  const files = Object.fromEntries((await entries(directory)).sort(([a], [b]) => a < b ? -1 : a === b ? 0 : 1))
  if (!files['index.html']) throw new Error('Build sem index.html')
  const manifest = JSON.stringify({ files }, null, 2) + '\n'
  await writeFile(join(directory, manifestName), manifest)
  console.log(digest(manifest))
}

async function download(base, path) {
  const response = await fetch(new URL(path, base), { cache: 'no-cache', signal: AbortSignal.timeout(15_000) })
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${path || 'index.html'}`)
  return Buffer.from(await response.arrayBuffer())
}

async function verify(url, expected, attempts) {
  if (!checksumPattern.test(expected ?? '') || !Number.isInteger(attempts) || attempts < 1 || attempts > 12) {
    throw new Error('Informe o SHA-256 do manifesto e de 1 a 12 tentativas.')
  }
  const base = new URL(url)
  if (!base.pathname.endsWith('/')) base.pathname += '/'
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const manifest = await download(base, manifestName)
      if (digest(manifest) !== expected) throw new Error('O site ainda serve outro manifesto de build.')
      const { files } = JSON.parse(manifest.toString())
      if (!files?.['index.html']) throw new Error('Manifesto sem index.html')
      const list = Object.entries(files)
      for (let offset = 0; offset < list.length; offset += 6) {
        await Promise.all(list.slice(offset, offset + 6).map(async ([path, sha]) => {
          if (!pathPattern.test(path) || !checksumPattern.test(sha)) throw new Error(`Entrada inválida: ${path}`)
          if (digest(await download(base, path === 'index.html' ? '' : path)) !== sha) {
            throw new Error(`Arquivo divergente: ${path}`)
          }
        }))
      }
      console.log(`${list.length} arquivos verificados por SHA-256 em ${base.href}`)
      return
    } catch (error) {
      if (attempt === attempts) throw error
      console.warn(`Tentativa ${attempt}: ${error.message}`)
      await delay(10_000)
    }
  }
}

const [command, target, expected, attempts = '1'] = process.argv.slice(2)
if (command === 'create' && target) await create(target)
else if (command === 'verify' && target) await verify(target, expected, Number(attempts))
else throw new Error('Uso: pages-integrity.mjs create <dist> | verify <url> <sha256> [tentativas]')

const currentKey = 'sobrenatural-campanha-ativa'
const indexKey = 'sobrenatural-campanhas'
const idPattern = /^[a-f0-9-]{36}$/
type Profile = { id: string; created: number }

function read(key: string) {
  try { return localStorage.getItem(key) } catch { return null }
}

function write(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch { /* A cena continua com o perfil em memória. */ }
}

function getProfiles(): Profile[] {
  try {
    const saved: unknown = JSON.parse(read(indexKey) ?? '[]')
    if (Array.isArray(saved)) return saved.filter((entry: unknown): entry is Profile => {
      if (typeof entry !== 'object' || entry === null || !('id' in entry) || !('created' in entry)) return false
      return typeof entry.id === 'string' && idPattern.test(entry.id) &&
        typeof entry.created === 'number' && Number.isFinite(entry.created) && entry.created > 0 &&
        entry.created <= Date.now()
    })
  } catch { /* Um índice inválido preserva o acesso à campanha original. */ }
  return []
}

let profiles = getProfiles()
const savedId = read(currentKey)
let active = savedId && idPattern.test(savedId) && profiles.some(profile => profile.id === savedId) ? savedId : ''

export const activeProfile = () => active
export const databaseFor = (base: string) => active ? `${base}:${active}` : base
export const listProfiles = () => [...profiles].sort((a, b) => b.created - a.created)

export function selectProfile(id: string) {
  if (id !== '' && !profiles.some(profile => profile.id === id)) return false
  active = id
  write(currentKey, id)
  return true
}

export function newProfile() {
  const id = crypto.randomUUID()
  const saved = getProfiles()
  profiles = [...saved, ...profiles.filter(profile => !saved.some(entry => entry.id === profile.id)), { id, created: Date.now() }]
  write(indexKey, JSON.stringify(profiles))
  selectProfile(id)
  return id
}

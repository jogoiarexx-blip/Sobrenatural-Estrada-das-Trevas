import type { Scene } from 'three'
import type { SpeciesId } from '../investigation/case-file'
import { distance, huntSites } from '../hunts/catalog'
import type { HuntSite } from '../hunts/catalog'
import { HuntEncounter } from '../hunts/encounter'
import { createHuntView } from '../hunts/view'
import type { GroundLayout, Point } from '../world/training-ground'
import type { SceneResources } from '../world/scene-resources'

export function createHuntMode(scene: Scene, assets: SceneResources, ground: GroundLayout) {
  let view: ReturnType<typeof createHuntView> | undefined
  let showing = false
  const panel = document.querySelector<HTMLElement>('#hunt-hud')!
  const title = document.querySelector<HTMLElement>('#hunt-title')!
  const status = document.querySelector<HTMLElement>('#hunt-status')!
  const details = document.querySelector<HTMLElement>('#hunt-detail')!
  const action = document.querySelector<HTMLButtonElement>('#hunt-action')!
  const stop = document.querySelector<HTMLButtonElement>('#hunt-stop')!
  const seen = new Map<SpeciesId, number>()
  const completed = new Set<SpeciesId>()
  let resultIds = ''
  let encounter: HuntEncounter | undefined
  let nearby: HuntSite | undefined
  let startVisible = false
  let notice = ''
  let noticeUntil = 0

  function prompt(point: Point, ghostReady: boolean) {
    if (encounter) {
      const name = encounter.action(point)
      return name ? { name } : undefined
    }
    const site = huntSites.find(candidate => distance(point, candidate.start) <= 10)
    if (!site || completed.has(site.species)) return
    const bits = seen.get(site.species) ?? 0
    const sign = site.signs?.findIndex((item, i) => !(bits & (1 << i)) && distance(point, item.at) <= 2.25)
    if (sign !== undefined && sign >= 0) return { name: 'Registrar vestígio', site, sign }
    const unlocked = site.species === 'fantasma' ? ghostReady : bits === 3
    if (unlocked && distance(point, site.start) <= 3) return { name: 'Iniciar caçada', site }
  }

  function say(message: string) {
    notice = message
    noticeUntil = performance.now() + 3700
  }

  return {
    action, stop,
    get encounter() { return encounter },
    interact(point: Point, ghostReady: boolean) {
      if (encounter) {
        encounter.counter(point)
        return false
      }
      const candidate = prompt(point, ghostReady)
      if (!candidate?.site) return false
      if (candidate.sign !== undefined) {
        const { site, sign } = candidate
        seen.set(site.species, (seen.get(site.species) ?? 0) | (1 << sign))
        say(site.signs![sign]!.text)
        return false
      }
      encounter = new HuntEncounter(candidate.site, ground)
      say('')
      return true
    },
    end(message?: string) {
      if (!encounter) return
      if (encounter.phase === 'cleared') {
        completed.add(encounter.site.species)
        resultIds = [...completed].join(',')
      }
      say(message ?? encounter.message)
      encounter = undefined
    },
    update(point: Point, usable: boolean, ghostReady: boolean, practice: boolean, metrics: HTMLElement, now: number) {
      nearby = usable && !practice ? encounter?.site ?? huntSites.find(site => distance(point, site.start) <= 10) : undefined
      startVisible = !!nearby && !encounter && !completed.has(nearby.species) &&
        (nearby.species === 'fantasma' ? ghostReady : seen.get(nearby.species) === 3)
      panel.hidden = !nearby
      if (nearby) {
        const current = prompt(point, ghostReady)
        const mask = seen.get(nearby.species) ?? 0
        const count = (mask & 1) + Number(!!(mask & 2))
        const objective = encounter?.objective ?? (completed.has(nearby.species) ? 'Caçada concluída nesta sessão.'
          : nearby.species === 'fantasma' && !ghostReady ? 'Confirme o diagnóstico de O Quarto 12 no diário.'
            : nearby.signs && mask !== 3 ? `Vestígios corroborantes · ${count}/2. Procure os marcadores.`
              : 'Vá ao ponto de encontro indicado pelo marcador e inicie a caçada.')
        const channel = encounter?.channel ? ` · Banimento ${encounter.channel.toFixed(1)} s` : ''
        const time = encounter?.containment ? ` · Janela ${encounter.containment.toFixed(1)} s` : ''
        const display = objective + channel + time
        if (title.textContent !== nearby.title) title.textContent = nearby.title
        if (status.textContent !== display) status.textContent = display
        const feedback = encounter?.message || (now < noticeUntil ? notice : '')
        if (details.textContent !== feedback) details.textContent = feedback
        action.hidden = !current
        if (current && action.textContent !== current.name) action.textContent = current.name
        stop.hidden = !encounter
      }
      const encounterId = encounter?.site.species ?? ''
      const evidence = String(nearby ? seen.get(nearby.species) ?? 0 : 0)
      const hp = encounter?.targets.map(actor => Math.ceil(actor.hp)).join(',') ?? ''
      if (metrics.dataset.hunt !== encounterId) metrics.dataset.hunt = encounterId
      if (metrics.dataset.huntEvidence !== evidence) metrics.dataset.huntEvidence = evidence
      if (metrics.dataset.huntDone !== resultIds) metrics.dataset.huntDone = resultIds
      if (metrics.dataset.huntHp !== hp) metrics.dataset.huntHp = hp
    },
    render(now: number, point: Point) {
      const site = nearby && !completed.has(nearby.species) ? nearby : undefined
      if (!site && !encounter) {
        if (showing) {
          view?.update(now, point, undefined, 0, undefined)
          view?.startMarker(undefined, point)
          showing = false
        }
        return
      }
      view ??= createHuntView(scene, assets)
      const mask = nearby ? seen.get(nearby.species) ?? 0 : 0
      view.update(now, point, site, mask, encounter)
      view.startMarker(startVisible ? site?.start : undefined, point)
      showing = true
    },
    dispose() { view?.dispose() },
  }
}

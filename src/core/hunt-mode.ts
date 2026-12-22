import { canRecord, investigationSign } from '../ai/field-support'
import type { FieldTask } from '../ai/companions'
import { cue } from '../audio/effects'
import { fieldNotes, remainingSigns, traces } from '../hunts/traces'
import { crewName, storyCrew } from '../missions/crews'
import type { Crew } from '../missions/crews'
import { transmit } from '../ui/dispatch'
import { hunters } from '../characters/exploration'
import type { HunterId } from '../characters/exploration'
import type { HuntActivity } from '../progression/progression'
import type { Scene } from 'three'
import { scenes } from '../missions/season'
import { distance, huntSites } from '../hunts/catalog'
import type { HuntSite } from '../hunts/catalog'
import { HuntEncounter } from '../hunts/encounter'
import { createHuntView } from '../hunts/view'
import type { CampaignAction } from '../missions/campaign'
import { fixedPayout, hasProof } from '../missions/director'
import { clearPath } from '../world/training-ground'
import type { GroundLayout, Point } from '../world/training-ground'
import type { SceneResources } from '../world/scene-resources'
import { dollars } from './campaign-mode'
import type { createCampaignMode } from './campaign-mode'

export function createHuntMode(scene: Scene, assets: SceneResources, ground: GroundLayout, campaign: ReturnType<typeof createCampaignMode>,
  team:{ crew():Crew; assisting(id:HunterId):boolean }) {
  // Allocate the reusable encounter meshes before startup shader compilation.
  const view = createHuntView(scene, assets)
  let showing = false
  const panel = document.querySelector<HTMLElement>('#hunt-hud')!
  const title = document.querySelector<HTMLElement>('#hunt-title')!
  const status = document.querySelector<HTMLElement>('#hunt-status')!
  const tell = document.querySelector<HTMLElement>('#hunt-tell')!
  const details = document.querySelector<HTMLElement>('#hunt-detail')!
  const action = document.querySelector<HTMLButtonElement>('#hunt-action')!
  const stop = document.querySelector<HTMLButtonElement>('#hunt-stop')!
  let encounter: HuntEncounter | undefined
  let nearby: HuntSite | undefined
  let startVisible = false
  let notice = ''
  let noticeUntil = 0
  let pending: { command: CampaignAction; site: HuntSite; amount: number; outcome: string } | undefined

  const storyStep = (site: HuntSite) => scenes.findIndex(scene => scene.hunt === site)
  function isGenerated(site: HuntSite) { return site === campaign.offer.site }
  function seen(site: HuntSite) {
    if (storyStep(site) >= 0) return campaign.state.season?.clues ?? 0
    return isGenerated(site) ? campaign.state.evidence : campaign.state.fixedEvidence[site.species] ?? 0
  }
  function completed(site: HuntSite) {
    if (storyStep(site) >= 0) return campaign.state.season?.step !== storyStep(site)
    return isGenerated(site) ? campaign.state.phase === 'settled' : campaign.state.fixedPaid.includes(site.species)
  }
  function unlock(site: HuntSite, ghostReady: boolean) {
    if (isGenerated(site)) return hasProof(seen(site))
    return site.species === 'fantasma' ? ghostReady : seen(site) === 3
  }

  function near(point: Point) {
    const { site, anchor } = campaign.offer
    const reserved = campaign.state.phase === 'accepted'
    if (pending && distance(point, pending.site.start) <= 21) return pending.site
    const story = scenes[campaign.state.season?.step ?? 0]?.hunt
    if (story && distance(point, story.start) <= 10) return story
    if (reserved && (distance(point, site.start) <= 10 || distance(point, site.signs![2]!.at) <= 5)) return site
    return huntSites.find(candidate => (!reserved || candidate.species !== anchor) && distance(point, candidate.start) <= 10)
  }

  function crewBlock(site:HuntSite) {
    const chapter = scenes[campaign.state.season?.step ?? 0]
    const scene = scenes[storyStep(site)] ?? (!isGenerated(site) && chapter?.fixed === site.species ? chapter : undefined)
    if (!scene) return ''
    const required = storyCrew(scene.chapter)
    if (team.crew() !== required) return 'Este encontro exige '+crewName[required]+'. Abra N para trocar.'
    if (required === 'trio' && [team.assisting('jim'),team.assisting('sam'),team.assisting('bob')].filter(Boolean).length < 2)
      return 'Reúna os parceiros no marcador com Equipe → Reagrupar.'
    return ''
  }
  let lastHint = ''
  function prompt(point: Point, ghostReady: boolean, site = near(point)) {
    if (encounter) {
      const name = encounter.action(point)
      return name ? { name } : undefined
    }
    if (!site || !campaign.ready || campaign.busy) return
    if (pending) return site === pending.site ? { name: 'Tentar salvar recompensa' } : undefined
    if (completed(site)) return
    const bits = seen(site)
    const sign = site.signs?.findIndex((item, i) => item && !(bits & (1 << i)) && distance(point, item.at) <= 2.25 && clearPath(point, item.at, ground))
    if (sign !== undefined && sign >= 0) {
      const name = sign === 2 ? campaign.offer.event.action : 'Registrar vestígio · ' + traces[site.signs![sign]!.kind].name
      return { name, site, sign }
    }
    if (unlock(site, ghostReady) && !crewBlock(site) && distance(point, site.start) <= 3) return { name: 'Iniciar caçada', site }
  }

  function say(message: string) {
    notice = message
    noticeUntil = performance.now() + 5000
  }

  let nextSearch = 0
  function record(site: HuntSite, sign: number, actor: HunterId, prefix = '') {
    const step = storyStep(site)
    const command: CampaignAction = step >= 0 ? { type: 'story', action: { kind: 'sign', step, sign } }
      : isGenerated(site)
      ? { type: 'evidence', id: campaign.offer.id, sign, actor } : { type: 'fixed-evidence', species: site.species, sign, actor }
    void campaign.execute(command).then(saved => {
      if (saved !== 'applied') return say('O vestígio ainda não foi salvo. Confira o contrato no diário.')
      const trace = site.signs![sign]!
      say(prefix + trace.text)
      cue(traces[trace.kind].sound, 0, .45)
    })
  }

  async function pay() {
    const receipt = pending
    if (!receipt) return
    const attempted = await campaign.dispatch(receipt.command)
    const paid = receipt.command.type === 'story' ? completed(receipt.site)
      : receipt.command.type === 'fixed-settle' ? campaign.state.fixedPaid.includes(receipt.command.species)
      : campaign.state.phase === 'settled' || receipt.site !== campaign.offer.site
    if (!attempted || !paid) {
      say(`${receipt.outcome} Recompensa pendente. Tente salvar novamente.`)
      return
    }
    say(receipt.amount ? `${receipt.outcome} Recompensa registrada · ${dollars(receipt.amount)}.`
      : 'Caçada concluída. Abra a temporada com N.')
    pending = undefined
  }

  return {
    action, stop,
    photoSite(point: Point) {
      if (!nearby || !campaign.ready || campaign.busy || encounter || pending) return
      const site=near(point)
      if (site && storyStep(site)<0 && !completed(site) && site.signs) return {site,mask:seen(site)}
    },
    get encounter() { return encounter },
    investigate(leader: Point, member: Point, actor: HunterId): FieldTask | undefined {
      if (!campaign.ready || campaign.busy || encounter || pending) return
      const site = near(leader)
      if (!site || completed(site) || crewBlock(site)) return
      const index = investigationSign(site, seen(site), leader, member)
      if (index === undefined) return
      const clue = site.signs![index]!
      const arrived = canRecord(member, clue.at, ground)
      if (arrived && performance.now() >= nextSearch) {
        nextSearch = performance.now() + 1200
        record(site, index, actor, hunters[actor].name + ': ')
      }
      return { point: arrived ? member : clue.at, speed: 5.2, reach: arrived ? 0 : .35,
        activity: arrived ? 'Registrando vestígio' : 'Investigando vestígio' }
    },
    interact(point: Point, ghostReady: boolean, actor: HunterId, rite = 1) {
      if (encounter) {
        encounter.counter(point, rite)
        return false
      }
      const candidate = prompt(point, ghostReady)
      if (!candidate) return false
      if (pending) {
        void pay()
        return false
      }
      if (!candidate.site) return false
      if (candidate.sign !== undefined) {
        record(candidate.site, candidate.sign, actor)
        return false
      }
      encounter = new HuntEncounter(candidate.site, ground)
      say('')
      return true
    },
    end(message?: string, activity?: HuntActivity) {
      if (!encounter) return
      const outcome = message ?? encounter.message
      if (encounter.phase === 'cleared') {
        const site = encounter.site
        const step = storyStep(site)
        pending = step >= 0
          ? { site, outcome, command: { type: 'story', action: { kind: 'clear', step, activity } }, amount: 0 }
          : isGenerated(site)
          ? { site, outcome, command: { type: 'settle', id: campaign.offer.id, activity }, amount: campaign.offer.payout }
          : { site, outcome, command: { type: 'fixed-settle', species: site.species, activity }, amount: fixedPayout[site.species] }
        say(outcome)
        void pay()
      } else say(outcome)
      encounter = undefined
    },
    update(point: Point, usable: boolean, ghostReady: boolean, practice: boolean, metrics: HTMLElement, now: number) {
      nearby = usable && !practice ? encounter?.site ?? near(point) : undefined
      const site = nearby
      startVisible = !!site && !encounter && !pending && !completed(site) && unlock(site, ghostReady)
      if (panel.hidden === !!site) panel.hidden = !site
      if (!site && tell.textContent) tell.textContent = ''
      if (site) {
        const current = prompt(point, ghostReady, site)
        const mask = seen(site)
        const dynamic = isGenerated(site)
        const count = (mask & 1) + Number(!!(mask & (dynamic ? 6 : 2)))
        const investigating = !encounter && !completed(site) && !unlock(site, ghostReady)
        const needed = investigating ? remainingSigns(site,mask) : []
        const clue = team.assisting('sam') ? needed.find(entry => entry && distance(point,entry.at) < 11) : undefined
        if (clue) {
          const key = site.title+':'+mask
          if (key !== lastHint) {
            lastHint = key
            const dz = clue.at.z-point.z, dx = clue.at.x-point.x
            const direction = Math.abs(dx) > Math.abs(dz) ? dx>0?'leste':'oeste' : dz>0?'sul':'norte'
            transmit('Sam',traces[clue.kind].name+' a '+Math.ceil(distance(point,clue.at))+' m ao '+direction+'. Use B para registrar.')
          }
        } else if (!team.assisting('sam')) lastHint = ''
        const objective = encounter?.objective ?? (!campaign.ready ? 'Carregando a campanha…'
          : pending ? 'Registrando a resolução da caçada.'
            : completed(site) ? 'Caçada concluída. Recompensa registrada.'
              : !dynamic && site.species === 'fantasma' && !ghostReady ? 'Confirme o diagnóstico de O Quarto 12 no diário.'
                : site.signs && investigating ? `Vestígios · ${count}/2 · ${mask & 1 ? 'Confirmação' : 'Rastro principal'} — ${traces[needed[0]!.kind].name}`
                  : crewBlock(site) || 'Vá ao ponto de encontro indicado pelo marcador e inicie a caçada.')
        const channel = encounter?.channel ? ` · Banimento ${encounter.channel.toFixed(1)} s` : ''
        const time = encounter?.containment ? ` · Janela ${encounter.containment.toFixed(1)} s` : ''
        const life = encounter?.site.boss ? ` · ${Math.ceil(100 * encounter.targets[0]!.hp / encounter.targets[0]!.maxHp)}%` : ''
        const display = objective + channel + time + life
        const heading = dynamic && site.signs?.[2] && !(mask & 4) && distance(point, site.signs[2].at) <= 5
          ? campaign.offer.event.title : site.title
        if (title.textContent !== heading) title.textContent = heading
        if (status.textContent !== display) status.textContent = display
        const warning = encounter?.alert ?? (startVisible ? fieldNotes[site.species].deduction :
          dynamic && !(mask & 6) && investigating ? 'Fonte alternativa · ' + campaign.offer.event.title : '')
        if (tell.textContent !== warning) {
          tell.textContent = warning
          tell.dataset.mode = encounter ? 'danger' : 'note'
          if (encounter && warning) {
            const echo = encounter.targets[0]!.behavior === 'echo'
            if (echo) transmit('Voz na mata','Aqui… me ajude.',false)
            cue(site.species, echo ? Math.sign(point.x - encounter.targets[0]!.aim.x) * .8 : 0, .55)
          }
        }
        const feedback = encounter?.message || (now < noticeUntil ? notice : '')
        if (details.textContent !== feedback) details.textContent = feedback
        if (action.hidden === !!current) action.hidden = !current
        if (current && action.textContent !== current.name) action.textContent = current.name
        if (stop.hidden === !!encounter) stop.hidden = !encounter
      }
      const encounterId = encounter?.site.species ?? ''
      const intent = encounter?.targets.map(t => encounter!.guarding(t) ? 'guard' : t.behavior).join(',') ?? ''
      if (metrics.dataset.huntIntent !== intent) metrics.dataset.huntIntent = intent
      const evidence = String(site ? seen(site) : 0)
      const fixedDone = campaign.state.fixedPaid.join(',')
      const hp = encounter?.targets.map(actor => Math.ceil(actor.hp)).join(',') ?? ''
      const wallet = String(campaign.state.wallet)
      if (metrics.dataset.hunt !== encounterId) metrics.dataset.hunt = encounterId
      if (metrics.dataset.huntEvidence !== evidence) metrics.dataset.huntEvidence = evidence
      if (metrics.dataset.huntDone !== fixedDone) metrics.dataset.huntDone = fixedDone
      if (metrics.dataset.huntHp !== hp) metrics.dataset.huntHp = hp
      if (metrics.dataset.wallet !== wallet) metrics.dataset.wallet = wallet
    },
    render(now: number, point: Point, photographing: boolean) {
      const site = !photographing && nearby && !completed(nearby) ? nearby : undefined
      if (!site && !encounter) {
        if (showing) {
          view.update(now, point, undefined, 0, undefined)
          view.startMarker(undefined, point)
          showing = false
        }
        return
      }
      view.update(now, point, site, site ? seen(site) : 0, encounter)
      view.startMarker(startVisible ? site?.start : undefined, point)
      showing = true
    },
    dispose() {
      view.dispose()
    },
  }
}

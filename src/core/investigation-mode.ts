import { createTraceView } from '../hunts/trace-view'
import { traces } from '../hunts/traces'
import type { Trace } from '../hunts/traces'
import { Mesh, MeshBasicMaterial, RingGeometry } from 'three'
import type { Scene } from 'three'
import { clues, toolNames } from '../investigation/case-file'
import type { Area, Tool } from '../investigation/case-file'
import { compare, confirm, emptyJournal, mergeRecords, nearestEvidence, record } from '../investigation/journal'
import type { JournalState } from '../investigation/journal'
import { openInvestigationStore } from '../save/investigation-store'
import { createInvestigationHud } from '../ui/investigation-hud'
import { interiorOffsetX } from '../world/blackwood/interior-view'
import { clearPath } from '../world/training-ground'
import type { GroundLayout, Point } from '../world/training-ground'

interface FieldContext {
  point: Point
  ground: GroundLayout
  area: Area
  usable: boolean
  canOpen: boolean
}

export function createInvestigationMode(
  scene: Scene, signal: AbortSignal, context: () => FieldContext, reset: () => void, onClue?: (index: number) => void,
) {
  const icons = createTraceView(scene)
  const symbols: Record<typeof clues[number]['id'], Trace> = {
    'bilhete-trilha':'note', 'motel-emf':'pulse', 'motel-chave':'key', 'posto-termico':'frost', 'cabana-duplicata':'ledger',
  }
  const marker = new RingGeometry(0.16, 0.26, 16).rotateX(-Math.PI / 2)
  const paper = new MeshBasicMaterial({ color: 0xffcf89 })
  const emf = new MeshBasicMaterial({ color: 0x8be1e2 })
  const markers = clues.map(clue => {
    const mesh = new Mesh(marker, clue.tool === 'emf' ? emf : paper)
    mesh.position.set(clue.point.x + (clue.area === 'outdoor' ? 0 : interiorOffsetX), 0.077, clue.point.z)
    mesh.visible = false
    scene.add(mesh)
    return { clue, mesh }
  })
  let journal = emptyJournal()
  let tool: Tool = 'inspect'
  let store: Awaited<ReturnType<typeof openInvestigationStore>> | undefined
  let power = 0
  let ready = false
  let status = 'Carregando registro…'
  let revision = 0
  let saving = Promise.resolve()
  let notice = ''
  let noticeUntil = 0
  const saved = 'Registro salvo neste navegador.'
  const unavailable = 'Armazenamento indisponível. O registro fica nesta sessão.'
  const hud = createInvestigationHud({
    canOpen: () => context().canOpen,
    inspect,
    selectTool: selected => {
      tool = selected
      noticeUntil = 0
    },
    compare: selected => change(compare(journal, selected)),
    confirm: () => change(confirm(journal)),
    reset,
  }, signal)
  redraw()
  void load()

  function redraw() {
    if (!signal.aborted) hud.updateJournal(journal, ready, status)
  }

  async function load() {
    try {
      const connection = await openInvestigationStore()
      if (signal.aborted) {
        connection.close()
        return
      }
      store = connection
      const stored = await store.load()
      journal = stored.state
      if (stored.unreadable) {
        connection.close()
        store = undefined
        status = 'O registro local não pôde ser recuperado. As novas pistas ficam nesta sessão.'
      } else {
        status = stored.recovered ? 'Registro recuperado da cópia anterior.' : 'Registro disponível neste navegador.'
      }
    } catch {
      store?.close()
      store = undefined
      status = unavailable
    }
    ready = true
    redraw()
  }

  function change(next: JournalState) {
    if (!ready || signal.aborted || journal === next) return
    journal = next
    const connection = store
    if (connection) {
      const version = ++revision
      status = 'Gravando registro…'
      saving = saving.then(async () => {
        try {
          const written = await connection.save(next)
          journal = version === revision ? written : mergeRecords(written, journal)
          if (version === revision) status = saved
        } catch {
          if (version === revision) status = unavailable
        }
        redraw()
      })
    }
    redraw()
  }

  function reachable(point: Point, area: Area, ground: GroundLayout) {
    const clue = nearestEvidence(point, area, journal)
    return clue && clearPath(point, clue.point, ground) ? clue : undefined
  }

  function inspect() {
    const { point, area, ground, usable } = context()
    if (!ready || !usable) return
    const clue = nearestEvidence(point, area, journal)
    if (!clue || !clearPath(point, clue.point, ground)) return
    if (clue.tool === tool) {
      change(record(journal, clue.id))
      document.dispatchEvent(new CustomEvent('field-cue', { detail: tool === 'emf' ? 'emf' : traces[symbols[clue.id]].sound }))
      onClue?.(clues.findIndex(candidate => candidate.id === clue.id))
      notice = `Pista registrada: ${clue.name}`
      noticeUntil = performance.now() + 2600
    } else {
      notice = `Use ${toolNames[clue.tool]} para registrar esta pista.`
      noticeUntil = performance.now() + 1600
    }
    reset()
  }

  return {
    open: hud.open,
    get detector() { return tool === 'emf' },
    get power() { return power },
    get diagnosis() { return journal.confirmed },
    inspect,
    render(point: Point, area: Area, onFoot: boolean) {
      for (const [index,{ clue, mesh }] of markers.entries()) {
        const gap = ready && onFoot && area === clue.area && !journal.collected.includes(clue.id)
          ? Math.hypot(point.x - clue.point.x, point.z - clue.point.z) : Infinity
        mesh.visible = gap <= 18
        if (mesh.visible) icons.show(index, symbols[clue.id], mesh.position.x, gap < 1.6 ? 2.5 : .87, mesh.position.z)
        else icons.hide(index)
      }
    },
    update(now: number, metrics: HTMLElement) {
      const { point, area, ground, usable, canOpen } = context()
      hud.availability(canOpen)
      const clue = ready && usable ? reachable(point, area, ground) : undefined
      const trace = ready && usable && tool === 'emf' ? nearestEvidence(point, area, journal, 8) : undefined
      const strength = trace?.tool === 'emf'
        ? Math.max(1, 5 - Math.floor(Math.hypot(point.x - trace.point.x, point.z - trace.point.z) / 1.6))
        : 0
      power = strength
      const message = usable && now < noticeUntil ? notice
        : clue ? `${clue.name} · ${toolNames[clue.tool]}${strength ? ` · EMF ${strength}/5` : ''}`
          : strength ? `Detector EMF · ${strength}/5` : ''
      const action = clue?.tool === 'inspect' && tool === 'inspect'
        ? 'Investigar (I) · Pegar ' + clue.name
        : clue ? 'Investigar (I)' : undefined
      hud.updateField(message, action, tool, !!clue || noticeUntil > now || strength > 0)
      metrics.dataset.clues = String(journal.collected.length)
      metrics.dataset.diagnosis = journal.confirmed ?? ''
    },
    dispose() {
      hud.dispose()
      const connection = store
      void saving.then(() => connection?.close())
      for (const { mesh } of markers) mesh.removeFromParent()
      icons.dispose()
      marker.dispose()
      paper.dispose()
      emf.dispose()
    },
  }
}

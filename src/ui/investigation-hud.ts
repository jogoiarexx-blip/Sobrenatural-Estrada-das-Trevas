import { cue } from '../audio/effects'
import { fieldNotes } from '../hunts/traces'
import { huntSites } from '../hunts/catalog'
import { bestiary, caseFile, clues, evidenceNames, speciesIds, toolNames } from '../investigation/case-file'
import type { Tool } from '../investigation/case-file'
import { assess, knownSpecies } from '../investigation/journal'
import type { JournalState } from '../investigation/journal'

function entry(title: string, description: string, source?: string): HTMLLIElement {
  const row = document.createElement('li')
  const heading = document.createElement('strong')
  const text = document.createElement('p')
  heading.textContent = title
  text.textContent = description
  row.append(heading, text)
  if (source) {
    const details = document.createElement('details')
    const summary = document.createElement('summary')
    summary.textContent = 'Examinar procedência'
    const origin = document.createElement('p')
    origin.textContent = source
    details.append(summary, origin)
    row.append(details)
  }
  return row
}

type Actions = {
  canOpen(): boolean
  inspect(): void
  selectTool(tool: Tool): void
  compare(hypothesis: typeof speciesIds[number]): void
  confirm(): void
  reset(): void
}

export function createInvestigationHud(actions: Actions, signal: AbortSignal) {
  const dialog = document.querySelector<HTMLDialogElement>('#investigation-journal')!
  const openButton = document.querySelector<HTMLButtonElement>('#journal-open')!
  const closeButton = document.querySelector<HTMLButtonElement>('#journal-close')!
  const field = document.querySelector<HTMLElement>('#investigation-field')!
  const tool = document.querySelector<HTMLSelectElement>('#investigation-tool')!
  const journalTool = document.querySelector<HTMLSelectElement>('#journal-tool')!
  const inspect = document.querySelector<HTMLButtonElement>('#investigate-action')!
  const reading = document.querySelector<HTMLElement>('#evidence-reading')!
  const hypothesis = document.querySelector<HTMLSelectElement>('#hypothesis')!
  const confirm = document.querySelector<HTMLButtonElement>('#confirm-diagnosis')!
  const analysis = document.querySelector<HTMLElement>('#case-analysis')!
  const saveStatus = document.querySelector<HTMLElement>('#journal-save')!
  const found = document.querySelector<HTMLElement>('#found-evidence')!
  const leads = document.querySelector<HTMLElement>('#evidence-leads')!

  document.querySelector<HTMLElement>('#case-opening')!.textContent = caseFile.opening
  const entries = document.querySelector<HTMLElement>('#bestiary-entries')!
  entries.replaceChildren(...speciesIds.map(id => {
    const species = bestiary[id]
    const row = entry(species.name, `${species.signs} ${species.response}`)
    const instinct = document.createElement('p')
    instinct.className = 'field-note'
    instinct.textContent = fieldNotes[id].deduction
    const listen = document.createElement('button')
    listen.type = 'button'
    listen.textContent = 'Ouvir sinal · ' + species.name
    listen.addEventListener('click', () => cue(id,0,.65), {signal})
    row.append(instinct, listen)
    return row
  }))
  const guide = document.querySelector<HTMLElement>('#hunt-guide')!
  guide.replaceChildren(...huntSites.map(site => {
    const row = entry(`${site.title} · ${bestiary[site.species].name}`, site.location)
    const record = document.createElement('div')
    record.dataset.traces = site.species
    if (site.signs) row.append(record)
    else row.append('Consulte as pistas do Quarto 12 na ficha do caso.')
    return row
  }))
  for (const id of speciesIds) hypothesis.add(new Option(bestiary[id].name, id))
  openButton.hidden = false

  const listeners = { signal }
  function setTab(tab: string) {
    for (const button of dialog.querySelectorAll<HTMLButtonElement>('[data-journal-tab]')) {
      button.setAttribute('aria-pressed', String(button.dataset.journalTab === tab))
    }
    for (const panel of dialog.querySelectorAll<HTMLElement>('[data-journal-panel]')) {
      panel.hidden = panel.dataset.journalPanel !== tab
    }
  }
  function open() {
    if (dialog.open || !actions.canOpen()) return
    journalTool.value = tool.value
    actions.reset()
    dialog.showModal()
  }
  function close() {
    dialog.close()
    actions.reset()
  }
  openButton.addEventListener('click', open, listeners)
  closeButton.addEventListener('click', close, listeners)
  dialog.addEventListener('cancel', event => {
    event.preventDefault()
    close()
  }, listeners)
  for (const button of dialog.querySelectorAll<HTMLButtonElement>('[data-journal-tab]')) {
    button.addEventListener('click', () => setTab(button.dataset.journalTab!), listeners)
  }
  for (const selector of [tool, journalTool]) {
    selector.addEventListener('change', () => {
      const selected = selector.value === 'emf' ? 'emf' : 'inspect'
      tool.value = selected
      journalTool.value = selected
      actions.selectTool(selected)
    }, listeners)
  }
  inspect.addEventListener('click', actions.inspect, listeners)
  hypothesis.addEventListener('change', () => {
    if (knownSpecies(hypothesis.value)) actions.compare(hypothesis.value)
  }, listeners)
  confirm.addEventListener('click', actions.confirm, listeners)

  return {
    open,
    availability(canOpen: boolean) {
      openButton.disabled = !canOpen
    },
    updateField(message: string, action: string | undefined, selected: Tool, showTools: boolean) {
      field.hidden = !message
      if (field.hidden) return
      if (reading.textContent !== message) reading.textContent = message
      if (tool.value !== selected) tool.value = selected
      tool.closest('label')!.hidden = !showTools
      inspect.hidden = !action
      if (action && inspect.textContent !== action) inspect.textContent = action
    },
    updateJournal(state: JournalState, ready: boolean, storage: string) {
      hypothesis.value = state.hypothesis ?? ''
      hypothesis.disabled = !ready || !!state.confirmed
      const result = state.hypothesis ? assess(state, state.hypothesis) : undefined
      confirm.disabled = !ready || !result?.supported || !!state.confirmed
      confirm.hidden = !!state.confirmed
      analysis.textContent = state.confirmed
        ? `Diagnóstico confirmado · ${bestiary[state.confirmed].name}`
        : result
          ? `Manifestação compatível: ${result.manifestation ? 'registrada' : 'pendente'}. Vínculo compatível: ${result.anchor ? 'registrado' : 'pendente'}.`
          : 'Escolha uma hipótese e compare os dois tipos de evidência.'
      saveStatus.textContent = storage
      const collected = clues.filter(clue => state.collected.includes(clue.id))
      found.replaceChildren(...(collected.length
        ? collected.map(clue => entry(clue.name, `${evidenceNames[clue.kind]} · ${clue.text}`, `${clue.location} · ${toolNames[clue.tool]}`))
        : [entry('Sem pistas registradas', 'Use I quando estiver ao alcance de uma pista.')]))
      leads.replaceChildren(...clues.filter(clue => !state.collected.includes(clue.id)).map(clue =>
        entry(clue.location, toolNames[clue.tool])))
    },
    dispose() {
      dialog.close()
      openButton.hidden = true
      field.hidden = true
      hypothesis.length = 1
      setTab('case')
    },
  }
}

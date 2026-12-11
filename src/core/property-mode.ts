import { applyProperty, capacity, improvements, properties, propertyActions, propertyIds, storageCount } from '../economy/properties'
import type { PropertyAction, PropertyId } from '../economy/properties'
import { goods, goodIds } from '../economy/market'
import { earnedBunker } from '../missions/campaign'
import { dollars } from './campaign-mode'
import type { createCampaignMode } from './campaign-mode'

interface PropertyWorld {
  usable(): boolean
  site(): PropertyId | undefined
  inside(): PropertyId | undefined
  canTreat(): boolean
  treat(): void
  flush(): Promise<boolean>
  focus(): void
}

export function createPropertyMode(campaign: ReturnType<typeof createCampaignMode>, world: PropertyWorld, signal: AbortSignal) {
  const dialog = document.querySelector<HTMLDialogElement>('#property-dialog')!
  const open = document.querySelector<HTMLButtonElement>('#property-open')!
  const close = document.querySelector<HTMLButtonElement>('#property-close')!
  const select = document.querySelector<HTMLSelectElement>('#property-selection')!
  const title = document.querySelector<HTMLElement>('#property-summary')!
  const controls = document.querySelector<HTMLElement>('#property-controls')!
  const status = document.querySelector<HTMLElement>('#property-status')!
  let applying = false
  open.hidden = false
  for (const id of propertyIds) select.add(new Option(properties[id].name, id))

  function button(label: string, enabled: boolean, action: () => void) {
    const result = document.createElement('button')
    result.type = 'button'
    result.disabled = !enabled
    result.textContent = label
    // A caixa substitui os controles a cada transação.
    result.onclick = action
    return result
  }

  function render() {
    const id = select.value as PropertyId
    const { estate, economy, wallet } = campaign.state
    const entry = estate?.[id]
    const canApply = !applying && campaign.ready
    const local = world.site() === id
    const interior = world.inside() === id
    title.textContent = entry
      ? `${properties[id].name} · ${storageCount(entry)}/${capacity(id, entry)} no depósito · ${dollars(wallet)}`
      : `${properties[id].name} · ${dollars(properties[id].price)} · Carteira ${dollars(wallet)}`
    controls.replaceChildren()
    close.disabled = applying
    select.disabled = applying

    const add = (label: string, action: PropertyAction) => button(label,
      canApply && (action.kind === 'buy' || action.kind === 'unlock' ? local : interior) &&
      !!applyProperty(estate ?? {}, economy, wallet, earnedBunker(campaign.state), action),
      () => void execute(action))

    if (!entry) {
      controls.append(add('Comprar propriedade', { kind: 'buy', site: id }))
      if (id === 'bunker') {
        controls.append(add('Desbloquear pelo primeiro caso', { kind: 'unlock', site: id }))
        hint('Conclua um caso para receber acesso ao bunker sem pagar.')
      }
      if (!local) hint('Vá à entrada da propriedade para adquirir o local.')
      return
    }
    if (!interior) {
      hint('Entre na propriedade para usar o depósito e as instalações.')
      return
    }
    for (const good of goodIds) {
      const row = document.createElement('div')
      const label = document.createElement('p')
      label.textContent = `${goods[good].name} · Equipe ${economy.bag[good]} · Depósito ${entry.stock[good]}`
      row.append(label, add(`Guardar ${goods[good].name}`, { kind: 'deposit', site: id, good }),
        add(`Retirar ${goods[good].name}`, { kind: 'withdraw', site: id, good }))
      controls.append(row)
    }
    const upgrades = document.createElement('div')
    for (const improvement of propertyActions(id)) {
      const item = improvements[improvement]
      if (entry.improvements.includes(improvement)) {
        const installed = document.createElement('p')
        installed.textContent = improvement === 'workshop' ? 'Bancada disponível no menu Evolução (P).'
          : improvement === 'infirmary' ? 'Enfermaria instalada.' : 'Depósito ampliado.'
        upgrades.append(installed)
      } else {
        upgrades.append(add(`${item.label} · ${dollars(item.price)}`, { kind: 'upgrade', site: id, improvement }))
      }
    }
    controls.append(upgrades)
    if (id === 'bunker' && entry.improvements.includes('infirmary')) {
      controls.append(button('Tratar equipe presente', canApply && world.canTreat(), () => {
        world.treat()
        status.textContent = 'A enfermaria recuperou os caçadores presentes até 75 PV.'
        render()
      }))
    }
    controls.append(button('Salvar cópia de segurança', canApply, () => void execute(undefined, id)))
  }

  function hint(text: string) {
    const p = document.createElement('p')
    p.textContent = text
    controls.append(p)
  }

  async function execute(action?: PropertyAction, checkpoint?: PropertyId) {
    if (!dialog.open || applying) return
    const site = action?.site ?? checkpoint
    if (action?.kind === 'buy' || action?.kind === 'unlock' ? world.site() !== site : world.inside() !== site) return
    applying = true
    status.textContent = 'Registrando…'
    render()
    try {
      const result = await world.flush() && !signal.aborted
        ? await campaign.execute(action ? { type: 'property', action } : { type: 'checkpoint', site: checkpoint! })
        : 'failed'
      if (!signal.aborted) status.textContent = result === 'applied'
        ? checkpoint ? 'Cópia de segurança gravada neste navegador.' : 'Alteração registrada.'
        : result === 'ignored' ? 'A propriedade ou o estoque mudou. Confira os dados.' : 'Não foi possível confirmar a gravação. Tente novamente.'
    } finally {
      applying = false
      if (!signal.aborted) render()
    }
  }

  function show() {
    if (dialog.open || !campaign.ready || !world.usable()) return
    world.focus()
    select.value = world.site() ?? select.value
    status.textContent = ''
    render()
    dialog.showModal()
  }

  function hide() {
    if (applying) return
    dialog.close()
    world.focus()
  }

  open.addEventListener('click', show, { signal })
  close.addEventListener('click', hide, { signal })
  select.addEventListener('change', render, { signal })
  dialog.addEventListener('cancel', event => {
    event.preventDefault()
    hide()
  }, { signal })

  return {
    show,
    update() { open.disabled = !dialog.open && (!campaign.ready || !world.usable()) },
    dispose() { dialog.close(); open.hidden = true },
  }
}

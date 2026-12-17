export function createCombatHud() {
  const action = document.querySelector<HTMLButtonElement>('#combat-action')!
  const panel = document.querySelector<HTMLElement>('#combat-hud')!
  const reticle = document.querySelector<HTMLElement>('#combat-reticle')!
  const ammo = document.querySelector<HTMLElement>('#combat-ammo')!
  const target = document.querySelector<HTMLElement>('#combat-remaining')!
  const stamina = document.querySelector<HTMLElement>('#combat-stamina')!
  const energy = document.querySelector<HTMLMeterElement>('#energy-meter')!
  const energyLabel = document.querySelector<HTMLElement>('#energy-label')!
  const message = document.querySelector<HTMLElement>('#combat-message')!
  action.hidden = false
  function label(element:HTMLElement, text:string) {
    if (element.textContent !== text) element.textContent = text
  }
  function show(element:HTMLElement, visible:boolean) {
    if (element.hidden === visible) element.hidden = !visible
  }

  return {
    action,
    announce(text: string) { if (message.textContent !== text) message.textContent = text },
    update(view: { hunt: boolean; active: boolean; aim: boolean; hit: boolean; available: boolean; ammo: string; targets: number; energy: number }) {
      show(action, !view.hunt)
      if (action.disabled === view.available) action.disabled = !view.available
      label(action, view.active ? 'Encerrar combate' : 'Treino de combate')
      show(panel, view.active || !!message.textContent)
      show(reticle, view.aim)
      reticle.classList.toggle('hit', view.hit)
      label(ammo, view.ammo)
      label(target, view.active ? `${view.hunt ? 'Criaturas ativas' : 'Ecos restantes'} · ${view.targets}` : '')
      if (energy.value !== view.energy) energy.value = view.energy
      const campaign = document.body.classList.contains('campaign-ui')
      show(energyLabel, campaign && view.active)
      show(stamina, !campaign)
      label(stamina, view.active ? `Fôlego · ${view.energy}%` : '')
    },
  }
}

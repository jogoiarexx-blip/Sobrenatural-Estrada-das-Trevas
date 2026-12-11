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

  return {
    action,
    announce(text: string) { if (message.textContent !== text) message.textContent = text },
    update(view: { hunt: boolean; active: boolean; aim: boolean; hit: boolean; available: boolean; ammo: string; targets: number; energy: number }) {
      action.hidden = view.hunt
      action.disabled = !view.available
      action.textContent = view.active ? 'Encerrar combate' : 'Treino de combate'
      panel.hidden = !view.active && !message.textContent
      reticle.hidden = !view.aim
      reticle.classList.toggle('hit', view.hit)
      ammo.textContent = view.ammo
      target.textContent = view.active ? `${view.hunt ? 'Criaturas ativas' : 'Ecos restantes'} · ${view.targets}` : ''
      energy.value = view.energy
      const campaign = document.body.classList.contains('campaign-ui')
      energyLabel.hidden = !campaign || !view.active
      stamina.hidden = campaign
      stamina.textContent = view.active ? `Fôlego · ${view.energy}%` : ''
    },
  }
}

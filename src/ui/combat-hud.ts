export function createCombatHud() {
  const action = document.querySelector<HTMLButtonElement>('#combat-action')!
  const panel = document.querySelector<HTMLElement>('#combat-hud')!
  const reticle = document.querySelector<HTMLElement>('#combat-reticle')!
  const ammo = document.querySelector<HTMLElement>('#combat-ammo')!
  const target = document.querySelector<HTMLElement>('#combat-remaining')!
  const stamina = document.querySelector<HTMLElement>('#combat-stamina')!
  const message = document.querySelector<HTMLElement>('#combat-message')!
  action.hidden = false

  return {
    action,
    announce(text: string) { if (message.textContent !== text) message.textContent = text },
    update(view: { active: boolean; aim: boolean; hit: boolean; available: boolean; ammo: string; targets: number; energy: number }) {
      action.disabled = !view.available
      action.textContent = view.active ? 'Encerrar combate' : 'Treino de combate'
      panel.hidden = !view.active && !message.textContent
      reticle.hidden = !view.aim
      reticle.classList.toggle('hit', view.hit)
      ammo.textContent = view.ammo
      target.textContent = view.active ? `Ecos restantes · ${view.targets}` : ''
      stamina.textContent = view.active ? `Fôlego · ${view.energy}%` : ''
    },
  }
}

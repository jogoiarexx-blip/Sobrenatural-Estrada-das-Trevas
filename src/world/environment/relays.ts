import type { Point } from '../training-ground'

export const relays = [
  { x: -6, z: -88, area: 'antes do Motel Alvorada', message: 'Uma menina sussurra “a fazenda”. A gravação traz a data de amanhã.' },
  { x: -6, z: -780, area: 'antes da Fazenda Holloway', message: 'Sam reconhece o ruído da ponte. Uma segunda voz repete a placa do carro.' },
  { x: -6, z: -1150, area: 'entre a igreja e a ponte', message: 'Bob corta a transmissão. A menina responde pelo rádio desligado. A equipe recuperou peças de manutenção.' },
] as const

export function relayInRange(point: Point, stage: number, radius: number) {
  const relay = relays[stage]
  return !!relay && Math.hypot(point.x - relay.x, point.z - relay.z) <= radius
}

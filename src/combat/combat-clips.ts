import { meleeImpact, meleeTime } from './maneuvers'
import { AnimationClip, NumberKeyframeTrack } from 'three'
import type { WeaponId } from './arsenal'

function arms(name: string, right: number[], left: number[], times: number[]) {
  return new AnimationClip(name, 1, [
    new NumberKeyframeTrack('arm-right.rotation[x]', times, right),
    new NumberKeyframeTrack('arm-left.rotation[x]', times, left),
    new NumberKeyframeTrack('arm-right.rotation[z]', times, right.map(() => 0.05)),
    new NumberKeyframeTrack('arm-left.rotation[z]', times, left.map(() => -0.17)),
  ])
}

export const combatClips = {
  aim: arms('mira', [-1.47, -1.47], [-1.05, -1.05], [0, 1]),
  fire: arms('pulso', [-1.47, -1.82, -1.47], [-1.05, -1.27, -1.05], [0, 0.21, 1]),
  reload: arms('recarga', [-1.42, -0.73, -0.93, -1.44], [-1.03, -0.84, -1.4, -1.03], [0, 0.26, 0.72, 1]),
  melee: arms('golpe', [-0.4, 0.51, -1.85, -0.35], [-0.55, -0.64, -0.37, -0.32], [0, 0.09 / meleeTime, meleeImpact / meleeTime, 1]),
  dodge: new AnimationClip('esquiva', 1, [
    new NumberKeyframeTrack('spine.position[y]', [0, 0.43, 1], [1, 0.69, 1]),
    new NumberKeyframeTrack('spine.rotation[x]', [0, 0.54, 1], [0, 0.45, 0]),
    new NumberKeyframeTrack('leg-left.rotation[x]', [0, 0.54, 1], [0, 0.95, 0]),
    new NumberKeyframeTrack('leg-right.rotation[x]', [0, 0.54, 1], [0, -0.52, 0]),
  ]),
} as const

export type CombatPose = { clip: keyof typeof combatClips; progress: number; weapon?: WeaponId; aiming?: boolean }

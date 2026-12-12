import { nearbyObstacles, trainingGround } from '../world/training-ground'
import type { Point, Rectangle } from '../world/training-ground'

export interface CarPose extends Point {
  yaw: number
}

export const carHalfWidth = 0.97
export const carHalfLength = 2.31

export function pointFromCar(pose: CarPose, local: Point): Point {
  const cosine = Math.cos(pose.yaw)
  const sine = Math.sin(pose.yaw)
  return {
    x: pose.x + local.x * cosine + local.z * sine,
    z: pose.z - local.x * sine + local.z * cosine,
  }
}

export function distanceToCar(pose: CarPose, point: Point): number {
  const dx = point.x - pose.x
  const dz = point.z - pose.z
  const cosine = Math.cos(pose.yaw)
  const sine = Math.sin(pose.yaw)
  const x = Math.abs(dx * cosine - dz * sine)
  const z = Math.abs(dx * sine + dz * cosine)
  return Math.hypot(Math.max(0, x - carHalfWidth), Math.max(0, z - carHalfLength))
}

export function fitsInTrainingArea(pose: CarPose, ground = trainingGround): boolean {
  const cosine = Math.cos(pose.yaw)
  const sine = Math.sin(pose.yaw)
  const extentX = carHalfWidth * Math.abs(cosine) + carHalfLength * Math.abs(sine)
  const extentZ = carHalfWidth * Math.abs(sine) + carHalfLength * Math.abs(cosine)
  if (pose.x - extentX < ground.bounds.minX || pose.x + extentX > ground.bounds.maxX ||
      pose.z - extentZ < ground.bounds.minZ || pose.z + extentZ > ground.bounds.maxZ) return false
  for (const box of nearbyObstacles(ground, pose.z - extentZ, pose.z + extentZ)) {
    if (overlapsCar(pose, box, cosine, sine, extentX, extentZ)) return false
  }
  return true
}

export function overlapsCar(pose: CarPose, box: Rectangle,
  cosine = Math.cos(pose.yaw), sine = Math.sin(pose.yaw),
  extentX = carHalfWidth * Math.abs(cosine) + carHalfLength * Math.abs(sine),
  extentZ = carHalfWidth * Math.abs(sine) + carHalfLength * Math.abs(cosine)): boolean {
  const halfX = (box.maxX - box.minX) / 2
  const halfZ = (box.maxZ - box.minZ) / 2
  const dx = box.minX + halfX - pose.x
  const dz = box.minZ + halfZ - pose.z
  // Testa os dois eixos da pista e os dois eixos locais do carro.
  return Math.abs(dx) < extentX + halfX && Math.abs(dz) < extentZ + halfZ &&
    Math.abs(dx * cosine - dz * sine) < carHalfWidth + halfX * Math.abs(cosine) + halfZ * Math.abs(sine) &&
    Math.abs(dx * sine + dz * cosine) < carHalfLength + halfX * Math.abs(sine) + halfZ * Math.abs(cosine)
}

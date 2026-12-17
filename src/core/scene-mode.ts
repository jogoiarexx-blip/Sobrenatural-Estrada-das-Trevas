import type { Frustum } from 'three'
export interface SceneMode {
  loaded?:Promise<void>
  afterRender?():void
  drawStreet?(frustum:Frustum):void
  step(elapsed: number): void
  reset(): void
  placeCamera(alpha: number): { z: number; direction: number; routeZ?: number; interior?: boolean; darkness?:number }
  dispose(): void
}

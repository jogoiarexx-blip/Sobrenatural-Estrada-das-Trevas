export interface SceneMode {
  step(elapsed: number): void
  reset(): void
  placeCamera(alpha: number): { z: number; direction: number }
  dispose(): void
}

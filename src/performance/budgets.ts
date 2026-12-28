export const budgets = {
  sectorSize: 128,
  lookAheadSeconds: 4,
  nearSectors: 2,
  farSectors: 4,
  sectorWorkMs: 2,
  sectorCacheBytes: 16 * 1024 * 1024,
  sectorCacheCount: 4,
  frameP95Ms: 33.3,
  frameP99Ms: 50,
  drawCalls: 300,
  triangles: 500_000,
  estimatedVramBytes: 1.5 * 1024 ** 3,
  initialDownloadBytes: 50_000_000,
  heapBytes: 400_000_000,
} as const

export const profiles = {
  low: { scale: 0.8, anisotropy: 2 },
  medium: { scale: 0.9, anisotropy: 4 },
  high: { scale: 1, anisotropy: 8 },
  ultra: { scale: 1.15, anisotropy: 16 },
} as const

export type Quality = keyof typeof profiles

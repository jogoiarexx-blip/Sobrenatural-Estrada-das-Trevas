import type { Page } from '@playwright/test'
import { bunker } from '../../src/world/region/places'
import { roadNodes } from '../../src/world/region/roads'
import { walkTo } from './walk'

// Cross the forecourt at the GPS turn. Sprinting alongside the wall can
// clip the corner when two successive HUD samples are far apart.
export async function approachBunker(page:Page) {
  const door=bunker.doors[0]!.outside
  await walkTo(page,'z',roadNodes.bunker.z,true)
  await walkTo(page,'x',door.x)
  await walkTo(page,'z',door.z)
}

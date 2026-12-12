import type { HunterId } from '../characters/exploration'

// Original profile icons. No network request or additional WebGL texture.
export function hunterPortrait(id: HunterId) {
  const ns = 'http://www.w3.org/2000/svg'
  const icon = document.createElementNS(ns, 'svg')
  icon.setAttribute('viewBox', '0 0 40 44')
  function path(fill: string, d: string) {
    const element = document.createElementNS(ns, 'path')
    element.setAttribute('d', d)
    element.setAttribute('fill', fill)
    icon.append(element)
  }
  const bob = id === 'bob', sam = id === 'sam'
  path(sam ? '#405756' : bob ? '#585b43' : '#624735', 'M0 0H40V44H0Z')
  if (sam) path('#2e2320','M8 19Q3 3 23 3Q36 4 35 21L38 31L4 34Z')
  path('#b68161','M14 25H26V36H14Z')
  path(sam ? '#dcb38b' : bob ? '#d2a482' : '#bc8664','M8 14L11 8H28L32 14L30 25L23 31H17L10 25Z')
  path('#895c49','M20 12L30 12L29 24L23 30H19L24 23L20 22Z')
  path('#302722','M11 16L18 17V19L12 18ZM22 17L29 16L28 18L22 19ZM17 25H24V26H17Z')
  if (bob) {
    path('#c8c2aa','M9 18L14 24L20 22L27 24L31 19L29 28L23 34H16L10 28ZM17 26H24V25H17Z')
    path('#353c31','M7 14L10 6L18 3L29 5L32 12L38 15L9 16Z')
    path('#d4aa69','M16 7H24V11H16Z')
  } else if (sam) path('#342524','M7 26L5 15L10 5L24 3L33 8L35 26L30 21L24 9L15 15L10 15Z')
  else path('#342721','M8 20L6 9L12 10L10 4L19 6L26 3L33 10L31 20L27 11L12 14Z')
  path(sam ? '#739895' : bob ? '#828955' : '#3e484e','M0 44V39L12 31L20 39L28 31L40 39V44Z')
  path('#252c2b','M7 33L12 29L20 39L28 29L34 34L26 44H15Z')
  return icon
}

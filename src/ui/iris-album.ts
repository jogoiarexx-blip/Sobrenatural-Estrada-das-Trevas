import { exposureDistance, plates } from '../missions/negatives'
import type { Plate } from '../missions/negatives'
import { composePlate } from '../world/blackwood/iris-fixtures'
import type { Piece } from '../world/blackwood/room-fixtures'

// Reconstruct the contact print from the scenery when the album opens.
// No screenshot data is kept in IndexedDB or read back from WebGL.
function print(plate: Plate) {
  const pieces: Piece[] = []
  composePlate(plate, pieces, pieces, pieces)
  const paper = document.createElement('canvas')
  paper.width = paper.height = 240
  const ctx = paper.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#19161a'
  ctx.fillRect(0, 0, 240, 240)
  pieces.sort((a, b) => a.z + a.d / 2 - (b.z + b.d / 2))
  for (const { x, y, w, h, tint } of pieces) {
    ctx.fillStyle = '#' + tint.toString(16).padStart(6, '0')
    ctx.fillRect(Math.round(120 + 100 * (x - plate.x - w / 2)), Math.round(293 - 100 * (y + h / 2)),
      Math.ceil(w * 100), Math.ceil(h * 100))
  }
  const image = document.createElement('img')
  image.alt = ''
  image.src = paper.toDataURL()
  return image
}

export function createAlbum(mask: number) {
  const album = document.createElement('details')
  const summary = document.createElement('summary')
  summary.textContent = 'Álbum do Foto Íris'
  album.append(summary)
  album.addEventListener('toggle', () => {
    for (const plate of plates) {
      if (!(mask & plate.bit)) continue
      const row = document.createElement('figure')
      const caption = document.createElement('figcaption')
      const label = document.createElement('strong')
      label.textContent = plate.label + ' · ' + exposureDistance(plate) + ' m'
      const text = document.createElement('p')
      text.textContent = plate.note
      caption.append(label, text)
      const image = print(plate)
      if (image) {
        row.append(image)
        const flip = document.createElement('button')
        flip.type = 'button'
        flip.textContent = 'Virar a chapa'
        flip.setAttribute('aria-label', 'Virar a chapa · ' + plate.label)
        flip.setAttribute('aria-pressed', 'false')
        flip.onclick = () => {
          const flipped = row.classList.toggle('iris-flipped')
          flip.setAttribute('aria-pressed', String(flipped))
          flip.textContent = flipped ? 'Ver original' : 'Virar a chapa'
          flip.setAttribute('aria-label', flip.textContent + ' · ' + plate.label)
        }
        caption.append(flip)
      }
      row.append(caption)
      album.append(row)
    }
  }, { once: true })
  return album
}

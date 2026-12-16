import type { SpeciesId } from '../investigation/case-file'
import type { HuntSite } from './catalog'
import type { Cue } from '../audio/effects'

export const traces = {
  frost: { name: 'Cristais de gelo', color: 0x92e3ff, sound: 'ice' },
  key: { name: 'Chave marcada', color: 0xffcf77, sound: 'switch' },
  bite: { name: 'Perfurações duplas', color: 0xff8797, sound: 'puncture' },
  ledger: { name: 'Folha de ponto', color: 0xffd89b, sound: 'drawer' },
  tracks: { name: 'Pegadas', color: 0xffbb70, sound: 'prints' },
  badge: { name: 'Crachá rasgado', color: 0x93dfbf, sound: 'shutter' },
  seal: { name: 'Selo partido', color: 0xd3a2ff, sound: 'fracture' },
  voice: { name: 'Voz gravada', color: 0x7ae5d6, sound: 'whisper' },
  bark: { name: 'Cortes no tronco', color: 0xffad70, sound: 'scratch' },
  pulse: { name: 'Pulso sob o gelo', color: 0x91d6ff, sound: 'heartbeat' },
  radio: { name: 'Rádio', color: 0xadcef7, sound: 'tuning' },
  bag: { name: 'Bagagem', color: 0xe1be93, sound: 'caseZip' },
  note: { name: 'Relato escrito', color: 0xf2d39b, sound: 'paper' },
} as const satisfies Record<string, { name: string; color: number; sound: Cue }>
export type Trace = keyof typeof traces

export const fieldNotes = {
  fantasma: {
    deduction: 'O frio acompanha a chave. Quando a aparição some, a geada denuncia onde ela vai voltar.',
    alternate: 'A camareira trocou a chave de bolso. O gelo mudou de lado com ela.',
  },
  vampiro: {
    deduction: 'Um vigia o ninho enquanto o outro persegue. Quando o primeiro recua para se curar, eles trocam de papel.',
    alternate: 'O vigia anotou dois vultos. Um voltava mancando, o outro saía, sempre pela mesma porta.',
  },
  lobisomem: {
    deduction: 'Depois da transformação, ele abaixa os ombros e dispara em linha reta. Não consegue virar durante a corrida.',
    alternate: 'Na curva da estrada, as pegadas seguem em frente e terminam na cerca quebrada.',
  },
  demonio: {
    deduction: 'A voz fixa uma maldição no chão. Saia do círculo violeta antes que ele se feche. O banimento interrompe o efeito.',
    alternate: 'A testemunha saiu da marca violeta. Um instante depois o chão escureceu onde ela estava.',
  },
  wendigo: {
    deduction: 'A voz repetida é uma imitação. A criatura contorna a clareira e volta pelo outro lado. A luz corta o engano.',
    alternate: 'A vítima ouviu o próprio pedido de socorro à esquerda. As marcas surgiram à direita.',
  },
} satisfies Record<SpeciesId, { deduction: string; alternate: string }>

// A terceira pista é uma segunda fonte para a mesma conclusão.
export function remainingSigns(site: HuntSite, mask: number) {
  return site.signs?.filter((sign, index) => sign && !(mask & (index === 0 ? 1 : 6))) ?? []
}

export function traceRecord(site: HuntSite, mask: number) {
  const lines: { label:string; text:string }[] = []
  site.signs?.forEach((sign, i) => {
    if (sign && (mask & (1 << i))) lines.push({ label:traces[sign.kind].name, text:sign.text })
  })
  if ((mask & 1) && (mask & 6)) lines.push({label:'Conclusão',text:fieldNotes[site.species].deduction})
  return lines
}

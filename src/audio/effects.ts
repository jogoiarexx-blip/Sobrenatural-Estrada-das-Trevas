import type { CampaignAction } from '../missions/campaign'

// Shape, start/end frequency, decay in seconds, peak gain, offset and attack.
// Grain sweeps a band of noise. Other layers are short pitched transients.
type Layer = readonly ['grain' | 'sine' | 'triangle' | 'square', number, number, number, number, number?, number?]
const grain = (a:number,b:number,t:number,v:number,delay=0):Layer => ['grain',a,b,t,v,delay]
const tone = (a:number,b:number,t:number,v:number,delay=0):Layer => ['sine',a,b,t,v,delay]
const tick = (hz:number,d=0):Layer => ['triangle',hz,hz*.35,.065,.10,d]
const radio = (a:number,b:number):Layer[] => [grain(1800,620,.16,.13),tone(a,a,.12,.077,.03),tone(b,b,.20,.068,.14)]
export const effects = {
  radioDrift:[grain(2400,650,.38,.21),tone(903,430,.28,.043,.09),grain(750,1900,.54,.14,.34),tone(85,49,1.4,.11)],
  roadWhisper:[grain(1200,420,.8,.14),tone(305,175,1,.045,.14),grain(780,320,.65,.08,.73)],
  nightBird:[tone(534,420,.29,.049),tone(409,359,.53,.043,.42)],
  thunder:[grain(170,44,1.89,.55),tone(62,27,1.77,.11)],
  click:[tick(375)],
  floor:[tone(172,72,.17,.12),grain(1350,390,.19,.14),tick(265,.055)],
  earth:[grain(480,160,.22,.37),grain(4750,900,.25,.12,.046),tone(82,44,.11,.07)],
  road:[tone(137,50,.12,.13),grain(2400,300,.135,.17),grain(3700,1780,.08,.092,.066)],
  door:[tick(920),grain(258,800,.36,.16,.04),tone(253,425,.42,.043,.075),tone(115,39,.24,.18,.28)],
  drawer:[grain(550,1320,.35,.22),grain(2150,500,.13,.10,.24),tick(255,.27)],
  switch:[tick(1170),grain(5400,1680,.05,.13,.032)],
  shutter:[grain(3620,770,.08,.24),tick(1280),tick(478,.089),grain(2240,350,.14,.18,.102)],
  record:[grain(4620,730,.27,.2),tone(635,655,.21,.06,.09),tone(980,980,.33,.06,.18)],
  winch:[grain(440,95,.89,.16),tone(62,132,.55,.09),tick(150,.63),tick(490,.76)],
  surge:[grain(80,840,.75,.24),tone(74,45,.96,.19),grain(1350,240,.44,.19,.32)],
  chain:[tick(1120),tone(889,853,.64,.07),tick(640,.15),grain(2900,610,.24,.1)],
  splash:[grain(410,1150,.13,.12),grain(1970,436,.32,.12,.055)],
  breaker:[grain(1500,280,.16,.21),tick(390),tick(125,.1),tone(68,115,.61,.094,.14)],
  rattle:[grain(380,125,.22,.21),tick(560),tick(350,.18),grain(460,170,.32,.16,.29)],
  meter:[tone(905,905,.071,.075)], whistle:[tone(488,462,.41,.087),tone(733,697,.37,.046),grain(1010,590,.29,.104)],
  emf:radio(936,1245), Grave:[tone(294,294,.66,.15)], Médio:[tone(370,370,.66,.15)], Agudo:[tone(554,554,.66,.15)],
  water:[grain(1100,3500,.66,.16),tone(620,1380,.13,.05),tone(435,958,.18,.041,.21)],
  rail:[grain(233,145,.29,.25),tone(167,51,.28,.15),tone(743,650,.46,.045)],
  ignition:[grain(870,117,.29,.25),tone(51,119,.56,.17,.10),tone(120,46,.59,.09,.36)],
  carDoor:[tick(385),grain(718,190,.18,.28,.08),tone(125,37,.29,.21,.085),tick(632,.155)],
  brake:[grain(4200,815,.43,.10),tone(865,370,.4,.026)],
  impact:[grain(1310,200,.35,.34),tone(130,29,.43,.26),tick(681,.12)],
  fuel:[grain(520,1430,.62,.26),tone(240,440,.19,.05,.18),tone(360,674,.22,.05,.34),tick(670,.55)],
  repair:[tick(947),tick(564,.09),grain(3800,500,.37,.23,.19),tick(710,.47)],
  cash:[tick(1127),tone(1440,1440,.31,.077,.05),tone(1870,1870,.43,.06,.135)],
  rest:[tone(330,330,.68,.067),tone(494,494,.74,.064,.20),tone(659,659,.79,.05,.38)],
  aid:[grain(3130,570,.25,.14),tone(329,329,.27,.068,.06),tone(493,493,.44,.065,.20)],
  jim:radio(221,332), sam:radio(370,555), bob:radio(294,196), order:radio(480,415),
  phone:[tone(440,440,.34,.046),tone(481,481,.34,.046),tone(440,440,.36,.046,.37),tone(481,481,.36,.046,.37)],
  tuning:[grain(740,2940,.45,.25),tone(554,554,.25,.09,.06),tone(294,294,.25,.09,.36),tone(370,370,.33,.09,.66)],
  error:[tone(170,130,.21,.095),tone(134,85,.27,.078,.16)],
  success:[tone(247,247,.42,.093),tone(370,370,.56,.082,.13),tone(494,494,.85,.07,.26)],
  gps:radio(494,740), voice:[grain(2500,1080,.15,.12),tick(328)],
  dodge:[grain(470,2130,.24,.21)], swing:[grain(1885,166,.31,.3),tone(143,43,.23,.14,.13)],
  pulse:[tone(349,43,.31,.2),grain(4800,580,.27,.27),tone(106,34,.37,.13,.04)],
  scatter:[grain(2500,133,.43,.34),tone(151,37,.44,.25),grain(1280,210,.31,.18,.10)],
  reload:[tick(724),grain(1850,380,.27,.17,.095),tick(381,.35)],
  hurt:[tone(89,38,.34,.19),grain(919,179,.29,.17),tone(86,39,.29,.13,.22)],
  paper:[grain(3700,2400,.16,.17),grain(2750,3400,.29,.14,.13)],
  caseZip:[grain(350,3100,.44,.2),tick(1560,.32)],
  ice:[grain(7200,3100,.31,.17),tone(1650,1480,.42,.067),tone(2290,2120,.34,.047,.16)],
  prints:[grain(450,165,.17,.3),grain(485,162,.16,.26,.21),grain(495,170,.14,.22,.34)],
  puncture:[tone(233,71,.24,.18),tone(204,64,.28,.16,.165)],
  scratch:[grain(1820,720,.19,.21),grain(2160,930,.17,.2,.13),grain(2670,780,.29,.17,.26)],
  fracture:[tone(170,59,.48,.18),tick(2350,.04),tick(1670,.135),grain(4200,540,.43,.12,.12)],
  whisper:[grain(1350,680,.45,.25),tone(322,202,.45,.06),grain(1350,680,.45,.18,.52),tone(322,202,.45,.045,.52)],
  heartbeat:[tone(105,42,.21,.23),tone(88,41,.16,.21,.19),tone(105,42,.21,.17,.6),tone(88,41,.16,.16,.79)],
  wendigo:[['triangle',615,138,1.2,.105,0,.14],grain(2570,370,.92,.21)],
  fantasma:[['sine',340,760,1.45,.083,0,.29],['sine',344,753,1.5,.061,0,.32]],
  lobisomem:[['triangle',216,485,1.15,.097,0,.26],tone(480,169,.94,.074,.57)],
  vampiro:[grain(6900,1200,.71,.24),tone(186,76,.33,.15,.23),tone(145,63,.32,.14,.43)],
  demonio:[['triangle',110,43,1.4,.12],tone(131,50,1.29,.1),grain(1170,190,1,.13)],
} as const satisfies Record<string, readonly Layer[]>
export type Cue = keyof typeof effects
export function layers(name: Cue): readonly Layer[] { return effects[name] }

export function cue(name: Cue, pan = 0, volume = 1, rate = 1) {
  document.dispatchEvent(new CustomEvent('sound-effect', { detail: { name, pan, volume, rate } }))
}

// Only committed transactions produce a confirmation. Autosaves are silent.
export function receiptSound(command: CampaignAction): Cue | undefined {
  switch (command.type) {
    case 'market':
      switch (command.action.kind) {
        case 'road': return
        case 'buy': case 'sell': return 'cash'
        case 'use': case 'aid': return 'aid'
        case 'fuel': case 'topup': return 'fuel'
        default: return command.action.kind
      }
    case 'pact': return command.kind === 'settle' ? 'success' : command.kind === 'assign' ? 'order' : 'record'
    case 'overnight': return 'rest'
    case 'workshop': return 'repair'
    case 'fixed-evidence': case 'evidence': case 'read': case 'relay': return 'record'
    case 'story': return command.action.kind === 'sign' ? 'record' : 'success'
    case 'accept': case 'sponsored': case 'network': case 'property': return 'order'
    case 'road-event': return 'aid'
    case 'fixed-settle': case 'settle': return 'success'
  }
}

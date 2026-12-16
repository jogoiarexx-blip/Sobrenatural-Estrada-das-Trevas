import { BufferGeometry, Color, Float32BufferAttribute } from 'three'

type Point = [number, number, number]
const ink = 0x0c1015, black = 0x141c24, blue = 0x22303c
const chrome = 0xcdd3d4, nickel = 0x828c95, light = 0xe9e8df

// Build contiguous indexed batches once, with hard creases at folded edges.
export class Panels {
  private positions: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private tint = new Color()

  triangle(a: Point, b: Point, c: Point, paint: number) {
    const i = this.positions.length / 3
    this.tint.setHex(paint)
    this.positions.push(...a, ...b, ...c)
    for (let k = 0; k < 3; k++) this.colors.push(this.tint.r, this.tint.g, this.tint.b)
    this.indices.push(i, i + 1, i + 2)
  }

  face(a: Point, b: Point, c: Point, d: Point, paint: number) {
    const i = this.positions.length / 3
    this.tint.setHex(paint)
    this.positions.push(...a, ...b, ...c, ...d)
    for (let k = 0; k < 4; k++) this.colors.push(this.tint.r, this.tint.g, this.tint.b)
    this.indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }

  // Join matching edges of two profiles. The last edge stays open.
  strip(a: Point[], b: Point[], color: number) {
    for (let i = 1; i < a.length; i++) this.face(a[i-1]!, b[i-1]!, b[i]!, a[i]!, color)
  }

  bar(x: number, y: number, z: number, w: number, h: number, d: number, color: number) {
    const profile = (s: number): Point[] => [
      [x+s*w/2, y-h/2, z+d/2], [x+s*w/2, y+h/2, z+d/2], [x+s*w/2, y+h/2, z-d/2],
      [x+s*w/2, y-h/2, z-d/2], [x+s*w/2, y-h/2, z+d/2],
    ]
    const l = profile(-1), r = profile(1)
    this.strip(l, r, color)
    this.face(l[0]!, l[1]!, l[2]!, l[3]!, color)
    this.face(r[3]!, r[2]!, r[1]!, r[0]!, color)
  }

  build() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    geometry.setIndex(this.indices)
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    return geometry
  }
}

export const axles = [-1.36, 1.34]
export const tyreRadius = .35

export function buildSedan() {
  const shell = new Panels(), glass = new Panels(), lamps = new Panels(), rear = new Panels()
  // Width, shoulder and deck follow the waistline between the front and rear overhangs.
  const arch = .391
  const stations = [-2.21, -2.09, -1.104, -.96, -.52, 0, .59, .895, 1.384, 1.85, 2.12, 2.205]
  for (const axle of axles) for (let i = 0; i <= 12; i++) stations.push(axle + arch * Math.cos(Math.PI * i / 12))
  stations.sort((a,b) => a-b)
  const profiles = stations.map(z => {
    const end = Math.max(0, Math.abs(z) - 1.88)
    const bow = Math.cos(z * 2.13)
    const w = .928 - .02 * bow - end * .13
    const y = .966 - .032 * bow - end * .18
    const gap = Math.min(...axles.map(a => Math.abs(z-a)))
    const edge = gap > arch + .0001 ? .299 : .412 + Math.sqrt(Math.max(0, arch*arch - gap*gap))
    return { w, y, z, edge }
  })
  for (const side of [-1,1]) {
    let previous: Point[] | undefined
    let lip: Point[] | undefined
    for (const {w, y, z, edge} of profiles) {
      const profile: Point[] = [
        [0,y-.017,z], [side*.52,y-.024,z], [side*.64,y-.005,z], [side*.78,y,z], [side*(w-.089),y,z],
        [side*(w-.036),y-.019,z], [side*w,y-.082,z], [side*(w+.004),y-.126,z],
        [side*(w-.008),.815,z], [side*(w-.038),edge,z], [side*.705,edge,z],
      ]
      if (previous) {
        // Continue the door shoulders through the cabin, but stop the deck at the glass.
        const first = previous[0]![2] >= -1.104 && z <= 1.384 ? 3 : 0
        shell.strip(previous.slice(first), profile.slice(first), black)
      }
      previous = profile
      const nextLip: Point[] = [[side*(w-.033), edge,z], [side*(w-.031),edge+.019,z]]
      if (lip && Math.abs(lip[0]![1] - edge) < .16) shell.strip(lip, nextLip, nickel)
      lip = nextLip
    }
    for (let i=1; i<profiles.length; i++) {
      const a=profiles[i-1]!, b=profiles[i]!
      const crease = ({w,y,z}:typeof a): Point[] => [[side*(w+.008),y-.104,z],[side*(w+.008),y-.087,z]]
      shell.strip(crease(a),crease(b),chrome)
    }
    // Door cuts, lock buttons, lower rub rail and the two handles on each side.
    for (const z of [-.924,.045,.918]) {
      const x = side * (.928 - .02 * Math.cos(z * 2.13))
      shell.face([x,.892,z],[x,.892,z+.013],[x-side*.035,.318,z+.013],[x-side*.035,.318,z],ink)
    }
    for (const z of [-.11,.795]) {
      const x = side*(.928 - .02 * Math.cos(z * 2.13))
      shell.bar(x,.791,z,.034,.027,.162,light)
      shell.bar(x,.76,z+.057,.034,.02,.02,chrome)
    }
    shell.bar(side*.913,.351,0,.022,.04,1.87,chrome)
    shell.bar(side*.88,1.005,-.705,.1,.03,.045,chrome)
    shell.bar(side*.908,1.05,-.733,.122,.081,.078,nickel)
    shell.bar(side*.908,1.05,-.686,.106,.068,.013,blue)
  }
  shell.bar(0,.314,0,1.58,.036,4.372,ink)
  shell.bar(0,.627,-1.113,1.58,.61,.036,ink)
  shell.bar(0,.627,1.364,1.58,.61,.036,ink)

  // Low hardtop with curved glass, broad swept sail panels and thin rain gutters.
  const roof = [
    [-1.104,.951,.766],[-.595,1.374,.688],[-.524,1.421,.668],[-.36,1.447,.662],
    [.33,1.457,.66],[.694,1.433,.662],[.776,1.41,.668],[1.384,.991,.773],
  ] as const
  const arc = ([z,y,w]: typeof roof[number]):Point[] =>
    [[-w,y,z],[-w+.053,y+.025,z],[0,y+.045,z],[w-.053,y+.025,z],[w,y,z]]
  for (let i=1; i<roof.length; i++) {
    const a = roof[i-1]!, b = roof[i]!
    const window = i === 1 || i === 7
    const front = arc(a), back = arc(b)
    if (window) glass.strip(front, back, 0x678997)
    else shell.strip(front, back, black)
    for (const s of [-1,1]) {
      const channel = ([z,y,w]: typeof a):Point[] => [[s*w,y+.006,z],[s*(w+.021),y-.022,z]]
      shell.strip(channel(a),channel(b),chrome)
    }
    if (window) {
      for (const line of [front,back]) shell.strip(line,line.map(([x,y,z])=>[x,y+.012,z+.017]),chrome)
    }
  }
  for (const s of [-1,1]) {
    const base:Point=[.793*s,.934,-1.086], top:Point=[.699*s,1.386,-.562]
    const c:Point=[.7*s,1.397,.63], d:Point=[.808*s,.968,1.055]
    glass.face(base,top,c,d,0x678997)
    shell.face(base,top,[.65*s,1.403,-.594],[.738*s,.954,-1.107],black)
    shell.face(c,d,[.777*s,.968,1.409],[.669*s,1.415,.774],blue)
    shell.face(c,d,[.81*s,.968,1.081],[.704*s,1.397,.659],chrome)
    shell.face(base,d,[d[0],d[1]+.036,d[2]],[base[0],base[1]+.036,base[2]],chrome)
    for (const z of [-.666,.048]) {
      const h = z<0?1.293:1.427
      shell.face([.81*s,.949,z],[.692*s,h,z],[.692*s,h,z+.021],[.81*s,.949,z+.021],nickel)
    }
  }

  // Front fascia. Four round recessed headlights and the horizontal grille.
  shell.bar(0,.671,-2.191,1.77,.475,.065,ink)
  for (let i=0;i<7;i++) shell.bar(0,.603+i*.044,-2.239,1.003,.018,.035,i%2?nickel:chrome)
  for (let i=-3;i<=3;i++) shell.bar(i*.149,.734,-2.248,.013,.293,.026,nickel)
  const ring = (x:number, r:number,z:number):Point[] => Array.from({length:21},(_,i)=>
    [x+Math.cos(i*Math.PI/10)*r,.738+Math.sin(i*Math.PI/10)*r,z])
  for (const s of [-1,1]) {
    for (const x of [.586,.794]) {
      shell.strip(ring(s*x,.111,-2.223),ring(s*x,.095,-2.261),chrome)
      shell.strip(ring(s*x,.095,-2.261),ring(s*x,.082,-2.244),nickel)
      lamps.strip(ring(s*x,.082,-2.247),ring(s*x,0,-2.266),0xffedbd)
    }
    lamps.bar(s*.714,.458,-2.252,.181,.051,.06,0xffb543)
  }
  // Two-tone grille surround, amber side markers, door mirror faces and wing guards.
  for (const side of [-1,1]) {
    shell.bar(.901*side,1.056,-.684,.119,.074,.019,chrome)
    shell.bar(.901*side,1.056,-.671,.102,.056,.01,0x617683)
    shell.bar(.466*side,.546,-2.277,.055,.207,.059,chrome)
    shell.bar(.472*side,.546,-2.309,.042,.134,.002,ink)
    shell.bar(.509*side,.742,-2.256,.014,.305,.017,chrome)
    lamps.bar(.91*side,.762,-1.93,.014,.029,.151,0xffab54)
    for (const y of [.566,.899]) shell.bar(.454*side,y,-2.252,.913,.015,.016,light)
  }
  shell.bar(0,.74,-2.269,.154,.038,.022,0xb64735)
  shell.bar(0,.74,-2.282,.028,.059,.006,light)
  // Inset tail panel, fluted red glass and three independent lenses per side.
  shell.bar(0,.652,2.186,1.775,.5,.06,black)
  shell.bar(0,.757,2.219,1.805,.226,.042,chrome)
  shell.bar(0,.757,2.246,1.76,.191,.026,ink)
  for (const s of [-1,1]) {
    for (const x of [.388,.574,.76]) {
      shell.bar(s*x,.757,2.26,.182,.159,.022,chrome)
      rear.bar(s*x,.757,2.277,.158,.134,.018,0xd22c1a)
      rear.bar(s*x,.782,2.29,.126,.032,.008,0xff7050)
    }
    lamps.bar(.611*s,.477,2.225,.139,.064,.1,0xf7deb1)
    shell.bar(s*.655,.296,2.146,.097,.079,.198,nickel)
    shell.bar(s*.655,.296,2.25,.076,.061,.017,ink)
    for (let i=0;i<3;i++) shell.bar(s*(.105+i*.054),.757,2.27,.024,.065,.021,chrome)
  }
  for (const s of [-1,1]) {
    shell.bar(0,.533,2.21*s,1.852,.129,.172,nickel)
    shell.bar(0,.565,2.257*s,1.88,.049,.092,light)
    shell.bar(0,.896,2.222*s,1.812,.032,.061,chrome)
    for (const side of [-1,1]) shell.bar(.885*side,.529,2.077*s,.109,.126,.319,chrome)
    shell.bar(0,.476,2.291*s,.387,.176,.026,ink)
    lamps.bar(0,.476,2.307*s,.33,.138,.005,0xe7cf97)
    for (let i=-2;i<=2;i++) shell.bar(.054*i,.477,2.3095*s,.034,.073,.001,ink)
  }
  return { body: shell.build(), glass: glass.build(), front: lamps.build(), tail: rear.build() }
}

// Axis X, with a rolled tyre shoulder, polished dish, hub and five radial spokes.
export function buildWheel() {
  const wheel = new Panels()
  const ring = (x:number, r:number, n=20):Point[]=> Array.from({length:n+1},(_,i)=>
    [x, Math.cos(2*Math.PI*i/n)*r, Math.sin(2*Math.PI*i/n)*r])
  const rim = [[-.104,.001],[-.104,.308],[-.075,tyreRadius],[.065,tyreRadius],[.105,.315],
    [.115,.268],[.111,.235],[.122,.228],[.122,.208],[.085,.192],[.085,.001]] as const
  const colors=[ink,ink,0x212225,0x202226,0x181b1e,0x191b1e,nickel,light,chrome,ink]
  for (let i=1;i<rim.length;i++) {
    const a = rim[i-1]!, b = rim[i]!
    wheel.strip(ring(a[0],a[1]), ring(b[0],b[1]),colors[i-1]!)
  }
  for(let i=0;i<5;i++) {
    const point = (r:number,t:number):Point=>[.114,r*Math.cos(i*1.257+t),r*Math.sin(i*1.257+t)]
    wheel.face(point(.056,-.38),point(.205,-.14),point(.205,.14),point(.056,.38),chrome)
  }
  wheel.strip(ring(.118,.295),ring(.118,.285),0xafa999)
  wheel.strip(ring(.116,.085,10),ring(.147,.065,10),light)
  wheel.strip(ring(.147,.065,10),ring(.147,0,10),nickel)
  return wheel.build()
}

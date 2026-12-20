import {
  Float32BufferAttribute, AnimationClip, AnimationMixer, BoxGeometry, CylinderGeometry, Group, Mesh,
  MeshLambertMaterial, NumberKeyframeTrack, SphereGeometry,
} from 'three'
import type { JimModel } from './jim-model'
import { preferences } from '../ui/preferences'
import { surface } from '../world/surface-atlas'
import type { Texture, AnimationAction, BufferGeometry, Material } from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { hunterIds, hunters } from './exploration'
import type { HunterId } from './exploration'
import { combatClips } from '../combat/combat-clips'
import type { CombatPose } from '../combat/combat-clips'

const colors = {
  jim: { coat: 0x34373e, shirt: 0xb4ad9b, pants: 0x3a5063, hair: 0x513828 },
  sam: { coat: 0x426672, shirt: 0x88a8a9, pants: 0x424c54, hair: 0x3e2a22 },
  bob: { coat: 0x667442, shirt: 0xba9a60, pants: 0x63584b, hair: 0x929493 },
}

function swing(bone: string, times: number[], values: number[]): NumberKeyframeTrack {
  return new NumberKeyframeTrack(`${bone}.rotation[x]`, times, values)
}

// Clipes imutáveis compartilhados. Cada figura tem mixer e pivôs próprios.
const idle = new AnimationClip('idle', 2.4, [
  new NumberKeyframeTrack('spine.position[y]', [0, 1.2, 2.4], [1, 1.017, 1]),
  swing('head', [0, 1.2, 2.4], [0, -0.045, 0]),
  swing('arm-left', [0, 1.2, 2.4], [0.02, 0.075, 0.02]),
  swing('arm-right', [0, 1.2, 2.4], [-0.02, 0.035, -0.02]),
])

const stride = [0, 0.225, 0.45, 0.675, 0.9]
const walk = new AnimationClip('walk', 0.9, [
  new NumberKeyframeTrack('spine.position[y]', stride, [1, 1.032, 1, 1.032, 1]),
  new NumberKeyframeTrack('spine.rotation[y]', stride, [-.11, 0, .11, 0, -.11]),
  new NumberKeyframeTrack('head.rotation[y]', stride, [.085, 0, -.085, 0, .085]),
  new NumberKeyframeTrack('spine.rotation[z]', stride, [0, .034, 0, -.034, 0]),
  swing('leg-left', stride, [0.52, 0, -0.52, 0, 0.52]),
  swing('leg-right', stride, [-0.52, 0, 0.52, 0, -0.52]),
  swing('knee-left', stride, [.12, .65, .08, .09, .12]),
  swing('knee-right', stride, [.08, .09, .12, .65, .08]),
  swing('arm-left', stride, [-0.38, 0, 0.38, 0, -0.38]),
  swing('arm-right', stride, [0.38, 0, -0.38, 0, 0.38]),
])

export function createHunterViews(atlas?: Texture) {
  const reduced = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : undefined
  const box = new BoxGeometry()
  const bevelSource = new RoundedBoxGeometry(1, 1, 1, 1, .13)
  const bevel = mergeVertices(bevelSource)
  bevelSource.dispose()
  const limb = new CylinderGeometry(1, 0.85, 1, 10)
  const round = new SphereGeometry(1, 14, 9)
  const small = new SphereGeometry(1, 8, 5)
  const palette = new Map<number, MeshLambertMaterial>()
  const cloth = new MeshLambertMaterial({ vertexColors: true })
  const fabric = surface(new MeshLambertMaterial({ vertexColors: true }), atlas, 'cloth')
  const panels: BufferGeometry[] = []

  // One draw per animated joint. Keep independently hidden children separate.
  function pack(group: Group) {
    const parts: BufferGeometry[] = []
    for (const child of [...group.children]) {
      if (child instanceof Group) pack(child)
      else if (child instanceof Mesh) {
        if (group.name === 'spine' && child === group.children[0]) continue // Keep the shared torso and individual coat.
        child.updateMatrix()
        const part: BufferGeometry = child.geometry.clone().applyMatrix4(child.matrix)
        const colors = new Float32Array(part.getAttribute('position').count * 3)
        for (let i = 0; i < colors.length; i += 3) child.material.color.toArray(colors, i)
        part.setAttribute('color', new Float32BufferAttribute(colors, 3))
        parts.push(part)
        group.remove(child)
      }
    }
    if (!parts.length) return
    const panel = mergeGeometries(parts)!
    for (const part of parts) part.dispose()
    panels.push(panel)
    const leg = group.name.startsWith('leg-') || group.name.startsWith('knee-')
    group.add(new Mesh(panel, leg ? fabric : cloth))
  }
  const loading = new AbortController()
  const entries = hunterIds.map(id => [id, buildHunter(id)] as const)
  const views = new Map(entries)

  return {
    views,
    dispose() {
      loading.abort()
      for (const view of views.values()) {
        view.model?.dispose()
        view.mixer.stopAllAction()
        view.mixer.uncacheRoot(view.root)
        view.root.removeFromParent()
      }
      fabric.dispose()
      cloth.dispose()
      for (const geometry of [box, bevel, limb, round, small, ...panels]) geometry.dispose()
      for (const material of palette.values()) material.dispose()
    },
  }

  function material(color: number): Material {
    let value = palette.get(color)
    if (!value) {
      value = new MeshLambertMaterial({ color })
      if (Object.values(colors).some(item => item.coat === color)) surface(value, atlas, 'cloth')
      palette.set(color, value)
    }
    return value
  }

  function buildHunter(id: HunterId) {
    const root = new Group()
    root.name = id
    root.scale.set(hunters[id].broad, hunters[id].tall, 1)
    const skin = id === 'jim' ? 0xb98564 : id === 'sam' ? 0xd7a580 : 0xc49776
    const detailed = id !== 'jim'
    const boot = 0x242329
    const { coat, shirt, pants, hair } = colors[id]

    const spine = joint(root, 'spine', 0, 1)
    piece(spine, bevel, coat, [0, 0.23, 0], [detailed ? .64 : .70,.57,.41])
    piece(spine, box, shirt, [0, 0.25, 0.19], [0.155, 0.42, 0.043])
    piece(spine, box, boot, [0, -0.017, 0], [0.47, 0.083, 0.33])
    piece(spine, limb, skin, [0, 0.55, 0], [0.087, 0.11, 0.086])
    const head = joint(spine, 'head', 0, 0.683)
    piece(head, round, skin, [0, 0, 0], [0.15, 0.192, 0.133])
    piece(head, round, hair, [0, 0.09, -0.025], [0.155, 0.125, 0.135])
    const legs: Group[] = []
    const knees: Group[] = []
    const arms: Group[] = []
    const elbows: Group[] = []
    const weapon = new Group()
    weapon.visible = false
    const extension = new Group()
    weapon.add(extension)
    piece(weapon, box, 0x344c57, [0, -0.61, 0.04], [0.115, 0.24, 0.12])
    piece(weapon, box, 0x6eada9, [0, -0.72, 0.053], [0.126, 0.057, 0.132])
    piece(extension, box, 0x534945, [0, -0.77, 0.056], [0.145, 0.37, 0.144])
    piece(extension, box, 0xbb9264, [0, -0.93, 0.058], [0.15, 0.065, 0.15])
    for (const side of [-1, 1]) {
      if(detailed){
        piece(head, small, 0xc9c1af, [side*.052,.025,.122],[.027,.011,.009])
        piece(head, small, id==='sam'?0x526d5b:0x59606b,[side*.052,.025,.130],[.010,.010,.004])
        piece(head, box, hair,[side*.052,.041,.127],[.047,.009,.011]).rotation.z=-side*.10
      }else piece(head, box, boot, [side * 0.055, 0.025, 0.119], [0.025, 0.016, 0.019])
      const suffix = side < 0 ? 'left' : 'right'
      const arm = joint(spine, `arm-${suffix}`, side * 0.34, 0.42)
      arms.push(arm)
      arm.rotation.z = side * 0.14
      if(detailed){
        piece(arm, limb, coat,[0,-.122,0],[.102,.29,.099])
        const elbow=joint(arm,'elbow-'+suffix,0,-.27)
        elbows.push(elbow)
        piece(elbow,small,coat,[0,0,0],[.089,.079,.088])
        piece(elbow,limb,coat,[0,-.10,0],[.086,.25,.087])
        piece(elbow,limb,boot,[0,-.184,0],[.078,.055,.08])
        piece(elbow,small,skin,[0,-.245,0],[.058,.087,.052])
        if(side>0){weapon.position.y=.27;elbow.add(weapon)}
      }else{
        if (side > 0) arm.add(weapon)
        piece(arm, limb, coat, [0, -0.225, 0], [0.102, 0.54, 0.102])
        piece(arm, small, skin, [0, -0.515, 0], [0.068, 0.093, 0.063])
        piece(arm, limb, boot, [0, -.454, 0], [.094, .063, .094])
      }
      const leg = joint(root, `leg-${suffix}`, side * 0.151, 0.94)
      legs.push(leg)
      const knee = joint(leg, `knee-${suffix}`, 0, -.415)
      knees.push(knee)
      piece(leg, limb, pants, [0, -.194, 0], [.132, .45, .129])
      piece(knee, limb, pants, [0, -.154, 0], [.123, .37, .119])
      piece(knee, box, 0x17171b, [0, -.495, .055], [.226, .055, .36])
      piece(knee, box, boot, [0, -.425, .052], [.219, .2, .351])
      piece(knee, limb, boot, [0, -.328, 0], [.132, .137, .134])
    }
    if (id === 'sam') {
      piece(spine, bevel, 0x575343,[0,.26,-.245],[.41,.48,.20])
      piece(spine,bevel,0x625c47,[0,.332,-.348],[.34,.22,.065])
      piece(spine,box,0xafa391,[0,.30,-.387],[.29,.012,.013])
      piece(spine,bevel,0x383b34,[0,.52,-.235],[.15,.046,.085])
    }
    if (id === 'bob') {
      piece(head, limb, coat, [0, 0.146, 0], [0.159, 0.11, 0.156])
      piece(head, bevel, coat, [0, 0.104, 0.116], [0.27, 0.036, 0.215])
      piece(head, round, hair, [0, -0.096, 0.095], [0.12, 0.096, 0.065])
      piece(spine, bevel, 0x896b4d,[.18,-.09,.17],[.15,.192,.12])
      piece(spine,bevel,0x504838,[.18,-.027,.23],[.16,.06,.03])
      piece(spine,box,0xb39b68,[.18,-.06,.249],[.035,.029,.013])
    }

    // Raised collar, cuff seams, boot soles and individual jacket details.
    piece(spine, limb, coat, [0, .49, -.02], [.205, .112, .154])
    piece(spine, box, 0xaf9162, [0, -.016, .173], [.085, .056, .018])
    piece(head, limb, skin, [0, -.005, .125], [.022, .057, .028])
    for (const side of [-1, 1]) {
      piece(head, small, skin, [side * .141, -.016, 0], [.023, .041, .022])
      piece(head, box, hair, [side * .056, .049, .12], [.054, .011, .015])
      piece(spine, box, coat, [side * .176, .29, .17], [.123, .102, .037])
      piece(spine, box, shirt, [side * .176, .328, .19], [.127, .014, .009])
      if (id === 'sam') piece(spine, box, boot, [side * .135, .244, -.345], [.036, .445, .02])
    }
    if (id === 'jim') piece(spine, box, 0x704e39, [0, .38, -.193], [.435, .065, .025])
    if (id === 'sam') piece(spine, box, 0x756c54, [0, .16, -.352], [.27, .164, .042])
    // Each knee has its own pivot so the planted leg and the swinging leg can differ.
    for (const side of [-1,1]) {
      piece(spine, small, coat, [side*.303,.42,0],[.139,.119,.148])
      piece(spine, box, boot, [side*.236,.008,-.127],[.112,.115,.121])
      piece(spine, box, 0x927757, [side*.236,.037,-.19],[.084,.026,.009])
      piece(head, small, hair, [side*.126,.046,-.041],[.036,.071,.068])
      if (id === 'jim') piece(spine, box, 0x765641, [side*.18,.24,-.181],[.056,.45,.045])
    }
    for (const leg of legs) {
      piece(leg, small, pants, [0,-.405,.018],[.135,.144,.132])
    }
    if (id === 'jim') {
      piece(spine, box, 0x543b2c, [.12,.15,-.218],[.28,.203,.097])
      piece(spine, box, 0x865c3e, [.12,.21,-.275],[.293,.093,.034])
      piece(spine, box, 0xdcb87c, [.12,.158,-.298],[.049,.047,.012])
    }
    // Small silhouette and tailoring details remain in the existing joint batches.
    piece(head, box, 0x754638, [0, -.061, id === 'bob' ? .155 : .127], [.072, .013, .012])
    const trim = id === 'jim' ? 0x76513b : id === 'sam' ? 0x87a9a7 : 0x414934
    for (const side of [-1, 1]) {
      piece(spine, box, trim, [side * .111, .404, .203], [.071, .166, .033]).rotation.z = -side * .45
      piece(spine, box, trim, [side * .29, .446, -.073], [.115, .029, .229])
      piece(head, box, hair, [side * .13, .018, .022], [.026, .081, .043])
      if (id === 'sam') {
        piece(head, small, hair, [side * .112, -.018, -.066], [.061, .154, .097])
        piece(spine, box, 0x887a56, [side * .235, .198, -.246], [.077, .237, .155])
      } else if (id === 'bob') {
        piece(head, box, 0x9b958a, [side * .04, -.046, .153], [.087, .032, .026]).rotation.z = -side * .18
        piece(spine, box, 0x4d5431, [side * .119, .18, -.19], [.182, .18, .038])
      } else {
        piece(head, box, 0x51392c, [side * .084, -.087, .082], [.041, .1, .057]).rotation.z = -side * .49
        piece(spine, box, 0xbe9161, [side * .18, .32, -.209], [.064, .04, .015])
      }
    }
    if (id === 'sam') {
      piece(spine, box, 0xa58b5b, [0, .384, -.351], [.315, .079, .042])
      piece(spine, box, 0x4a4840, [0, .325, -.376], [.048, .1, .015])
    } else if (id === 'bob') {
      piece(head, box, 0xba9456, [0, .157, .149], [.094, .056, .018])
      piece(spine, box, 0x524532, [0, .335, -.204], [.59, .078, .03]).rotation.z = -.28
    } else {
      piece(head, small, hair, [-.036, .145, .063], [.124, .069, .082]).rotation.z = .23
      piece(spine, box, 0x483527, [0, .376, -.224], [.061, .087, .018])
    }
    if(detailed){
      for(const side of [-1,1]){
        piece(spine,bevel,coat,[side*.238,.1,.168],[.15,.18,.055])
        piece(spine,box,trim,[side*.235,.183,.201],[.115,.013,.012])
      }
      piece(spine,box,id==='sam'?0x333c40:0x3c4430,[0,.19,.218],[.018,.47,.014])
      for(const y of [.04,.16,.28,.40])piece(spine,box,0x998c74,[0,y,.231],[.019,.014,.008])
    }
    pack(root)
    const mixer = new AnimationMixer(root)
    const idleAction = mixer.clipAction(idle).play()
    const walkAction = mixer.clipAction(walk).setEffectiveWeight(0).play()
    const gaitPhase = () => walkAction.time / walk.duration
    let crouch = 0
    let blend = 0
    let lean = 0
    let gaze = 0
    let shoulder = 0, armLift = 0
    let lateral = 0, forward = 1
    const gait = {get side(){return lateral},get forward(){return forward},get weight(){return blend}}
    const strideX = [0, 0]
    let overlay: AnimationAction | undefined
    let sprintBlend=0
    const armExtra=[0,0]
    mixer.update(0)

    let model:JimModel|undefined
    let status='fallback'
    if(id==='jim' && typeof document!=='undefined'){
      status='loading'
      const driver={gait,gaitPhase,root,spine,head,arms,legs,knees,extension}
      void import('./jim-model').then(module=>module.loadJim(driver,loading.signal)).then(value=>{
        if(loading.signal.aborted){value.dispose();return}
        model=value
        status='ready'
      }).catch(()=>{
        status='fallback'
        loading.abort()
      })
    }
    return {
      gait,gaitPhase,
      get model(){return model},
      get status(){return status},
      root,
      mixer,
      palette: {coat, shirt, pants, skin},
      animate(speed: number, dt: number, pose?: CombatPose, lowered = false, pitch = 0, side = 0, advance = 1) {
        // Undo the previous procedural layer before the mixer caches any bind pose.
        spine.position.y += crouch * .26
        spine.rotation.x -= crouch * .32 + lean - shoulder
        head.rotation.x += gaze
        for (let i = 0; i < legs.length; i++) {
          arms[i]!.rotation.x += armLift+armExtra[i]!
          armExtra[i]=0
          legs[i]!.rotation.x = strideX[i]!
          knees[i]!.rotation.x -= crouch * 1.27
        }
        const clip = pose ? combatClips[pose.clip] : undefined
        if (overlay?.getClip() !== clip) {
          overlay?.stop()
          overlay = clip ? mixer.clipAction(clip).play() : undefined
          if (overlay) overlay.paused = true
        }
        if (overlay && pose) overlay.time = Math.min(0.999, Math.max(0, pose.progress))
        weapon.visible = !!pose?.weapon
        extension.visible = pose?.weapon === 'scatter'
        const tracking = pose?.clip === 'aim' || pose?.clip === 'fire'
        const weight = pose ? 0.24 : 1
        overlay?.setEffectiveWeight(1 - weight)
        blend += (Math.min(1, speed / 2) - blend) * (1 - Math.exp(-14 * dt))
        idleAction.setEffectiveWeight((1 - blend) * weight)
        // Jim shares one cycle across walk and run. Match the two footfalls
        // to the travel distances used for footsteps in exploration.
        const strideLength = 2.44 + .86 * Math.min(1, Math.max(0, (speed - 3.65) / 2.55))
        const cadence = id === 'jim' ? Math.max(.48, speed * walk.duration / strideLength) : Math.max(.6, speed / 3.3)
        walkAction.setEffectiveWeight(blend * weight).setEffectiveTimeScale(cadence)
        mixer.update(dt)
        const response = 1 - Math.exp(-10 * dt)
        const quiet = reduced?.matches || preferences.reduced
        lean += ((quiet || pose ? 0 : Math.min(.18, Math.max(0, (speed - 3.65) * .072))) - lean) * response
        const align = 1 - Math.exp(-18 * dt)
        shoulder += ((tracking ? pitch * .32 : 0) - shoulder) * align
        armLift += ((tracking ? .37 + pitch * .68 + crouch * .32 : 0) - armLift) * align
        gaze += (pitch * .53 + lean * .6 - gaze) * response
        const length = Math.max(1, Math.hypot(side, advance))
        lateral += (side / length - lateral) * align
        forward += (advance / length - forward) * align
        crouch += (Number(lowered) - crouch) * (1 - Math.exp(-12 * dt))
        spine.position.y -= crouch * .26
        spine.rotation.x += crouch * .32 + lean - shoulder
        head.rotation.x -= gaze
        for (let i = 0; i < legs.length; i++) {
          const thigh = legs[i]!, knee = knees[i]!
          arms[i]!.rotation.x -= armLift
          strideX[i] = thigh.rotation.x
          // Keep the chest aligned with the view while the feet step sideways or back.
          const swing = thigh.rotation.x * (tracking ? 3.1 : 1)
          thigh.rotation.z = -swing * lateral * .62 + (i ? 1 : -1) * Math.abs(lateral) * .13
          thigh.rotation.x = swing * forward - crouch * .68
          knee.rotation.x += crouch * 1.27
          thigh.position.y = .94 - crouch * .16
        }
        if(detailed){
          const targetRun=pose||lowered?0:Math.min(1,Math.max(0,(speed-3.65)/2.55))
          sprintBlend+=(targetRun-sprintBlend)*response
          const phase=gaitPhase()*Math.PI*2
          const run=sprintBlend*(id==='sam'?1:.80)
          for(let i=0;i<2;i++){
            const sign=i===0?1:-1
            const elbow=elbows[i]!
            const swing=Math.max(0,Math.sin(phase)*sign)
            let bend=.10+blend*(.25+swing*.36)+run*.50+crouch*.28
            if(pose?.weapon){
              bend=pose.clip==='reload'?.30+Math.sin(pose.progress*Math.PI)*.84:i===1?.07:.52
            }else if(pose?.clip==='melee'){
              bend=i===1?.23+.72*Math.max(0,1-pose.progress*2):.75
            }else if(pose?.clip==='dodge')bend=.85
            elbow.rotation.x+=(-bend-elbow.rotation.x)*align
            if(!pose){
              // Extra stride is applied after the shared mixer and reverted next frame.
              legs[i]!.rotation.x+=sign*Math.cos(phase)*run*.17
              armExtra[i]=sign*Math.cos(phase)*run*.16
              arms[i]!.rotation.x-=armExtra[i]!
            }
          }
        }
        model?.animate(speed,dt,pose,crouch,pitch,quiet)
      },
    }
  }

  function joint(parent: Group, name: string, x: number, y: number): Group {
    const child = new Group()
    child.name = name
    child.position.set(x, y, 0)
    parent.add(child)
    return child
  }

  function piece(
    group: Group, geometry: BufferGeometry, color: number,
    position: [number, number, number], scale: [number, number, number],
  ) {
    const mesh = new Mesh(geometry, material(color))
    mesh.position.set(...position)
    mesh.scale.set(...scale)
    group.add(mesh)
    return mesh
  }
}

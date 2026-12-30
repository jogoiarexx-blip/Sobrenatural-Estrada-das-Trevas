import { Box3, Frustum, Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { wallOcclusion } from '../../src/performance/wall-occlusion'

const wall = {bounds:{minX:-3,maxX:3,minZ:-7,maxZ:-5},height:5}
const box = (x:number,y:number,z:number) => new Box3(new Vector3(x-1,0,z-1),new Vector3(x+1,y,z+1))
function cameraView(x:number,y:number,z:number) {
  const camera = new PerspectiveCamera(65,1,.2,300)
  camera.position.set(x,y,z)
  camera.lookAt(0,2,-6)
  camera.updateMatrixWorld()
  return new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
}

it('mantém copas visíveis no telhado, quinas e à frente da parede',()=>{
  const eye={x:0,y:2,z:0}
  const test=wallOcclusion([wall],eye)
  test.update(cameraView(0,2,0))
  expect(test.hides(box(0,5,-10))).toBe(true)
  expect(test.hides(box(0,8,-10))).toBe(false)
  expect(test.hides(box(4.4,5,-10))).toBe(false)
  expect(test.hides(box(0,3,-4))).toBe(false)
  test.update()
  expect(test.hides(box(0,5,-10))).toBe(false)
})
it('recalcula pelos dois lados e libera a vegetação ao entrar na fachada',()=>{
  const eye={x:0,y:2,z:-12}
  const test=wallOcclusion([wall],eye)
  test.update(cameraView(0,2,-12))
  expect(test.hides(box(0,4,1))).toBe(true)
  eye.z=-4.9
  test.update(cameraView(0,2,-4.9))
  expect(test.hides(box(0,4,-15))).toBe(false)
  for (const side of [-1,1]){
    eye.z=-6
    eye.x=side*8
    test.update(cameraView(eye.x,2,-6))
    expect(test.hides(box(-side*8,4,-6))).toBe(true)
    expect(test.hides(box(-side*8,4,-3))).toBe(false)
  }
})

import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { prepareModel } from '../src/model.ts'

// Use the real loader and supplied scene hierarchy, omitting only browser image decoding.
const binary = await fs.readFile('public/models/skrinka.glb')
const jsonSize = binary.readUInt32LE(12)
const json = JSON.parse(binary.toString('utf8', 20, 20 + jsonSize))
const bin = binary.subarray(28 + jsonSize)
for (const mesh of json.meshes) for (const primitive of mesh.primitives) delete primitive.material
delete json.materials; delete json.images; delete json.textures; delete json.samplers
json.buffers = [{ byteLength: bin.length, uri: `data:application/octet-stream;base64,${bin.toString('base64')}` }]
globalThis.ProgressEvent ??= class { constructor(type, data) { this.type = type; Object.assign(this, data) } }
const { scene } = await new GLTFLoader().parseAsync(JSON.stringify(json), '')
const originalBounds = new Box3().setFromObject(scene, true)
const originalCenter = originalBounds.getCenter(new Vector3())
const model = prepareModel(scene)
model.root.updateMatrixWorld(true)
assert.ok(Math.abs(model.size.x - 1) < .002, 'Model must be 1 metre wide, not 1000 metres')
assert.ok(Math.abs(model.size.y - 1) < .002, 'Model must be Y-up and 1 metre high')
assert.equal(model.root.children.length, 5, 'All source meshes must be preserved')
for (const source of [scene.getObjectByName('3DGeom-1'), scene.getObjectByName('3DGeom-2'), scene.getObjectByName('3DGeom-3'), scene.getObjectByName('3DGeom-4'), scene.getObjectByName('3DGeom-5')]) {
  const expected = new Box3().setFromObject(source, true).translate(new Vector3(-originalCenter.x, -originalBounds.min.y, -originalCenter.z))
  const actual = new Box3().setFromObject(model.root.getObjectByName(source.name), true)
  assert.ok(expected.min.distanceTo(actual.min) < 1e-5 && expected.max.distanceTo(actual.max) < 1e-5, `${source.name} must retain its closed position after reparenting`)
}
const closed = new Box3().setFromObject(model.root, true)
for (const [side, angle] of [['left', -105], ['right', 105]]) {
  const door = model.doors[side]
  const hingeBefore = door.getWorldPosition(new Vector3())
  const before = new Box3().setFromObject(door, true)
  door.rotation.y = angle * Math.PI / 180
  const after = new Box3().setFromObject(door, true)
  assert.ok(hingeBefore.distanceTo(door.getWorldPosition(new Vector3())) < 1e-8, `${side} hinge must stay fixed`)
  assert.ok(after.max.z > before.max.z + .3, `${side} door must open outward`)
  door.rotation.y = 0
}
const restored = new Box3().setFromObject(model.root, true)
assert.ok(restored.min.distanceTo(closed.min) < 1e-8 && restored.max.distanceTo(closed.max) < 1e-8, 'Closing must restore source geometry')
model.dispose()
console.log('PASS: real GLB loads; 5 meshes preserved; metre scale and Y-up correct; both hinges stay fixed; both doors open outward and close exactly.')

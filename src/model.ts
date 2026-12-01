import { Box3, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import type { Object3D } from 'three'
import type { DoorSide } from './store'

// Explicit bindings for the supplied SketchUp GLB. Keep this table with the model.
export const DOOR_NODES: Record<DoorSide, string> = { left: '3DGeom-4', right: '3DGeom-5' }
export const MODEL_URL = '/models/skrinka.glb'

export function prepareModel(source: Object3D) {
  source.updateMatrixWorld(true)
  const bounds = new Box3().setFromObject(source, true)
  const size = bounds.getSize(new Vector3())
  const center = bounds.getCenter(new Vector3())
  const root = new Group()
  const doors: Partial<Record<DoorSide, Group>> = {}
  const materialClones = new Map<MeshStandardMaterial, MeshStandardMaterial>()
  source.traverse((object) => {
    if (!(object instanceof Mesh)) return
    const geometry = object.geometry.clone()
    geometry.applyMatrix4(object.matrixWorld)
    geometry.translate(-center.x, -bounds.min.y, -center.z)
    const cloneMaterial = (material: MeshStandardMaterial) => {
      let clone = materialClones.get(material)
      if (!clone) {
        clone = material.clone()
        clone.metalness = 0
        clone.roughness = /drevo/i.test(material.name) ? 0.62 : 0.8
        if (clone.map) clone.map.anisotropy = 8
        materialClones.set(material, clone)
      }
      return clone
    }
    const mesh = new Mesh(geometry, Array.isArray(object.material) ? object.material.map(cloneMaterial) : cloneMaterial(object.material))
    mesh.name = object.name
    mesh.castShadow = true
    mesh.receiveShadow = true
    const side = (Object.keys(DOOR_NODES) as DoorSide[]).find(side => DOOR_NODES[side] === object.name)
    if (side) {
      geometry.computeBoundingBox()
      const box = geometry.boundingBox!
      const pivot = new Vector3(side === 'left' ? box.min.x : box.max.x, 0, box.min.z)
      geometry.translate(-pivot.x, -pivot.y, -pivot.z)
      const hinge = new Group()
      hinge.name = `Hinge_${side}`
      hinge.position.copy(pivot)
      hinge.userData.door = side
      mesh.userData.door = side
      hinge.add(mesh)
      root.add(hinge)
      doors[side] = hinge
    } else root.add(mesh)
  })
  if (!doors.left || !doors.right) throw new Error('V modeli chýbajú samostatné dvierka. Skontrolujte DOOR_NODES v src/model.ts.')
  return { root, doors: doors as Record<DoorSide, Group>, size, dispose: () => {
    root.traverse(object => { if (object instanceof Mesh) object.geometry.dispose() })
    materialClones.forEach(material => material.dispose())
  } }
}

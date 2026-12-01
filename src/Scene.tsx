import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, createPortal, useFrame, useThree } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { CameraControls, ContactShadows, Environment, Html, SoftShadows, useGLTF } from '@react-three/drei'
import { EffectComposer, N8AO } from '@react-three/postprocessing'
import { ACESFilmicToneMapping, MathUtils, Mesh, PCFSoftShadowMap, Vector3 } from 'three'
import type { Group } from 'three'
import { MODEL_URL, prepareModel } from './model'
import { useStudio } from './store'
import type { DoorSide } from './store'

// Podvečer is the single, fixed lighting setup.
const EVENING = { intensity: 1.6, ambient: .12, color: '#ffc38a', position: [-4, 2, 2] as [number, number, number], environment: .32, rotation: 3.5 }

function DoorHotspot({ hinge, side }: { hinge: Group; side: DoorSide }) {
  const open = useStudio(s => s.doors[side])
  const position = useMemo(() => {
    const door = hinge.children.find(child => child instanceof Mesh) as Mesh
    door.geometry.computeBoundingBox()
    const bounds = door.geometry.boundingBox!
    const point = bounds.getCenter(new Vector3())
    point.x = side === 'left' ? bounds.max.x - .075 : bounds.min.x + .075
    point.z = bounds.max.z + .006
    return point
  }, [hinge, side])

  // Mounted on the real hinge: follows the door and hides behind scene geometry.
  return <Html position={position} center occlude zIndexRange={[10, 0]}>
    <button className="door-hotspot" aria-label={`${open ? 'Zavrieť' : 'Otvoriť'} ${side === 'left' ? 'ľavé' : 'pravé'} dvierka`} aria-pressed={open}
      onPointerDown={event => event.stopPropagation()}
      onClick={event => { event.stopPropagation(); useStudio.getState().toggleDoor(side) }}>
      <span className="hotspot-ring" aria-hidden="true"><span /></span>
    </button>
  </Html>
}

function Cabinet() {
  const { scene } = useGLTF(MODEL_URL)
  const model = useMemo(() => prepareModel(scene), [scene])
  const doors = useStudio(s => s.doors)
  const invalidate = useThree(s => s.invalidate)
  const reducedMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  useEffect(() => { useStudio.setState({ loaded: true }); return () => { useStudio.setState({ loaded: false, hovered: null }) } }, [])
  // StrictMode remounts effects, so geometries remain owned by this memoized instance.
  useEffect(() => { invalidate() }, [doors, invalidate])
  useFrame((_, delta) => {
    let moving = false
    for (const side of ['left', 'right'] as const) {
      const target = doors[side] ? MathUtils.degToRad(side === 'left' ? -105 : 105) : 0
      const hinge = model.doors[side]
      const next = reducedMotion ? target : MathUtils.damp(hinge.rotation.y, target, 8, Math.min(delta, .05))
      hinge.rotation.y = Math.abs(next - target) < .0005 ? target : next
      if (hinge.rotation.y !== target) moving = true
    }
    if (moving) invalidate()
    // Keep music playing through the final closing movement of both doors.
    const state = useStudio.getState()
    if (!moving && !state.doors.left && !state.doors.right && !state.doorsClosed) {
      useStudio.setState({ doorsClosed: true })
    }
  })
  const click = (event: ThreeEvent<MouseEvent>) => {
    const side = event.object.userData.door as DoorSide | undefined
    if (side && event.delta < 6) { event.stopPropagation(); useStudio.getState().toggleDoor(side) }
  }
  const hover = (event: ThreeEvent<PointerEvent>) => {
    const side = event.object.userData.door as DoorSide | undefined
    if (side) { event.stopPropagation(); useStudio.setState({ hovered: side }) }
  }
  return <>
    <primitive object={model.root} onClick={click} onPointerOver={hover} onPointerOut={() => useStudio.setState({ hovered: null })} />
    {(['left', 'right'] as const).map(side => createPortal(<DoorHotspot hinge={model.doors[side]} side={side} />, model.doors[side]))}
  </>
}

function Rig() {
  const controls = useRef<CameraControls>(null)
  const revision = useStudio(s => s.cameraRevision)
  const autoRotate = useStudio(s => s.autoRotate)
  const zoom = useStudio(s => s.zoomRequest)
  const previousZoom = useRef(zoom)
  const { size, invalidate } = useThree()
  useEffect(() => {
    const aspect = size.width / size.height
    const distance = aspect < 1 ? Math.max(3.6, 2.5 / aspect) : 3.1
    void controls.current?.setLookAt(distance * .72, 1.65, distance, 0, .48, 0, true)
  }, [revision, size.width, size.height])
  useEffect(() => {
    const difference = zoom - previousZoom.current
    previousZoom.current = zoom
    if (difference) void controls.current?.dolly(difference * .35, true)
  }, [zoom])
  useEffect(() => { if (autoRotate) invalidate() }, [autoRotate, invalidate])
  useFrame((_, delta) => { if (autoRotate && controls.current) { void controls.current.rotate(delta * .18, 0, false); invalidate() } })
  return <CameraControls ref={controls} makeDefault minDistance={1.3} maxDistance={7} minPolarAngle={.1} maxPolarAngle={Math.PI / 2 + .06} smoothTime={.2} draggingSmoothTime={.12} dollySpeed={.65} truckSpeed={.65} onStart={() => useStudio.setState({ autoRotate: false })} />
}

function LightingRig({ high }: { high: boolean }) {
  const settings = EVENING
  return <>
    <SoftShadows size={30} samples={high ? 20 : 8} focus={.4} />
    <color attach="background" args={['#eeede8']} />
    <fog attach="fog" args={['#eeede8', 10, 25]} />
    <Environment files="/environments/studio.hdr" environmentIntensity={settings.environment} environmentRotation={[0, settings.rotation, 0]} />
    <hemisphereLight args={['#faf6ee', '#aaa696', settings.ambient]} />
    <directionalLight position={settings.position} color={settings.color} intensity={settings.intensity} castShadow shadow-mapSize={[high ? 2048 : 1024, high ? 2048 : 1024]} shadow-camera-left={-2} shadow-camera-right={2} shadow-camera-top={2} shadow-camera-bottom={-2} shadow-camera-near={.1} shadow-camera-far={12} shadow-normalBias={.012} shadow-bias={-.0002} shadow-radius={4} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.01, 0]}>
      <planeGeometry args={[200, 200]} /><meshBasicMaterial color="#eeede8" toneMapped={false} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.009, 0]} receiveShadow>
      <planeGeometry args={[20, 20]} /><shadowMaterial color="#544b3b" opacity={.2} transparent />
    </mesh>
    <ContactShadows position={[0, -.008, 0]} opacity={.35} scale={5} blur={2.5} far={1.7} resolution={high ? 512 : 256} frames={Infinity} color="#4c463c" />
    {high && <EffectComposer multisampling={4} enableNormalPass={false}><N8AO aoRadius={.16} intensity={1.8} distanceFalloff={1} quality="medium" /></EffectComposer>}
  </>
}

export default function Scene() {
  const high = !window.matchMedia('(pointer: coarse)').matches
  return <Canvas shadows={{ type: PCFSoftShadowMap }} frameloop="demand" dpr={high ? [1, 2] : [1, 1.25]} camera={{ position: [2, 1.6, 3], fov: 34, near: .05, far: 100 }} gl={{ antialias: true, alpha: false, powerPreference: 'high-performance', toneMapping: ACESFilmicToneMapping }} fallback={<div className="canvas-message">Prehliadač nepodporuje WebGL. Skúste aktuálny Chrome, Safari alebo Edge.</div>}>
    <Suspense fallback={null}><LightingRig high={high} /><Cabinet /><Rig /></Suspense>
  </Canvas>
}

useGLTF.preload(MODEL_URL)

import { create } from 'zustand'

export type DoorSide = 'left' | 'right'

interface StudioState {
  doors: Record<DoorSide, boolean>
  doorsClosed: boolean
  autoRotate: boolean
  cameraRevision: number
  zoomRequest: number
  loaded: boolean
  error: string | null
  hovered: DoorSide | null
  toggleDoor: (side: DoorSide) => void
  reset: () => void
}

export const useStudio = create<StudioState>((set) => ({
  doors: { left: false, right: false }, doorsClosed: true, autoRotate: false,
  cameraRevision: 0, zoomRequest: 0, loaded: false, error: null, hovered: null,
  toggleDoor: (side) => set(s => ({ doors: { ...s.doors, [side]: !s.doors[side] }, doorsClosed: s.doors[side] ? s.doorsClosed : false })),
  reset: () => set(s => ({ doors: { left: false, right: false }, cameraRevision: s.cameraRevision + 1, autoRotate: false })),
}))

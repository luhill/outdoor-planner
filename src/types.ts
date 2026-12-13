export type SnapPlaneId = 'ground' | 'wall' | 'roof'

export type FurnitureType =
  | 'dining'
  | 'lounge'
  | 'kitchen'
  | 'planter'
  | 'firepit'
  | 'cabinet'
  | 'cabinet60'
  | 'cabinet60open'
  | 'cabinet80'
  | 'cabinet80open'
  | 'corner'
  | 'wine'
  | 'gas'
  | 'kamado'
  | 'sink'
  | 'fan'
  | 'light'
  | 'side'
  | 'custom'

export type FurnitureItem = {
  id: string
  type: FurnitureType
  name: string
  plane: SnapPlaneId
  position: [number, number, number]
  rotationY: number
  modelUrl?: string
  modelName?: string
  /** Size of an uploaded model after it has been converted to metres. 1 keeps that size. */
  modelScale?: number
  /** Floor GLB that stays upright and sits on the lowest floor point under its footprint. */
  stayLevel?: boolean
  /** Unscaled width and depth of a floor GLB, in metres. */
  footprint?: { width: number; depth: number }
  /** World point kept when the floor moves. Cleared the next time the piece is moved. */
  pinned?: [number, number, number]
}

export type SavedItem = {
  type: FurnitureType
  x: number
  y?: number
  z: number
  rotationDeg: number
  plane?: SnapPlaneId
  modelName?: string
  /** Public path for a model from public/models. Uploaded files are not stored. */
  modelUrl?: string
  /** Uploaded-model scale after the metre conversion. */
  scale?: number
  /** Floor GLB seated on the low side of the slope. Absent means it follows the floor. */
  level?: boolean
  /** Unscaled width and depth of a floor GLB, in metres. */
  footprint?: { width: number; depth: number }
}

export type LayoutFile = {
  version: 1
  name: string
  units: 'meters'
  items: SavedItem[]
}

export type UserPreset = {
  id: string
  name: string
  items: SavedItem[]
}

export const TYPE_LABEL: Record<FurnitureType, string> = {
  dining: 'Dining set',
  lounge: 'Lounge',
  kitchen: 'Outdoor kitchen',
  planter: 'Planter',
  firepit: 'Fire pit',
  cabinet: 'Cabinet 60',
  cabinet60: 'Cabinet 60',
  cabinet60open: 'Cabinet 60 open',
  cabinet80: 'Cabinet 80',
  cabinet80open: 'Cabinet 80 open',
  corner: 'Corner cabinet',
  wine: 'Wine fridge',
  gas: 'Gas BBQ',
  kamado: 'Kamado',
  sink: 'Sink',
  fan: 'Fan',
  light: 'Light',
  side: 'Side table',
  custom: 'Custom model',
}

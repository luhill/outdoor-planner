export type SnapPlaneId = 'ground' | 'wall' | 'roof'

export type FurnitureType = 'dining' | 'lounge' | 'kitchen' | 'planter' | 'firepit' | 'cabinet' | 'fan' | 'light' | 'custom'

export type FurnitureItem = {
  id: string
  type: FurnitureType
  name: string
  plane: SnapPlaneId
  position: [number, number, number]
  rotationY: number
  modelUrl?: string
  modelName?: string
}

export type SavedItem = {
  type: FurnitureType
  x: number
  y?: number
  z: number
  rotationDeg: number
  plane?: SnapPlaneId
  modelName?: string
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
  cabinet: 'Cabinet',
  fan: 'Fan',
  light: 'Light',
  custom: 'Custom model',
}

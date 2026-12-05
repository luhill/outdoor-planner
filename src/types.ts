export type FurnitureType = 'dining' | 'lounge' | 'kitchen' | 'planter' | 'firepit' | 'custom'

export type FurnitureItem = {
  id: string
  type: FurnitureType
  name: string
  position: [number, number, number]
  rotationY: number
  modelUrl?: string
  modelName?: string
}

export type SavedItem = {
  type: FurnitureType
  x: number
  z: number
  rotationDeg: number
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
  custom: 'Custom model',
}

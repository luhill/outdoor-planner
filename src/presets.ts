import { libraryModelUrlOrNull } from './libraryModels'
import type { LayoutFile, SavedItem, SnapPlaneId } from './types'

/** Suggested layouts for the 16.7 m × 5 m entertaining area. Metres, degrees. */
export const BUILTIN_PRESETS: { id: string; name: string; blurb: string; items: SavedItem[] }[] = [
  {
    id: 'long-dining',
    name: 'Long dining',
    blurb: 'One table down the middle, planters at the corners.',
    items: [
      { type: 'dining', x: 8.35, z: 2.55, rotationDeg: 0 },
      { type: 'planter', x: 1.15, z: 0.9, rotationDeg: 0 },
      { type: 'planter', x: 15.55, z: 0.9, rotationDeg: 0 },
      { type: 'planter', x: 1.15, z: 4.15, rotationDeg: 0 },
      { type: 'planter', x: 15.55, z: 4.15, rotationDeg: 0 },
    ],
  },
  {
    id: 'lounge-dine',
    name: 'Lounge and dine',
    blurb: 'Sofa at the arbour end, dining toward the pool end.',
    items: [
      { type: 'lounge', x: 3.3, z: 2.65, rotationDeg: 0 },
      { type: 'dining', x: 11.3, z: 2.5, rotationDeg: 0 },
      { type: 'planter', x: 7.15, z: 4.2, rotationDeg: 0 },
      { type: 'planter', x: 15.5, z: 4.2, rotationDeg: 0 },
    ],
  },
  {
    id: 'entertainer',
    name: 'Entertainer',
    blurb: 'Kitchen on the wall, dining, lounge, fire pit just past the cover.',
    items: [
      { type: 'kitchen', x: 2.05, z: 0.55, rotationDeg: 0 },
      { type: 'dining', x: 8.4, z: 2.65, rotationDeg: 0 },
      { type: 'lounge', x: 13.7, z: 2.85, rotationDeg: -90 },
      { type: 'planter', x: 15.7, z: 0.85, rotationDeg: 0 },
      { type: 'firepit', x: 11.2, z: 6.35, rotationDeg: 0 },
    ],
  },
]

export function serializeLayout(name: string, items: SavedItem[]): LayoutFile {
  return { version: 1, name, units: 'meters', items }
}

export function parseLayout(data: unknown): { name: string; items: SavedItem[] } {
  const root = Array.isArray(data) ? { name: 'Imported', items: data } : (data as Record<string, unknown>)
  const rawItems = Array.isArray(root) ? root : root.items
  if (!Array.isArray(rawItems)) throw new Error('JSON needs an items array')
  const name = typeof root.name === 'string' ? root.name : 'Imported'
  const items = rawItems.map((entry, index) => coerceItem(entry, index))
  return { name, items }
}

const TYPES = new Set([
  'dining',
  'lounge',
  'kitchen',
  'planter',
  'firepit',
  'cabinet',
  'cabinet60',
  'cabinet60open',
  'cabinet80',
  'cabinet80open',
  'corner',
  'wine',
  'gas',
  'kamado',
  'sink',
  'fan',
  'light',
  'side',
  'custom',
])

function coerceItem(entry: unknown, index: number): SavedItem {
  if (!entry || typeof entry !== 'object') throw new Error(`Item ${index + 1} is not an object`)
  const e = entry as Record<string, unknown>
  const type = String(e.type ?? '')
  if (!TYPES.has(type)) throw new Error(`Item ${index + 1} has an unknown type`)
  const x = num(e.x ?? (Array.isArray(e.position) ? e.position[0] : undefined), `item ${index + 1} x`)
  const z = num(e.z ?? (Array.isArray(e.position) ? e.position[2] : undefined), `item ${index + 1} z`)
  const rotationDeg = num(
    e.rotationDeg ?? (typeof e.rotationY === 'number' ? (e.rotationY * 180) / Math.PI : 0),
    `item ${index + 1} rotation`,
  )
  const modelName = typeof e.modelName === 'string' ? e.modelName : undefined
  const y = e.y === undefined || e.y === null ? undefined : num(e.y, `item ${index + 1} y`)
  const plane = e.plane === 'ground' || e.plane === 'wall' || e.plane === 'roof' ? (e.plane as SnapPlaneId) : undefined
  const scale = e.scale === undefined || e.scale === null ? undefined : num(e.scale, `item ${index + 1} scale`)
  const modelUrl = libraryModelUrlOrNull(e.modelUrl)
  const level = e.level === true ? true : undefined
  const footprint = coerceFootprint(e.footprint, index)
  return {
    type: type as SavedItem['type'],
    x,
    y,
    z,
    rotationDeg,
    plane,
    modelName,
    ...(modelUrl ? { modelUrl } : {}),
    ...(scale != null ? { scale } : {}),
    ...(level ? { level } : {}),
    ...(footprint ? { footprint } : {}),
  }
}

function coerceFootprint(value: unknown, index: number) {
  if (value == null) return undefined
  if (!value || typeof value !== 'object') throw new Error(`Item ${index + 1} footprint is not an object`)
  const e = value as Record<string, unknown>
  const width = num(e.width, `item ${index + 1} footprint width`)
  const depth = num(e.depth, `item ${index + 1} footprint depth`)
  if (width < 0.01 || depth < 0.01) return undefined
  return { width, depth }
}

function num(value: unknown, label: string) {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) throw new Error(`${label} is not a number`)
  return n
}

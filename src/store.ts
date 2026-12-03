import { useSyncExternalStore } from 'react'
import { BUILTIN_PRESETS, parseLayout, serializeLayout } from './presets'
import { TYPE_LABEL, type FurnitureItem, type FurnitureType, type SavedItem, type UserPreset } from './types'

const CURRENT_KEY = 'patio-planner-current'
const PRESETS_KEY = 'patio-planner-user-presets'

export type TransformMode = 'translate' | 'rotate'
export type ViewMode = 'orbit' | 'walk' | 'top'

type State = {
  items: FurnitureItem[]
  selectedId: string | null
  transformMode: TransformMode
  snap: boolean
  snapSize: number
  showOverlay: boolean
  overlayOpacity: number
  showGrid: boolean
  hour: number
  view: ViewMode
  dragging: boolean
  userPresets: UserPreset[]
  status: string
}

const interaction = {
  pending: null as null | { id: string; dx: number; dz: number; cx: number; cy: number },
  meshDrag: null as null | { id: string; dx: number; dz: number },
  gizmo: false,
}

let state: State = {
  items: loadCurrent(),
  selectedId: null,
  transformMode: 'translate',
  snap: true,
  snapSize: 0.25,
  showOverlay: true,
  overlayOpacity: 1,
  showGrid: false,
  hour: 13,
  view: 'orbit',
  dragging: false,
  userPresets: loadPresets(),
  status: '',
}

const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((l) => l())
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

function set(partial: Partial<State>) {
  state = { ...state, ...partial }
  emit()
}

export function getState() {
  return state
}

export function usePlanner<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state), () => selector(state))
}

export const interactionState = interaction

function uid() {
  return crypto.randomUUID()
}

export function toSaved(items: FurnitureItem[]): SavedItem[] {
  return items.map((item) => ({
    type: item.type,
    x: round(item.position[0]),
    z: round(item.position[2]),
    rotationDeg: round((item.rotationY * 180) / Math.PI),
    modelName: item.modelName,
  }))
}

function round(n: number) {
  return Math.round(n * 1000) / 1000
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

function hydrate(saved: SavedItem, name?: string): FurnitureItem {
  return {
    id: uid(),
    type: saved.type,
    name: saved.modelName || name || TYPE_LABEL[saved.type],
    position: [saved.x, 0, saved.z],
    rotationY: (saved.rotationDeg * Math.PI) / 180,
    modelName: saved.modelName,
  }
}

function persistCurrent(items: FurnitureItem[]) {
  try {
    localStorage.setItem(CURRENT_KEY, JSON.stringify(serializeLayout('Current', toSaved(items))))
  } catch {
    /* ignore quota */
  }
}

function persistPresets(presets: UserPreset[]) {
  try {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(presets))
  } catch {
    /* ignore quota */
  }
}

function loadCurrent(): FurnitureItem[] {
  try {
    const raw = localStorage.getItem(CURRENT_KEY)
    if (!raw) return []
    const parsed = parseLayout(JSON.parse(raw))
    return parsed.items.map((item) => hydrate(item))
  } catch {
    return []
  }
}

function loadPresets(): UserPreset[] {
  try {
    const raw = localStorage.getItem(PRESETS_KEY)
    if (!raw) return []
    const data = JSON.parse(raw) as UserPreset[]
    if (!Array.isArray(data)) return []
    return data.filter((p) => p && typeof p.name === 'string' && Array.isArray(p.items))
  } catch {
    return []
  }
}

function replaceItems(items: FurnitureItem[], status?: string) {
  set({ items, selectedId: null, ...(status !== undefined ? { status } : {}) })
  persistCurrent(items)
}

export function snapValue(value: number) {
  if (!state.snap || state.snapSize <= 0) return value
  const step = state.snapSize
  return Math.round(value / step) * step
}

export function snapAngle(rad: number) {
  if (!state.snap) return rad
  const step = Math.PI / 12
  return Math.round(rad / step) * step
}

export const actions = {
  setStatus(status: string) {
    set({ status })
  },
  select(id: string | null) {
    set({ selectedId: id })
  },
  setTransformMode(transformMode: TransformMode) {
    set({ transformMode })
  },
  setSnap(snap: boolean) {
    set({ snap })
  },
  setSnapSize(snapSize: number) {
    set({ snapSize })
  },
  setOverlay(showOverlay: boolean) {
    set({ showOverlay })
  },
  setOverlayOpacity(overlayOpacity: number) {
    set({ overlayOpacity })
  },
  setGrid(showGrid: boolean) {
    set({ showGrid })
  },
  setHour(hour: number) {
    set({ hour })
  },
  setView(view: ViewMode) {
    set({ view, dragging: false })
    interaction.meshDrag = null
    interaction.pending = null
    interaction.gizmo = false
  },
  setDragging(dragging: boolean) {
    if (state.dragging === dragging) return
    set({ dragging })
  },
  spawn(type: FurnitureType, extra?: { modelUrl?: string; modelName?: string }) {
    const n = state.items.length
    const item: FurnitureItem = {
      id: uid(),
      type,
      name: extra?.modelName || TYPE_LABEL[type],
      position: [3.2 + (n % 4) * 2.4, 0, 2.2 + Math.floor(n / 4) * 1.4],
      rotationY: 0,
      modelUrl: extra?.modelUrl,
      modelName: extra?.modelName,
    }
    const items = [...state.items, item]
    set({ items, selectedId: item.id, status: `Added ${item.name}` })
    persistCurrent(items)
  },
  updateItem(id: string, patch: Partial<Pick<FurnitureItem, 'position' | 'rotationY'>>) {
    const items = state.items.map((item) => {
      if (item.id !== id) return item
      const position: [number, number, number] = patch.position
        ? [clamp(patch.position[0], -4, 24), 0, clamp(patch.position[2], 0, 20)]
        : item.position
      return { ...item, ...patch, position }
    })
    set({ items })
    persistCurrent(items)
  },
  remove(id: string) {
    const found = state.items.find((item) => item.id === id)
    if (found?.modelUrl) URL.revokeObjectURL(found.modelUrl)
    const items = state.items.filter((item) => item.id !== id)
    set({
      items,
      selectedId: state.selectedId === id ? null : state.selectedId,
      status: 'Removed',
    })
    persistCurrent(items)
  },
  clear() {
    state.items.forEach((item) => {
      if (item.modelUrl) URL.revokeObjectURL(item.modelUrl)
    })
    replaceItems([], 'Cleared layout')
  },
  loadSaved(items: SavedItem[], label: string) {
    replaceItems(
      items.map((item) => hydrate(item)),
      `Loaded “${label}”`,
    )
  },
  loadBuiltin(id: string) {
    const preset = BUILTIN_PRESETS.find((p) => p.id === id)
    if (!preset) return
    actions.loadSaved(preset.items, preset.name)
  },
  loadUser(id: string) {
    const preset = state.userPresets.find((p) => p.id === id)
    if (!preset) return
    actions.loadSaved(preset.items, preset.name)
  },
  saveUserPreset(name: string) {
    const trimmed = name.trim()
    if (!trimmed) {
      set({ status: 'Name the preset first' })
      return
    }
    const preset: UserPreset = { id: uid(), name: trimmed, items: toSaved(state.items) }
    const userPresets = [...state.userPresets, preset]
    set({ userPresets, status: `Saved “${trimmed}” on this browser` })
    persistPresets(userPresets)
  },
  deleteUserPreset(id: string) {
    const userPresets = state.userPresets.filter((p) => p.id !== id)
    set({ userPresets, status: 'Deleted preset' })
    persistPresets(userPresets)
  },
  exportJson() {
    const file = serializeLayout('Patio layout', toSaved(state.items))
    const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'patio-layout.json'
    a.click()
    URL.revokeObjectURL(url)
    set({ status: 'Exported patio-layout.json' })
  },
  importJson(text: string) {
    const parsed = parseLayout(JSON.parse(text))
    actions.loadSaved(parsed.items, parsed.name)
  },
}

export const exportApi: { run: null | (() => void) } = { run: null }

import { useSyncExternalStore } from 'react'
import { planeForNewPiece, projectToPlane, roofHeight, type SnapPlaneId } from './planes'
import { BUILTIN_PRESETS, parseLayout, serializeLayout } from './presets'
import { splatKind, type SplatKind } from './splats'
import { TYPE_LABEL, type FurnitureItem, type FurnitureType, type SavedItem, type UserPreset } from './types'

const CURRENT_KEY = 'patio-planner-current'
const PRESETS_KEY = 'patio-planner-user-presets'
const SPLAT_KEY = 'patio-planner-splat-align'

export type TransformMode = 'translate' | 'rotate'
export type ViewMode = 'orbit' | 'walk' | 'top'

export type SplatAlign = {
  x: number
  y: number
  z: number
  yawDeg: number
  scale: number
  flipUpright: boolean
}

export type SplatUpload = {
  id: number
  name: string
  bytes: Uint8Array
  kind: SplatKind
}

export const DEFAULT_SPLAT_ALIGN: SplatAlign = {
  x: 0,
  y: 0,
  z: 0,
  yawDeg: 0,
  scale: 1,
  flipUpright: false,
}

type State = {
  items: FurnitureItem[]
  selectedId: string | null
  transformMode: TransformMode
  snap: boolean
  snapSize: number
  showGround: boolean
  showWall: boolean
  showRoof: boolean
  activePlane: SnapPlaneId
  showGrid: boolean
  hour: number
  view: ViewMode
  dragging: boolean
  userPresets: UserPreset[]
  status: string
  splatAlign: SplatAlign
  splatCatalog: string[]
  splatFile: string | null
  splatUpload: SplatUpload | null
  splatLabel: string
}

const interaction = {
  pending: null as null | { id: string; dx: number; dy: number; dz: number; cx: number; cy: number },
  meshDrag: null as null | { id: string; dx: number; dy: number; dz: number },
  gizmo: false,
}

let uploadSeq = 1

let state: State = {
  items: loadCurrent(),
  selectedId: null,
  transformMode: 'translate',
  snap: true,
  snapSize: 0.25,
  showGround: true,
  showWall: true,
  showRoof: true,
  activePlane: 'ground',
  showGrid: false,
  hour: 13,
  view: 'orbit',
  dragging: false,
  userPresets: loadPresets(),
  status: '',
  splatAlign: loadAlign(),
  splatCatalog: [],
  splatFile: null,
  splatUpload: null,
  splatLabel: 'Looking for a splat…',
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
    y: round(item.position[1]),
    z: round(item.position[2]),
    rotationDeg: round((item.rotationY * 180) / Math.PI),
    plane: item.plane,
    modelName: item.modelName,
  }))
}

function round(n: number) {
  return Math.round(n * 1000) / 1000
}

function finite(value: unknown, fallback: number) {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : fallback
}

function hydrate(saved: SavedItem): FurnitureItem {
  const plane = saved.plane === 'wall' || saved.plane === 'roof' ? saved.plane : 'ground'
  const raw: [number, number, number] = [saved.x, saved.y ?? 0, saved.z]
  return {
    id: uid(),
    type: saved.type,
    name: saved.modelName || TYPE_LABEL[saved.type],
    plane,
    position: projectToPlane(plane, saved.type, raw),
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

function persistAlign(align: SplatAlign) {
  try {
    localStorage.setItem(SPLAT_KEY, JSON.stringify(align))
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

function loadAlign(): SplatAlign {
  try {
    const raw = localStorage.getItem(SPLAT_KEY)
    if (!raw) return { ...DEFAULT_SPLAT_ALIGN }
    const data = JSON.parse(raw) as Partial<SplatAlign>
    const scale = finite(data.scale, 1)
    return {
      x: finite(data.x, 0),
      y: finite(data.y, 0),
      z: finite(data.z, 0),
      yawDeg: finite(data.yawDeg, 0),
      scale: Math.min(100, Math.max(0.01, scale)),
      flipUpright: Boolean(data.flipUpright),
    }
  } catch {
    return { ...DEFAULT_SPLAT_ALIGN }
  }
}

function replaceItems(items: FurnitureItem[], status?: string) {
  set({ items, selectedId: null, ...(status !== undefined ? { status } : {}) })
  persistCurrent(items)
}

function emptySplatLabel(files: string[]) {
  return files.length
    ? `Showing public/splats/${files[0]}`
    : 'No .ply or .splat in public/splats. Upload one, or drop a file in that folder and refresh.'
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
  setSplatLabel(splatLabel: string) {
    set({ splatLabel })
  },
  select(id: string | null) {
    const item = id ? state.items.find((entry) => entry.id === id) : undefined
    set({ selectedId: id, ...(item ? { activePlane: item.plane } : {}) })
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
  setActivePlane(activePlane: SnapPlaneId) {
    const selected = state.items.find((item) => item.id === state.selectedId)
    if (!selected) {
      set({ activePlane })
      return
    }
    const position = projectToPlane(activePlane, selected.type, selected.position)
    const items = state.items.map((item) => (item.id === selected.id ? { ...item, plane: activePlane, position } : item))
    set({ activePlane, items, status: `${selected.name} on the ${activePlane} plane` })
    persistCurrent(items)
  },
  setGuide(plane: SnapPlaneId, visible: boolean) {
    if (plane === 'ground') set({ showGround: visible })
    else if (plane === 'wall') set({ showWall: visible })
    else set({ showRoof: visible })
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
    const plane = planeForNewPiece(type, state.activePlane)
    const n = state.items.length
    const x = 2 + (n % 5) * 2.8
    const z = plane === 'wall' ? 0 : 1.6 + Math.floor(n / 5) * 1.4
    const y = plane === 'wall' ? (type === 'light' ? 1.7 : type === 'fan' ? 2.5 : 0) : plane === 'roof' ? roofHeight(z) : 0
    const item: FurnitureItem = {
      id: uid(),
      type,
      name: extra?.modelName || TYPE_LABEL[type],
      plane,
      position: projectToPlane(plane, type, [x, y, z]),
      rotationY: 0,
      modelUrl: extra?.modelUrl,
      modelName: extra?.modelName,
    }
    const items = [...state.items, item]
    set({ items, selectedId: item.id, activePlane: plane, status: `Added ${item.name} on the ${plane}` })
    persistCurrent(items)
  },
  updateItem(
    id: string,
    patch: Partial<Pick<FurnitureItem, 'position' | 'rotationY' | 'plane'>>,
    options?: { prefer?: 'y' | 'z' },
  ) {
    let activePlane = state.activePlane
    const items = state.items.map((item) => {
      if (item.id !== id) return item
      const plane = patch.plane ?? item.plane
      if (patch.position || patch.plane) {
        const position = projectToPlane(plane, item.type, patch.position ?? item.position, { prefer: options?.prefer })
        if (state.selectedId === id) activePlane = plane
        return { ...item, ...patch, plane, position }
      }
      return { ...item, ...patch }
    })
    set({ items, activePlane })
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
  setSplatCatalog(files: string[]) {
    const known = files.filter((name) => splatKind(name))
    const splatFile = state.splatFile && known.includes(state.splatFile) ? state.splatFile : known[0] ?? null
    const showingUpload = state.splatUpload != null
    set({
      splatCatalog: known,
      splatFile,
      splatLabel: showingUpload ? `Showing upload ${state.splatUpload?.name}` : emptySplatLabel(splatFile ? [splatFile] : []),
    })
  },
  chooseSplatFile(name: string) {
    if (!state.splatCatalog.includes(name)) return
    set({
      splatFile: name,
      splatUpload: null,
      splatLabel: `Showing public/splats/${name}`,
      status: `Loading ${name}`,
    })
  },
  loadSplatFile(file: File) {
    const kind = splatKind(file.name)
    if (!kind) {
      set({ status: 'Use a .ply or .splat file' })
      return
    }
    void file.arrayBuffer().then((buffer) => {
      const splatUpload: SplatUpload = { id: uploadSeq++, name: file.name, bytes: new Uint8Array(buffer), kind }
      set({
        splatUpload,
        splatLabel: `Loading ${file.name}`,
        status: `Loading ${file.name}`,
      })
    })
  },
  clearSplatUpload() {
    const splatFile = state.splatFile
    set({
      splatUpload: null,
      splatLabel: emptySplatLabel(splatFile ? [splatFile] : state.splatCatalog),
      status: splatFile ? `Showing public/splats/${splatFile}` : 'Cleared the uploaded splat',
    })
  },
  setSplatAlign(patch: Partial<SplatAlign>) {
    const splatAlign = { ...state.splatAlign, ...patch }
    if (patch.scale != null) splatAlign.scale = Math.min(100, Math.max(0.01, patch.scale))
    set({ splatAlign })
    persistAlign(splatAlign)
  },
  saveSplatAlign() {
    persistAlign(state.splatAlign)
    set({ status: 'Alignment saved in this browser' })
  },
  resetSplatAlign() {
    const splatAlign = { ...DEFAULT_SPLAT_ALIGN }
    set({ splatAlign, status: 'Alignment reset' })
    persistAlign(splatAlign)
  },
}

export const exportApi: { run: null | (() => void) } = { run: null }

import { useSyncExternalStore } from 'react'
import { libraryModelUrlOrNull } from './libraryModels'
import {
  DEFAULT_FLOOR,
  DEFAULT_GROUND,
  DEFAULT_ROOF,
  WALL_SETBACK,
  floorToWorld,
  planeForNewPiece,
  projectToPlane,
  roofHeight,
  sanitizeFloor,
  sanitizeGround,
  sanitizeRoof,
  worldToFloor,
  type FloorSettings,
  type GroundSettings,
  type PlaneSettings,
  type RoofSettings,
  type SnapPlaneId,
} from './planes'
import { BUILTIN_PRESETS, parseLayout, serializeLayout } from './presets'
import { fingerprintBytes, splatKind, type SplatKind } from './splats'
import { TILE_MAP_LABEL, classifyTileMap, isTileImage, type TileMapKind } from './tileMaps'
import type { TilePackage } from './tilePackages'
import {
  DEFAULT_FRONT_ZONE,
  DEFAULT_SIDE_ZONE,
  frontZonePlacement,
  rectangleNodes,
  sideZoneCorners,
  type FloorNode,
  type FrontTexture,
  type FrontZone,
  type SideZone,
} from './floorShape'
import { TYPE_LABEL, type FurnitureItem, type FurnitureType, type SavedItem, type UserPreset } from './types'

const CURRENT_KEY = 'patio-planner-current'
const PRESETS_KEY = 'patio-planner-user-presets'
const SPLAT_KEY = 'patio-planner-splat-align'
const SESSION_KEY = 'patio-planner-session'
const LIBRARY_KEY = 'patio-planner-alignments'

export type ViewMode = 'orbit' | 'walk' | 'top'

export type SplatAlign = {
  x: number
  y: number
  z: number
  rotXDeg: number
  rotYDeg: number
  rotZDeg: number
  scale: number
  flipUpright: boolean
}

export type SplatUpload = {
  id: number
  name: string
  bytes: Uint8Array
  kind: SplatKind
}

export type AlignmentRecord = {
  id: string
  name: string
  fileName: string
  contentHash: string
  savedAt: string
  pose: SplatAlign
  ground: GroundSettings
  roof: RoofSettings
  floor: FloorSettings
}

export type TileMapFile = {
  url: string
  name: string
}

export type TileUpload = {
  id: string
  name: string
  maps: Partial<Record<TileMapKind, TileMapFile>>
}

export const DEFAULT_SPLAT_ALIGN: SplatAlign = {
  x: 0,
  y: 0,
  z: 0,
  rotXDeg: 0,
  rotYDeg: 0,
  rotZDeg: 0,
  scale: 1,
  flipUpright: false,
}

export const DEFAULT_GROUT_MM = 4
export const DEFAULT_GROUT_COLOR = '#c8bfb2'
export const DEFAULT_TILE_ID = 'sandstone'
export const DEFAULT_TILE_HEIGHT_MM = 3
export const DEFAULT_CABINET_COLOR = '#f3f0e8'
export const DEFAULT_COUNTER_COLOR = '#2c2c2c'

type Session = {
  pose: SplatAlign
  ground: GroundSettings
  roof: RoofSettings
  floor: FloorSettings
  showFloor: boolean
  showSplat: boolean
  showGround: boolean
  showWall: boolean
  showRoof: boolean
  showStrip: boolean
  showSide: boolean
  showGrid: boolean
  groutMm: number
  groutColor: string
  tileId: string
  tileHeightMm: number
  cabinetColor: string
  counterColor: string
  floorNodes: FloorNode[]
  floorOutlineEdited: boolean
  floorHandles: boolean
  frontZone: FrontZone
  sideZone: SideZone
}

type State = {
  items: FurnitureItem[]
  selectedId: string | null
  snap: boolean
  snapSize: number
  showGround: boolean
  showWall: boolean
  showRoof: boolean
  showFloor: boolean
  showSplat: boolean
  showStrip: boolean
  showSide: boolean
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
  splatFingerprint: string
  splatLabel: string
  ground: GroundSettings
  roof: RoofSettings
  floor: FloorSettings
  alignments: AlignmentRecord[]
  groutMm: number
  groutColor: string
  tileId: string
  tileUploads: TileUpload[]
  tilePackages: TilePackage[]
  tilePackagesReady: boolean
  tileHeightMm: number
  cabinetColor: string
  counterColor: string
  floorNodes: FloorNode[]
  floorOutlineEdited: boolean
  floorHandles: boolean
  frontZone: FrontZone
  sideZone: SideZone
  selectedFloorNodeId: string | null
  selectedSideNodeId: string | null
}

const interaction = {
  pending: null as null | { id: string; dx: number; dy: number; dz: number; cx: number; cy: number },
  meshDrag: null as null | { id: string; dx: number; dy: number; dz: number },
  gizmo: false,
}

let uploadSeq = 1

const session = loadSession()

let state: State = {
  items: loadCurrent(session),
  selectedId: null,
  snap: true,
  snapSize: 0.25,
  showGround: session.showGround,
  showWall: session.showWall,
  showRoof: session.showRoof,
  showFloor: session.showFloor,
  showSplat: session.showSplat,
  showStrip: session.showStrip,
  showSide: session.showSide,
  activePlane: 'ground',
  showGrid: session.showGrid,
  hour: 13,
  view: 'orbit',
  dragging: false,
  userPresets: loadPresets(),
  status: '',
  splatAlign: session.pose,
  splatCatalog: [],
  splatFile: null,
  splatUpload: null,
  splatFingerprint: '',
  splatLabel: 'Looking for a splat…',
  ground: session.ground,
  roof: session.roof,
  floor: session.floor,
  alignments: loadAlignments(),
  groutMm: session.groutMm,
  groutColor: session.groutColor,
  tileId: session.tileId,
  tileUploads: [],
  tilePackages: [],
  tilePackagesReady: false,
  tileHeightMm: session.tileHeightMm,
  cabinetColor: session.cabinetColor,
  counterColor: session.counterColor,
  floorNodes: session.floorNodes,
  floorOutlineEdited: session.floorOutlineEdited,
  floorHandles: session.floorHandles,
  frontZone: session.frontZone,
  sideZone: session.sideZone,
  selectedFloorNodeId: null,
  selectedSideNodeId: null,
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

function settingsOf(
  ground: GroundSettings = state.ground,
  roof: RoofSettings = state.roof,
  floor: FloorSettings = state.floor,
): PlaneSettings {
  return { ground, roof, floor }
}

function hexColor(value: unknown, fallback: string) {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback
}

export function toSaved(items: FurnitureItem[]): SavedItem[] {
  return items.map((item) => {
    const modelUrl = libraryModelUrlOrNull(item.modelUrl)
    return {
      type: item.type,
      x: round(item.position[0]),
      y: round(item.position[1]),
      z: round(item.position[2]),
      rotationDeg: round((item.rotationY * 180) / Math.PI),
      plane: item.plane,
      modelName: item.modelName,
      ...(modelUrl ? { modelUrl } : {}),
      ...(item.type === 'custom' ? { scale: round(item.modelScale ?? 1) } : {}),
      ...(item.type === 'custom' && item.stayLevel ? { level: true } : {}),
      ...(item.type === 'custom' && item.footprint
        ? { footprint: { width: round(item.footprint.width), depth: round(item.footprint.depth) } }
        : {}),
    }
  })
}

function round(n: number) {
  return Math.round(n * 1000) / 1000
}

function finite(value: unknown, fallback: number) {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : fallback
}

function clampNum(value: unknown, min: number, max: number, fallback: number) {
  return Math.min(max, Math.max(min, finite(value, fallback)))
}

export function sanitizePose(data: (Partial<SplatAlign> & { yawDeg?: number }) | null | undefined): SplatAlign {
  const scale = finite(data?.scale, 1)
  return {
    x: finite(data?.x, 0),
    y: finite(data?.y, 0),
    z: finite(data?.z, 0),
    rotXDeg: finite(data?.rotXDeg, 0),
    rotYDeg: finite(data?.rotYDeg ?? data?.yawDeg, 0),
    rotZDeg: finite(data?.rotZDeg, 0),
    scale: Math.min(100, Math.max(0.01, scale)),
    flipUpright: Boolean(data?.flipUpright),
  }
}

function hydrate(saved: SavedItem, planes: PlaneSettings): FurnitureItem {
  const plane = saved.plane === 'wall' || saved.plane === 'roof' ? saved.plane : 'ground'
  const rotationY = (saved.rotationDeg * Math.PI) / 180
  const raw: [number, number, number] = [saved.x, saved.y ?? 0, saved.z]
  const position = projectToPlane(plane, saved.type, raw, { settings: planes, yaw: rotationY })
  if (plane === 'roof' && saved.y != null) position[1] = round(saved.y)
  return {
    id: uid(),
    type: saved.type,
    name: saved.modelName || TYPE_LABEL[saved.type],
    plane,
    position,
    rotationY,
    modelName: saved.modelName,
    modelUrl: libraryModelUrlOrNull(saved.modelUrl),
    ...(saved.type === 'custom' ? { modelScale: clampNum(saved.scale, 0.05, 50, 1) } : {}),
    ...(saved.type === 'custom' && saved.level ? { stayLevel: true } : {}),
    ...(saved.type === 'custom' && saved.footprint ? { footprint: savedFootprint(saved.footprint) } : {}),
  }
}

function savedFootprint(value: { width: number; depth: number } | undefined) {
  if (!value) return undefined
  const width = clampNum(value.width, 0.01, 40, 0)
  const depth = clampNum(value.depth, 0.01, 40, 0)
  if (width < 0.01 || depth < 0.01) return undefined
  return { width, depth }
}

function clearPin(item: FurnitureItem): FurnitureItem {
  if (!item.pinned) return item
  const next = { ...item }
  delete next.pinned
  return next
}

/**
 * A wider or deeper reference moves the tilt pivot. Rewrite patio coordinates so
 * each floor piece keeps the world point it had before the size change.
 * Pitch, roll, floor height, and floor pitch are left for the next draw, so those
 * still carry the piece with the floor.
 */
function preserveWorldOnGroundSize(
  items: FurnitureItem[],
  prevGround: GroundSettings,
  nextGround: GroundSettings,
  prevFloor: FloorSettings,
  nextFloor: FloorSettings,
) {
  const widthSame = Math.abs(prevGround.width - nextGround.width) < 1e-6
  const depthSame = Math.abs(prevGround.depth - nextGround.depth) < 1e-6
  if (widthSame && depthSame) return items.map(clearPin)
  const sizedGround: GroundSettings = { ...nextGround, pitchDeg: prevGround.pitchDeg, rollDeg: prevGround.rollDeg }
  const sizedFloor: FloorSettings = { ...nextFloor, height: prevFloor.height, pitchDeg: prevFloor.pitchDeg }
  return items.map((item) => {
    const next = clearPin(item)
    if (item.plane !== 'ground') return next
    const contact = floorToWorld(item.position[0], item.position[2], prevGround, prevFloor)
    const patio = worldToFloor(contact, sizedGround, sizedFloor)
    return { ...next, position: [round(patio.x), 0, round(patio.z)] as [number, number, number] }
  })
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

function builtinTile(id: string) {
  return id === 'sandstone' || id === 'concrete' || id === 'terracotta'
}

function storedTileId(id: string) {
  return builtinTile(id) || id.startsWith('pkg:') ? id : DEFAULT_TILE_ID
}

function sanitizeFloorNodes(value: unknown): FloorNode[] {
  if (!Array.isArray(value)) return []
  const nodes: FloorNode[] = []
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') continue
    const rec = entry as { id?: unknown; x?: unknown; z?: unknown }
    if (typeof rec.id !== 'string' || !rec.id) continue
    if (!Number.isFinite(rec.x) || !Number.isFinite(rec.z)) continue
    nodes.push({ id: rec.id, x: rec.x as number, z: rec.z as number })
    if (nodes.length >= 32) break
  }
  return nodes
}

function sanitizeFrontZone(value: unknown): FrontZone {
  const base = { ...DEFAULT_FRONT_ZONE }
  if (!value || typeof value !== 'object') return base
  const rec = value as Partial<FrontZone>
  const texture = zoneTexture(rec.texture)
  return {
    edited: rec.edited === true,
    x: clampNum(rec.x, -30, 50, 0),
    z: clampNum(rec.z, -5, 40, 0),
    width: clampNum(rec.width, 0.3, 40, 0.3),
    depth: clampNum(rec.depth, 0.05, 8, 0.3),
    texture,
    uploadUrl: null,
  }
}

function persistedFrontZone(zone: FrontZone): FrontZone {
  return {
    ...zone,
    texture: zone.texture === 'upload' ? 'grass' : zone.texture,
    uploadUrl: null,
  }
}

function zoneTexture(value: unknown): FrontTexture {
  if (value === 'pebbles') return 'cobble'
  if (value === 'grass' || value === 'turf' || value === 'cobble' || value === 'granite') return value
  return 'grass'
}

function sanitizeSideZone(value: unknown): SideZone {
  const base = { ...DEFAULT_SIDE_ZONE }
  if (!value || typeof value !== 'object') return base
  const rec = value as Partial<SideZone>
  const placed = typeof rec.x === 'number' && typeof rec.z === 'number' && typeof rec.width === 'number' && typeof rec.depth === 'number'
  const nodes = sanitizeFloorNodes(rec.nodes)
  if (!placed) return { ...base, nodes: [], texture: zoneTexture(rec.texture) }
  return {
    x: clampNum(rec.x, -30, 50, base.x),
    z: clampNum(rec.z, -5, 40, base.z),
    width: clampNum(rec.width, 0.3, 40, base.width),
    depth: clampNum(rec.depth, 0.3, 40, base.depth),
    edited: rec.edited === true && nodes.length >= 3,
    handles: rec.handles === true,
    nodes,
    texture: zoneTexture(rec.texture),
    uploadUrl: null,
  }
}

function persistedSideZone(zone: SideZone): SideZone {
  return {
    ...zone,
    nodes: zone.nodes,
    texture: zone.texture === 'upload' ? 'grass' : zone.texture,
    uploadUrl: null,
  }
}

function sideNodeBounds(nodes: FloorNode[]) {
  let minX = Infinity
  let maxX = -Infinity
  let minZ = Infinity
  let maxZ = -Infinity
  for (const node of nodes) {
    minX = Math.min(minX, node.x)
    maxX = Math.max(maxX, node.x)
    minZ = Math.min(minZ, node.z)
    maxZ = Math.max(maxZ, node.z)
  }
  return {
    x: (minX + maxX) / 2,
    z: (minZ + maxZ) / 2,
    width: Math.max(maxX - minX, 0.3),
    depth: Math.max(maxZ - minZ, 0.3),
  }
}

function placeSideNodes(nodes: FloorNode[], from: SideZone, to: Pick<SideZone, 'x' | 'z' | 'width' | 'depth'>) {
  const sx = from.width > 1e-6 ? to.width / from.width : 1
  const sz = from.depth > 1e-6 ? to.depth / from.depth : 1
  return nodes.map((node) => ({
    ...node,
    x: to.x + (node.x - from.x) * sx,
    z: to.z + (node.z - from.z) * sz,
  }))
}

function sideHandlesFor(zone: SideZone) {
  return sideZoneCorners(zone, zone.nodes).map((node) => ({ ...node, id: node.id || uid() }))
}

function freshRectangle(ground: GroundSettings, floor: FloorSettings, existing: FloorNode[] = []) {
  return rectangleNodes(ground, floor, existing).map((node) => ({ ...node, id: node.id || uid() }))
}

function persistSession() {
  try {
    const payload: Session = {
      pose: state.splatAlign,
      ground: state.ground,
      roof: state.roof,
      floor: state.floor,
      showFloor: state.showFloor,
      showSplat: state.showSplat,
      showGround: state.showGround,
      showWall: state.showWall,
      showRoof: state.showRoof,
      showStrip: state.showStrip,
      showSide: state.showSide,
      showGrid: state.showGrid,
      groutMm: state.groutMm,
      groutColor: state.groutColor,
      tileId: storedTileId(state.tileId),
      tileHeightMm: state.tileHeightMm,
      cabinetColor: state.cabinetColor,
      counterColor: state.counterColor,
      floorNodes: state.floorNodes,
      floorOutlineEdited: state.floorOutlineEdited,
      floorHandles: state.floorHandles,
      frontZone: persistedFrontZone(state.frontZone),
      sideZone: persistedSideZone(state.sideZone),
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(payload))
  } catch {
    /* ignore quota */
  }
}

function persistAlignments(alignments: AlignmentRecord[]) {
  try {
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(alignments))
  } catch {
    /* ignore quota */
  }
}

function loadCurrent(planes: Session): FurnitureItem[] {
  try {
    const raw = localStorage.getItem(CURRENT_KEY)
    if (!raw) return []
    const parsed = parseLayout(JSON.parse(raw))
    const settings = { ground: planes.ground, roof: planes.roof, floor: planes.floor }
    return parsed.items.map((item) => hydrate(item, settings))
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

function loadSession(): Session {
  const base: Session = {
    pose: { ...DEFAULT_SPLAT_ALIGN },
    ground: { ...DEFAULT_GROUND },
    roof: { ...DEFAULT_ROOF },
    floor: { ...DEFAULT_FLOOR },
    showFloor: true,
    showSplat: true,
    showGround: true,
    showWall: true,
    showRoof: true,
    showStrip: true,
    showSide: true,
    showGrid: false,
    groutMm: DEFAULT_GROUT_MM,
    groutColor: DEFAULT_GROUT_COLOR,
    tileId: DEFAULT_TILE_ID,
    tileHeightMm: DEFAULT_TILE_HEIGHT_MM,
    cabinetColor: DEFAULT_CABINET_COLOR,
    counterColor: DEFAULT_COUNTER_COLOR,
    floorNodes: [],
    floorOutlineEdited: false,
    floorHandles: false,
    frontZone: { ...DEFAULT_FRONT_ZONE },
    sideZone: { ...DEFAULT_SIDE_ZONE, nodes: [] },
  }
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (raw) {
      const data = JSON.parse(raw) as Partial<Session>
      const ground = sanitizeGround(data.ground)
      return {
        pose: sanitizePose(data.pose),
        ground,
        roof: sanitizeRoof(data.roof),
        floor: sanitizeFloor(data.floor, ground),
        showFloor: data.showFloor !== false,
        showSplat: data.showSplat !== false,
        showGround: data.showGround !== false,
        showWall: data.showWall !== false,
        showRoof: data.showRoof !== false,
        showStrip: data.showStrip !== false,
        showSide: data.showSide !== false,
        showGrid: data.showGrid === true,
        groutMm: clampNum(data.groutMm, 0, 30, DEFAULT_GROUT_MM),
        groutColor: hexColor(data.groutColor, base.groutColor),
        tileId: storedTileId(typeof data.tileId === 'string' ? data.tileId : ''),
        tileHeightMm: clampNum(data.tileHeightMm, 0, 20, DEFAULT_TILE_HEIGHT_MM),
        cabinetColor: hexColor(data.cabinetColor, base.cabinetColor),
        counterColor: hexColor(data.counterColor, base.counterColor),
        floorNodes: sanitizeFloorNodes(data.floorNodes),
        floorOutlineEdited: data.floorOutlineEdited === true,
        floorHandles: data.floorHandles === true,
        frontZone: sanitizeFrontZone(data.frontZone),
        sideZone: sanitizeSideZone(data.sideZone),
      }
    }
  } catch {
    /* use defaults, then legacy pose */
  }
  try {
    const legacy = localStorage.getItem(SPLAT_KEY)
    if (legacy) base.pose = sanitizePose(JSON.parse(legacy) as Partial<SplatAlign> & { yawDeg?: number })
  } catch {
    /* ignore */
  }
  return base
}

function loadAlignments(): AlignmentRecord[] {
  try {
    const raw = localStorage.getItem(LIBRARY_KEY)
    if (!raw) return []
    const data = JSON.parse(raw) as unknown
    if (!Array.isArray(data)) return []
      const records: AlignmentRecord[] = []
    for (const entry of data) {
      if (!entry || typeof entry !== 'object') continue
      const e = entry as Partial<AlignmentRecord>
      if (typeof e.id !== 'string' || typeof e.name !== 'string') continue
      const ground = sanitizeGround(e.ground)
      records.push({
        id: e.id,
        name: e.name,
        fileName: typeof e.fileName === 'string' ? e.fileName : 'unsaved',
        contentHash: typeof e.contentHash === 'string' ? e.contentHash : '',
        savedAt: typeof e.savedAt === 'string' ? e.savedAt : new Date(0).toISOString(),
        pose: sanitizePose(e.pose),
        ground,
        roof: sanitizeRoof(e.roof),
        floor: sanitizeFloor(e.floor, ground),
      })
    }
    return records
  } catch {
    return []
  }
}

function emptySplatLabel(files: string[]) {
  return files.length
    ? `Showing public/splats/${files[0]}`
    : 'No .ply or .splat in public/splats. Upload one, or drop a file in that folder and refresh.'
}

function latestMatch(fileName: string, contentHash: string) {
  const matches = state.alignments.filter((record) => record.fileName === fileName && record.contentHash === contentHash)
  matches.sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1))
  return matches[0] ?? null
}

function applyRecord(record: AlignmentRecord, status: string, extra?: Partial<State>) {
  const ground = sanitizeGround(record.ground)
  const roof = sanitizeRoof(record.roof)
  const floor = sanitizeFloor(record.floor, ground)
  const splatAlign = sanitizePose(record.pose)
  const items = preserveWorldOnGroundSize(state.items, state.ground, ground, state.floor, floor)
  set({ ground, roof, floor, splatAlign, items, status, ...extra })
  persistCurrent(items)
  persistSession()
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

function tileFromFiles(name: string, tagged: { file: File; kind: TileMapKind }[]): TileUpload {
  const maps: TileUpload['maps'] = {}
  for (const entry of tagged) {
    if (maps[entry.kind]) continue
    maps[entry.kind] = { url: URL.createObjectURL(entry.file), name: entry.file.name }
  }
  return { id: uid(), name, maps }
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
    let raw = selected.position
    if (activePlane === 'wall' && selected.plane === 'ground' && selected.type !== 'fan' && selected.type !== 'light') {
      const y = floorToWorld(raw[0], WALL_SETBACK[selected.type], state.ground, state.floor)[1]
      raw = [raw[0], y, raw[2]]
    }
    const position = projectToPlane(activePlane, selected.type, raw, { settings: settingsOf(), yaw: selected.rotationY })
    const items = state.items.map((item) => (item.id === selected.id ? { ...item, plane: activePlane, position } : item))
    set({ activePlane, items, status: `${selected.name} on the ${activePlane} plane` })
    persistCurrent(items)
  },
  setGuide(plane: SnapPlaneId, visible: boolean) {
    if (plane === 'ground') set({ showGround: visible })
    else if (plane === 'wall') set({ showWall: visible })
    else set({ showRoof: visible })
    persistSession()
  },
  setShowFloor(showFloor: boolean) {
    set({ showFloor })
    persistSession()
  },
  setShowSplat(showSplat: boolean) {
    set({ showSplat })
    persistSession()
  },
  setShowStrip(showStrip: boolean) {
    set({ showStrip })
    persistSession()
  },
  setShowSide(showSide: boolean) {
    set({ showSide })
    persistSession()
  },
  setGrid(showGrid: boolean) {
    set({ showGrid })
    persistSession()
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
  setGround(patch: Partial<GroundSettings>) {
    const ground = sanitizeGround({ ...state.ground, ...patch })
    const floor = sanitizeFloor(state.floor, ground)
    const items = preserveWorldOnGroundSize(state.items, state.ground, ground, state.floor, floor)
    const floorNodes = !state.floorOutlineEdited && state.floorNodes.length === 4 ? freshRectangle(ground, floor, state.floorNodes) : state.floorNodes
    set({ ground, floor, items, floorNodes })
    persistCurrent(items)
    persistSession()
  },
  setFloor(patch: Partial<FloorSettings>) {
    const floor = sanitizeFloor({ ...state.floor, ...patch }, state.ground)
    if (
      floor.left === state.floor.left &&
      floor.right === state.floor.right &&
      floor.front === state.floor.front &&
      floor.height === state.floor.height &&
      floor.pitchDeg === state.floor.pitchDeg &&
      floor.clipHeight === state.floor.clipHeight
    ) {
      return
    }
    const floorNodes = !state.floorOutlineEdited && state.floorNodes.length === 4 ? freshRectangle(state.ground, floor, state.floorNodes) : state.floorNodes
    set({ floor, floorNodes })
    persistSession()
  },
  showFloorHandles() {
    if (state.floorNodes.length === 0) {
      set({ floorNodes: freshRectangle(state.ground, state.floor), floorOutlineEdited: false, floorHandles: true, status: 'Corner handles are on the floor. Drag one to shape the tiles.' })
    } else {
      set({ floorHandles: true, status: 'Drag a handle to shape the tiles. Done hides the handles.' })
    }
    persistSession()
  },
  finishFloorOutline() {
    set({ floorHandles: false, status: state.floorOutlineEdited ? 'Tiles keep this outline.' : 'Tiles fill the rectangular floor.' })
    persistSession()
  },
  addFloorNode() {
    if (!state.floorHandles || state.floorNodes.length === 0) {
      actions.showFloorHandles()
      return
    }
    const nodes = state.floorNodes
    const last = nodes[nodes.length - 1]
    const first = nodes[0]
    if (!last || !first) return
    const cx = nodes.reduce((sum, node) => sum + node.x, 0) / nodes.length
    const cz = nodes.reduce((sum, node) => sum + node.z, 0) / nodes.length
    const node = {
      id: uid(),
      x: (last.x + first.x) / 2 * 0.82 + cx * 0.18,
      z: (last.z + first.z) / 2 * 0.82 + cz * 0.18,
    }
    set({ floorNodes: [...nodes, node], floorOutlineEdited: true, status: 'Tiles follow the floor outline.' })
    persistSession()
  },
  selectFloorNode(id: string) {
    set({ selectedFloorNodeId: id })
  },
  moveFloorNode(id: string, x: number, z: number) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return
    const nextX = Math.min(60, Math.max(-30, x))
    const nextZ = Math.min(40, Math.max(-5, z))
    const floorNodes = state.floorNodes.map((node) => (node.id === id ? { ...node, x: nextX, z: nextZ } : node))
    set({ floorNodes, floorOutlineEdited: true, selectedFloorNodeId: id })
    persistSession()
  },
  deleteFloorNode(id?: string) {
    const nodes = state.floorNodes
    if (nodes.length <= 3) {
      set({ status: 'The tile outline needs at least three nodes.' })
      return
    }
    const target = id && nodes.some((node) => node.id === id) ? id : state.selectedFloorNodeId
    const removeId = target && nodes.some((node) => node.id === target) ? target : nodes[nodes.length - 1]?.id
    if (!removeId) return
    const floorNodes = nodes.filter((node) => node.id !== removeId)
    set({
      floorNodes,
      floorOutlineEdited: true,
      selectedFloorNodeId: floorNodes[floorNodes.length - 1]?.id ?? null,
      status: 'That floor node is removed.',
    })
    persistSession()
  },
  resetFloorOutline() {
    set({ floorNodes: [], floorOutlineEdited: false, floorHandles: false, selectedFloorNodeId: null, status: 'Tiles fill the rectangular floor.' })
    persistSession()
  },
  setFrontZone(patch: Partial<Pick<FrontZone, 'x' | 'z' | 'width' | 'depth' | 'texture'>>) {
    const current = frontZonePlacement(state.ground, state.floor, state.frontZone, state.floorNodes, state.floorOutlineEdited)
    const geometry = patch.x != null || patch.z != null || patch.width != null || patch.depth != null
    const edited = state.frontZone.edited || geometry
    const next: FrontZone = {
      edited,
      x: clampNum(patch.x ?? current.rightX, -30, 50, current.rightX),
      z: clampNum(patch.z ?? current.outerZ, -5, 40, current.outerZ),
      width: clampNum(patch.width ?? current.width, 0.3, 40, current.width),
      depth: clampNum(patch.depth ?? current.depth, 0.05, 8, current.depth),
      texture: patch.texture ?? state.frontZone.texture,
      uploadUrl: state.frontZone.uploadUrl,
    }
    set({ frontZone: next })
    persistSession()
  },
  setFrontZoneUpload(file: File) {
    if (!file.type.startsWith('image/')) {
      set({ status: 'The strip texture needs an image file.' })
      return
    }
    if (state.frontZone.uploadUrl) URL.revokeObjectURL(state.frontZone.uploadUrl)
    const uploadUrl = URL.createObjectURL(file)
    set({ frontZone: { ...state.frontZone, texture: 'upload', uploadUrl }, status: 'Front strip uses the uploaded texture.' })
    persistSession()
  },
  setSideZone(patch: Partial<Pick<SideZone, 'x' | 'z' | 'width' | 'depth' | 'texture'>>) {
    const current = state.sideZone
    const rect = {
      x: clampNum(patch.x ?? current.x, -30, 50, current.x),
      z: clampNum(patch.z ?? current.z, -5, 40, current.z),
      width: clampNum(patch.width ?? current.width, 0.3, 40, current.width),
      depth: clampNum(patch.depth ?? current.depth, 0.3, 40, current.depth),
    }
    const geometry = patch.x != null || patch.z != null || patch.width != null || patch.depth != null
    let nodes = current.nodes
    if (geometry && current.edited && current.nodes.length >= 3) nodes = placeSideNodes(current.nodes, current, rect)
    else if (geometry && current.handles && !current.edited) nodes = sideHandlesFor({ ...current, ...rect })
    const next: SideZone = {
      ...current,
      ...rect,
      nodes,
      texture: patch.texture ?? current.texture,
    }
    set({ sideZone: next })
    persistSession()
  },
  showSideHandles() {
    const current = state.sideZone
    const nodes = current.edited && current.nodes.length >= 3 ? current.nodes : sideHandlesFor(current)
    set({ sideZone: { ...current, nodes, handles: true }, status: 'Drag a handle to shape the left zone. Done hides the handles.' })
    persistSession()
  },
  finishSideOutline() {
    set({ sideZone: { ...state.sideZone, handles: false }, status: state.sideZone.edited ? 'The left zone keeps this outline.' : 'The left zone keeps its rectangle.' })
    persistSession()
  },
  addSideNode() {
    if (!state.sideZone.handles || state.sideZone.nodes.length === 0) {
      actions.showSideHandles()
      return
    }
    const nodes = state.sideZone.nodes
    const last = nodes[nodes.length - 1]
    const first = nodes[0]
    if (!last || !first) return
    const cx = nodes.reduce((sum, node) => sum + node.x, 0) / nodes.length
    const cz = nodes.reduce((sum, node) => sum + node.z, 0) / nodes.length
    const node = {
      id: uid(),
      x: ((last.x + first.x) / 2) * 0.82 + cx * 0.18,
      z: ((last.z + first.z) / 2) * 0.82 + cz * 0.18,
    }
    const nextNodes = [...nodes, node]
    set({
      sideZone: { ...state.sideZone, ...sideNodeBounds(nextNodes), nodes: nextNodes, edited: true },
      status: 'The left zone follows its outline.',
    })
    persistSession()
  },
  selectSideNode(id: string) {
    set({ selectedSideNodeId: id })
  },
  moveSideNode(id: string, x: number, z: number) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return
    const nextX = Math.min(60, Math.max(-30, x))
    const nextZ = Math.min(40, Math.max(-5, z))
    const nodes = state.sideZone.nodes.map((node) => (node.id === id ? { ...node, x: nextX, z: nextZ } : node))
    set({ sideZone: { ...state.sideZone, ...sideNodeBounds(nodes), nodes, edited: true }, selectedSideNodeId: id })
    persistSession()
  },
  deleteSideNode(id?: string) {
    const nodes = state.sideZone.nodes
    if (nodes.length <= 3) {
      set({ status: 'The left zone needs at least three nodes.' })
      return
    }
    const target = id && nodes.some((node) => node.id === id) ? id : state.selectedSideNodeId
    const removeId = target && nodes.some((node) => node.id === target) ? target : nodes[nodes.length - 1]?.id
    if (!removeId) return
    const nextNodes = nodes.filter((node) => node.id !== removeId)
    set({
      sideZone: { ...state.sideZone, ...sideNodeBounds(nextNodes), nodes: nextNodes, edited: true },
      selectedSideNodeId: nextNodes[nextNodes.length - 1]?.id ?? null,
      status: 'That left-zone node is removed.',
    })
    persistSession()
  },
  resetSideOutline() {
    set({
      sideZone: { ...state.sideZone, nodes: [], edited: false, handles: false },
      selectedSideNodeId: null,
      status: 'The left zone is back to its rectangle.',
    })
    persistSession()
  },
  setSideUpload(file: File) {
    if (!file.type.startsWith('image/')) {
      set({ status: 'The left zone needs an image file.' })
      return
    }
    if (state.sideZone.uploadUrl) URL.revokeObjectURL(state.sideZone.uploadUrl)
    const uploadUrl = URL.createObjectURL(file)
    set({ sideZone: { ...state.sideZone, texture: 'upload', uploadUrl }, status: 'The left zone uses the uploaded texture.' })
    persistSession()
  },
  setRoof(patch: Partial<RoofSettings>) {
    const roof = sanitizeRoof({ ...state.roof, ...patch })
    set({ roof })
    persistSession()
  },
  resetPlanes() {
    const ground = { ...DEFAULT_GROUND }
    const roof = { ...DEFAULT_ROOF }
    const floor = { ...DEFAULT_FLOOR }
    const items = preserveWorldOnGroundSize(state.items, state.ground, ground, state.floor, floor)
    if (state.frontZone.uploadUrl) URL.revokeObjectURL(state.frontZone.uploadUrl)
    if (state.sideZone.uploadUrl) URL.revokeObjectURL(state.sideZone.uploadUrl)
    set({
      ground,
      roof,
      floor,
      items,
      floorNodes: [],
      floorOutlineEdited: false,
      floorHandles: false,
      frontZone: { ...DEFAULT_FRONT_ZONE },
      sideZone: { ...DEFAULT_SIDE_ZONE, nodes: [] },
      status: 'Reference is 16.70 × 5.00 m. The new floor matches it. Ceiling is 16.70 × 5.00 m, 3.12 m at the wall, 5°.',
    })
    persistCurrent(items)
    persistSession()
  },
  setFinishes(patch: { cabinetColor?: string; counterColor?: string }) {
    const cabinetColor = patch.cabinetColor ? hexColor(patch.cabinetColor, state.cabinetColor) : state.cabinetColor
    const counterColor = patch.counterColor ? hexColor(patch.counterColor, state.counterColor) : state.counterColor
    set({ cabinetColor, counterColor })
    persistSession()
  },
  spawn(type: FurnitureType, extra?: { modelUrl?: string; modelName?: string }) {
    const plane = planeForNewPiece(type, state.activePlane)
    const n = state.items.length
    const x = 2 + (n % 5) * 2.8
    const z = plane === 'wall' ? 0 : 1.6 + Math.floor(n / 5) * 1.4
    const y =
      plane === 'wall'
        ? type === 'light'
          ? 1.7
          : type === 'fan'
            ? 2.5
            : floorToWorld(x, WALL_SETBACK[type], state.ground, state.floor)[1]
        : plane === 'roof'
          ? roofHeight(z, state.roof)
          : 0
    const item: FurnitureItem = {
      id: uid(),
      type,
      name: extra?.modelName || TYPE_LABEL[type],
      plane,
      position: projectToPlane(plane, type, [x, y, z], { settings: settingsOf(), yaw: 0 }),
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
    patch: Partial<Pick<FurnitureItem, 'position' | 'rotationY' | 'plane' | 'modelScale'>>,
    options?: { prefer?: 'y' | 'z' },
  ) {
    let activePlane = state.activePlane
    const items = state.items.map((item) => {
      if (item.id !== id) return item
      const plane = patch.plane ?? item.plane
      const nextPatch =
        patch.modelScale == null ? patch : { ...patch, modelScale: clampNum(patch.modelScale, 0.05, 50, item.modelScale ?? 1) }
      if (nextPatch.position || nextPatch.plane) {
        const position = projectToPlane(plane, item.type, nextPatch.position ?? item.position, {
          prefer: options?.prefer,
          settings: settingsOf(),
          yaw: nextPatch.rotationY ?? item.rotationY,
        })
        if (state.selectedId === id) activePlane = plane
        const next = { ...item, ...nextPatch, plane, position }
        delete next.pinned
        return next
      }
      return { ...item, ...nextPatch }
    })
    set({ items, activePlane })
    persistCurrent(items)
  },
  setStayLevel(id: string, stayLevel: boolean) {
    const found = state.items.find((item) => item.id === id)
    if (!found || found.type !== 'custom' || found.plane !== 'ground') return
    if (Boolean(found.stayLevel) === stayLevel) return
    const items = state.items.map((item) => {
      if (item.id !== id) return item
      if (!stayLevel) {
        const next = { ...item }
        delete next.stayLevel
        return next
      }
      return { ...item, stayLevel: true }
    })
    set({ items, status: stayLevel ? `${found.name} stays level on the low side` : `${found.name} follows the floor` })
    persistCurrent(items)
  },
  setFootprint(id: string, width: number, depth: number) {
    const found = state.items.find((item) => item.id === id)
    if (!found || found.type !== 'custom') return
    const footprint = { width: round(width), depth: round(depth) }
    if (footprint.width < 0.01 || footprint.depth < 0.01) return
    if (
      found.footprint &&
      Math.abs(found.footprint.width - footprint.width) < 1e-4 &&
      Math.abs(found.footprint.depth - footprint.depth) < 1e-4
    ) {
      return
    }
    const items = state.items.map((item) => (item.id === id ? { ...item, footprint } : item))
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
    set({ items: [], selectedId: null, status: 'Cleared layout' })
    persistCurrent([])
  },
  loadSaved(items: SavedItem[], label: string) {
    const next = items.map((item) => hydrate(item, settingsOf()))
    set({ items: next, selectedId: null, status: `Loaded “${label}”` })
    persistCurrent(next)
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
    const match = latestMatch(name, 'catalog')
    const extra: Partial<State> = {
      splatFile: name,
      splatUpload: null,
      splatFingerprint: '',
      splatLabel: `Showing public/splats/${name}`,
    }
    if (match) {
      applyRecord(match, `Restored “${match.name}” for ${name}`, extra)
      return
    }
    set({ ...extra, splatAlign: { ...DEFAULT_SPLAT_ALIGN }, status: `Loading ${name}` })
    persistSession()
  },
  loadSplatFile(file: File) {
    const kind = splatKind(file.name)
    if (!kind) {
      set({ status: 'Use a .ply or .splat file' })
      return
    }
    void file.arrayBuffer().then((buffer) => {
      const bytes = new Uint8Array(buffer)
      const contentHash = fingerprintBytes(bytes)
      const splatUpload: SplatUpload = { id: uploadSeq++, name: file.name, bytes, kind }
      const match = latestMatch(file.name, contentHash)
      if (match) {
        applyRecord(match, `Restored “${match.name}” for ${file.name}`, {
          splatUpload,
          splatFingerprint: contentHash,
          splatLabel: `Loading ${file.name}`,
        })
        return
      }
      const different = state.splatFingerprint !== '' && state.splatFingerprint !== contentHash
      set({
        splatUpload,
        splatFingerprint: contentHash,
        splatLabel: `Loading ${file.name}`,
        status: different ? `${file.name} has no saved alignment` : `Loading ${file.name}`,
        ...(different ? { splatAlign: { ...DEFAULT_SPLAT_ALIGN } } : {}),
      })
      if (different) persistSession()
    })
  },
  clearSplatUpload() {
    const splatFile = state.splatFile
    set({
      splatUpload: null,
      splatFingerprint: '',
      splatLabel: emptySplatLabel(splatFile ? [splatFile] : state.splatCatalog),
      status: splatFile ? `Showing public/splats/${splatFile}` : 'Cleared the uploaded splat',
    })
  },
  setSplatAlign(patch: Partial<SplatAlign>) {
    const splatAlign = sanitizePose({ ...state.splatAlign, ...patch })
    set({ splatAlign })
    persistSession()
  },
  saveAlignment(name: string) {
    const trimmed = name.trim()
    if (!trimmed) {
      set({ status: 'Name the alignment first' })
      return
    }
    const fileName = state.splatUpload?.name ?? state.splatFile ?? 'unsaved'
    const contentHash = state.splatUpload ? state.splatFingerprint : state.splatFile ? 'catalog' : ''
    const record: AlignmentRecord = {
      id: uid(),
      name: trimmed,
      fileName,
      contentHash,
      savedAt: new Date().toISOString(),
      pose: { ...state.splatAlign },
      ground: { ...state.ground },
      roof: { ...state.roof },
      floor: { ...state.floor },
    }
    const alignments = [...state.alignments, record]
    set({ alignments, status: `Saved “${trimmed}” in this browser` })
    persistAlignments(alignments)
  },
  restoreAlignment(id: string) {
    const record = state.alignments.find((entry) => entry.id === id)
    if (!record) return
    applyRecord(record, `Restored “${record.name}”`)
  },
  renameAlignment(id: string, name: string) {
    const trimmed = name.trim()
    if (!trimmed) {
      set({ status: 'Name the alignment first' })
      return
    }
    const alignments = state.alignments.map((entry) => (entry.id === id ? { ...entry, name: trimmed } : entry))
    set({ alignments, status: `Renamed to “${trimmed}”` })
    persistAlignments(alignments)
  },
  deleteAlignment(id: string) {
    const alignments = state.alignments.filter((entry) => entry.id !== id)
    set({ alignments, status: 'Deleted alignment' })
    persistAlignments(alignments)
  },
  resetSplatAlign() {
    const splatAlign = { ...DEFAULT_SPLAT_ALIGN }
    set({ splatAlign, status: 'Pose reset' })
    persistSession()
  },
  setGrout(patch: { groutMm?: number; groutColor?: string }) {
    const groutMm = patch.groutMm != null ? clampNum(patch.groutMm, 0, 30, state.groutMm) : state.groutMm
    const groutColor =
      patch.groutColor && /^#[0-9a-fA-F]{6}$/.test(patch.groutColor) ? patch.groutColor : state.groutColor
    set({ groutMm, groutColor })
    persistSession()
  },
  setTilePackages(tilePackages: TilePackage[]) {
    set({ tilePackages, tilePackagesReady: true })
  },
  setTile(tileId: string) {
    const pkg = state.tilePackages.find((tile) => tile.id === tileId) ?? null
    const known = builtinTile(tileId) || state.tileUploads.some((tile) => tile.id === tileId) || pkg != null
    if (!known) return
    const tileHeightMm = pkg && pkg.displacementMm > 0 ? clampNum(pkg.displacementMm, 0, 20, pkg.displacementMm) : state.tileHeightMm
    set({
      tileId,
      tileHeightMm,
      status: pkg ? `Showing ${pkg.name}` : 'Showing tile',
    })
    persistSession()
  },
  addTileFiles(list: File[]) {
    const files = [...list].filter(isTileImage)
    if (!files.length) {
      set({ status: 'Use a PNG, JPEG, or WebP image' })
      return
    }
    const recognized = files.map((file) => classifyTileMap(file.name))
    const packaged = files.length > 1 && recognized.some((kind) => kind != null && kind !== 'map')
    if (!packaged) {
      if (state.tileUploads.length + files.length > 8) {
        set({ status: 'Eight uploaded tiles is the limit for this session' })
        return
      }
      const added = files.map((file) => {
        const kind = classifyTileMap(file.name) ?? 'map'
        return tileFromFiles(file.name.replace(/\.[^.]+$/, ''), [{ file, kind }])
      })
      const tile = added[added.length - 1]!
      set({
        tileUploads: [...state.tileUploads, ...added],
        tileId: tile.id,
        status: files.length === 1 ? `Showing tile “${tile.name}”` : `Added ${files.length} tile photos`,
      })
      return
    }
    if (state.tileUploads.length >= 8) {
      set({ status: 'Eight uploaded tiles is the limit for this session' })
      return
    }
    const tagged = files.flatMap((file) => {
      const kind = classifyTileMap(file.name)
      return kind ? [{ file, kind }] : []
    })
    const color = tagged.find((entry) => entry.kind === 'map')
    const name = (color?.file.name ?? files[0]!.name).replace(/\.[^.]+$/, '')
    const tile = tileFromFiles(name, tagged)
    const skipped = files.length - tagged.length
    const slots = Object.keys(tile.maps).length
    set({
      tileUploads: [...state.tileUploads, tile],
      tileId: tile.id,
      status: skipped
        ? `“${tile.name}” uses ${slots} maps. ${skipped} file${skipped === 1 ? '' : 's'} had no map name.`
        : `“${tile.name}” uses ${slots} maps`,
    })
  },
  assignTileMap(id: string, kind: TileMapKind, file: File) {
    if (!isTileImage(file)) {
      set({ status: 'Use a PNG, JPEG, or WebP image' })
      return
    }
    const tileUploads = state.tileUploads.map((tile) => {
      if (tile.id !== id) return tile
      const previous = tile.maps[kind]
      if (previous) URL.revokeObjectURL(previous.url)
      return {
        ...tile,
        maps: { ...tile.maps, [kind]: { url: URL.createObjectURL(file), name: file.name } },
      }
    })
    set({ tileUploads, tileId: id, status: `Set ${TILE_MAP_LABEL[kind].toLowerCase()}` })
  },
  setTileHeight(tileHeightMm: number) {
    set({ tileHeightMm: clampNum(tileHeightMm, 0, 20, state.tileHeightMm) })
    persistSession()
  },
  removeTileUpload(id: string) {
    const found = state.tileUploads.find((tile) => tile.id === id)
    if (!found) return
    for (const file of Object.values(found.maps)) {
      if (file) URL.revokeObjectURL(file.url)
    }
    const tileUploads = state.tileUploads.filter((tile) => tile.id !== id)
    const tileId = state.tileId === id ? DEFAULT_TILE_ID : state.tileId
    set({ tileUploads, tileId, status: 'Removed tile set' })
    persistSession()
  },
}

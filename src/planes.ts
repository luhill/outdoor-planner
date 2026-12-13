import { INNER_SOFFIT_Y, PERGOLA_DEPTH, PERGOLA_WIDTH, ROOF_PITCH_DEG } from './calib'
import { CABINET_SNAP_M, cabinetFootprint, footprintSpan, snapCenterToGrid } from './furniture/spec'
import type { FurnitureType, SnapPlaneId } from './types'

export type { SnapPlaneId }

/**
 * Distance from the wall (z = 0) to a non-cabinet origin.
 * Cabinets use half their depth instead, so the back face lands on z = 0.
 */
export const WALL_SETBACK: Record<FurnitureType, number> = {
  dining: 0.9,
  lounge: 0.5,
  kitchen: 0.4,
  planter: 0.35,
  firepit: 0.5,
  cabinet: 0.3,
  cabinet60: 0.3,
  cabinet60open: 0.3,
  cabinet80: 0.3,
  cabinet80open: 0.3,
  corner: 0.3,
  wine: 0.3,
  gas: 0.3,
  kamado: 0.3,
  sink: 0.3,
  fan: 0.7,
  light: 0,
  side: 0.4,
  custom: 0.4,
}

/** Metres from the wall plane to the piece origin. A cabinet's back then sits on z = 0. */
export function wallSetback(type: FurnitureType) {
  const footprint = cabinetFootprint(type)
  if (footprint) return footprint.depth / 2
  return WALL_SETBACK[type]
}

export type GroundSettings = {
  width: number
  depth: number
  /** Drainage tilt about the axis along the wall, degrees. Positive drops the yard edge. */
  pitchDeg: number
  /** Drainage tilt about the axis out from the wall, degrees. */
  rollDeg: number
}

export type RoofSettings = {
  /** Ceiling height at the wall, metres. */
  wallHeight: number
  /** Degrees, up and away from the wall (+Z). */
  slopeDeg: number
  /** Ceiling width along the wall, metres. Independent of the new floor. */
  width: number
  /** Ceiling depth out from the wall, metres. Independent of the new floor. */
  depth: number
}

/** New tiled floor, measured from the reference ground. */
export type FloorSettings = {
  /** Metres. Positive grows the floor past the reference on the left. */
  left: number
  /** Metres. Positive grows the floor past the reference on the right. */
  right: number
  /** Metres. Positive grows the floor past the reference toward the yard. */
  front: number
  /** Height of the back edge above the reference plane, metres. */
  height: number
  /** Pitch of the new floor, degrees. Positive drops the front edge. Added on top of the reference tilt. */
  pitchDeg: number
  /** Height of the splat-hiding zone above this floor, metres. */
  clipHeight: number
}

export type PlaneSettings = {
  ground: GroundSettings
  roof: RoofSettings
  floor: FloorSettings
}

export const DEFAULT_GROUND: GroundSettings = {
  width: PERGOLA_WIDTH,
  depth: PERGOLA_DEPTH,
  pitchDeg: 0,
  rollDeg: 0,
}

export const DEFAULT_ROOF: RoofSettings = {
  wallHeight: INNER_SOFFIT_Y,
  slopeDeg: ROOF_PITCH_DEG,
  width: PERGOLA_WIDTH,
  depth: PERGOLA_DEPTH,
}

export const DEFAULT_FLOOR: FloorSettings = {
  left: 0,
  right: 0,
  front: 0,
  height: 0,
  pitchDeg: 0,
  clipHeight: 0.4,
}

const DEG = Math.PI / 180

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

function finite(value: unknown, fallback: number) {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : fallback
}

export function round3(n: number) {
  return Math.round(n * 1000) / 1000
}

function quantize(n: number, step: number) {
  if (step <= 0) return n
  return Math.round(n / step) * step
}

export function sanitizeGround(input: Partial<GroundSettings> | null | undefined): GroundSettings {
  return {
    width: clamp(finite(input?.width, DEFAULT_GROUND.width), 2, 40),
    depth: clamp(finite(input?.depth, DEFAULT_GROUND.depth), 1, 30),
    pitchDeg: clamp(finite(input?.pitchDeg, 0), -12, 12),
    rollDeg: clamp(finite(input?.rollDeg, 0), -12, 12),
  }
}

export function sanitizeRoof(input: Partial<RoofSettings> | null | undefined): RoofSettings {
  return {
    wallHeight: clamp(finite(input?.wallHeight, DEFAULT_ROOF.wallHeight), 1.5, 8),
    slopeDeg: clamp(finite(input?.slopeDeg, DEFAULT_ROOF.slopeDeg), -10, 30),
    width: round3(clamp(finite(input?.width, DEFAULT_ROOF.width), 1, 40)),
    depth: round3(clamp(finite(input?.depth, DEFAULT_ROOF.depth), 1, 30)),
  }
}

export function sanitizeFloor(input: Partial<FloorSettings> | null | undefined, ground: GroundSettings = DEFAULT_GROUND): FloorSettings {
  let left = clamp(finite(input?.left, 0), -30, 30)
  let right = clamp(finite(input?.right, 0), -30, 30)
  let front = clamp(finite(input?.front, 0), -30, 30)
  const minSpan = 0.6
  const width = ground.width + left + right
  if (width < minSpan) {
    const share = (minSpan - width) / 2
    left += share
    right += share
  }
  if (ground.depth + front < minSpan) front = minSpan - ground.depth
  return {
    left: round3(left),
    right: round3(right),
    front: round3(front),
    height: round3(clamp(finite(input?.height, 0), -1.5, 1.5)),
    pitchDeg: round3(clamp(finite(input?.pitchDeg, 0), -12, 12)),
    clipHeight: round3(clamp(finite(input?.clipHeight, DEFAULT_FLOOR.clipHeight), 0, 3)),
  }
}

/** Rectangle of the new floor in reference patio metres. x = 0 is the reference left edge, z = 0 is the wall. */
export function floorSize(ground: GroundSettings, floor: FloorSettings) {
  return {
    x0: -floor.left,
    z0: 0,
    width: ground.width + floor.left + floor.right,
    depth: ground.depth + floor.front,
  }
}

type Vec3 = [number, number, number]

function rotX(v: Vec3, a: number): Vec3 {
  const c = Math.cos(a)
  const s = Math.sin(a)
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]
}

function rotZ(v: Vec3, a: number): Vec3 {
  const c = Math.cos(a)
  const s = Math.sin(a)
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]
}

/**
 * Patio point (x along the wall, z out from the wall) on the tilted slab.
 * Matches a three.js group at (width/2, 0, 0) with Euler XYZ (pitch, 0, roll):
 * roll about Z first, then pitch about X. The wall-edge centre stays on y = 0.
 * Positive pitch lowers the yard edge.
 */
export function flatToWorld(x: number, z: number, ground: GroundSettings): Vec3 {
  const pitch = ground.pitchDeg * DEG
  const roll = ground.rollDeg * DEG
  let v: Vec3 = [x - ground.width / 2, 0, z]
  v = rotZ(v, roll)
  v = rotX(v, pitch)
  return [v[0] + ground.width / 2, v[1], v[2]]
}

/** Inverse of flatToWorld. Local Y is the height above the slab and is dropped by the caller. */
export function worldToFlat(position: Vec3, ground: GroundSettings): { x: number; z: number } {
  const pitch = ground.pitchDeg * DEG
  const roll = ground.rollDeg * DEG
  let v: Vec3 = [position[0] - ground.width / 2, position[1], position[2]]
  v = rotX(v, -pitch)
  v = rotZ(v, -roll)
  return { x: v[0] + ground.width / 2, z: v[2] }
}

/**
 * Patio point on the new floor.
 * Reference tilt is applied outside; the new floor's own pitch rotates about the back edge, then height lifts that edge.
 */
export function floorToWorld(x: number, z: number, ground: GroundSettings, floor: FloorSettings): Vec3 {
  const pitch = ground.pitchDeg * DEG
  const roll = ground.rollDeg * DEG
  const floorPitch = floor.pitchDeg * DEG
  let v: Vec3 = [x - ground.width / 2, 0, z]
  v = rotX(v, floorPitch)
  v = [v[0], v[1] + floor.height, v[2]]
  v = rotZ(v, roll)
  v = rotX(v, pitch)
  return [v[0] + ground.width / 2, v[1], v[2]]
}

/**
 * Highest vertical point of the floor under a level footprint.
 * Y is up. The cabinet sits on this height so the uphill edge touches and the top stays level.
 */
function footprintCornerYs(
  x: number,
  z: number,
  yaw: number,
  footprint: { width: number; depth: number },
  ground: GroundSettings,
  floor: FloorSettings,
) {
  const hw = footprint.width / 2
  const hd = footprint.depth / 2
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  const ys: number[] = []
  for (const lx of [-hw, hw]) {
    for (const lz of [-hd, hd]) {
      const px = x + lx * c + lz * s
      const pz = z - lx * s + lz * c
      ys.push(floorToWorld(px, pz, ground, floor)[1])
    }
  }
  return ys
}

export function highestFloorY(
  x: number,
  z: number,
  yaw: number,
  footprint: { width: number; depth: number },
  ground: GroundSettings,
  floor: FloorSettings,
) {
  return Math.max(...footprintCornerYs(x, z, yaw, footprint, ground, floor))
}

/** Lowest vertical point of the floor under a level footprint. A model seated here stays flat and cuts the uphill floor. */
export function lowestFloorY(
  x: number,
  z: number,
  yaw: number,
  footprint: { width: number; depth: number },
  ground: GroundSettings,
  floor: FloorSettings,
) {
  return Math.min(...footprintCornerYs(x, z, yaw, footprint, ground, floor))
}

type RunItem = {
  plane: SnapPlaneId
  type: FurnitureType
  position: Vec3
  rotationY: number
}

/**
 * One height for every cabinet on the floor.
 * Each footprint contributes its highest floor point, and the run uses the max,
 * so the tops stay level with each other instead of stepping down the slope.
 */
export function cabinetRunHeight(items: RunItem[], ground: GroundSettings, floor: FloorSettings) {
  let maxY = -Infinity
  for (const item of items) {
    if (item.plane !== 'ground') continue
    const footprint = cabinetFootprint(item.type)
    if (!footprint) continue
    const y = highestFloorY(item.position[0], item.position[2], item.rotationY, footprint, ground, floor)
    if (y > maxY) maxY = y
  }
  return maxY === -Infinity ? null : maxY
}

/** Inverse of floorToWorld. Drops height above the new floor. */
export function worldToFloor(position: Vec3, ground: GroundSettings, floor: FloorSettings): { x: number; z: number } {
  const pitch = ground.pitchDeg * DEG
  const roll = ground.rollDeg * DEG
  const floorPitch = floor.pitchDeg * DEG
  let v: Vec3 = [position[0] - ground.width / 2, position[1], position[2]]
  v = rotX(v, -pitch)
  v = rotZ(v, -roll)
  v = [v[0], v[1] - floor.height, v[2]]
  v = rotX(v, -floorPitch)
  return { x: v[0] + ground.width / 2, z: v[2] }
}

export function roofHeight(z: number, roof: RoofSettings = DEFAULT_ROOF) {
  return roof.wallHeight + z * Math.tan(roof.slopeDeg * DEG)
}

/** Horizontal Z for a soffit height. Null when the roof is flat. */
export function zOnRoof(y: number, roof: RoofSettings = DEFAULT_ROOF): number | null {
  const t = Math.tan(roof.slopeDeg * DEG)
  if (Math.abs(t) < 1e-4) return null
  return (y - roof.wallHeight) / t
}

export function sheetLength(depth: number, roof: RoofSettings) {
  const c = Math.cos(roof.slopeDeg * DEG)
  return depth / Math.max(0.2, Math.abs(c))
}

export function planeForNewPiece(type: FurnitureType, active: SnapPlaneId): SnapPlaneId {
  if (type === 'fan' || type === 'light') return active === 'wall' ? 'wall' : 'roof'
  return active === 'roof' ? 'ground' : active
}

function xLimits(width: number): [number, number] {
  return [-4, Math.max(22, width + 4)]
}

function zLimits(depth: number, far: number): [number, number] {
  return [-1, Math.max(far, depth + 4)]
}

/**
 * Stick a piece to the active plane.
 * Ground stores metres along the wall and out from it (y is 0); the mesh is lifted onto the new floor when drawn.
 * Wall locks Z to the wall. Roof stores horizontal Z and sets Y from the ceiling.
 * `space: 'world'` means `position` is a world-space point (a drag hit). Otherwise X/Z are patio coordinates.
 * `prefer: 'y'` on the roof turns a height drag into movement along the slope.
 */
export function projectToPlane(
  plane: SnapPlaneId,
  type: FurnitureType,
  position: Vec3,
  options?: { snap?: boolean; snapSize?: number; prefer?: 'y' | 'z'; space?: 'world' | 'patio'; settings?: PlaneSettings; yaw?: number },
): Vec3 {
  const settings = options?.settings ?? { ground: DEFAULT_GROUND, roof: DEFAULT_ROOF, floor: DEFAULT_FLOOR }
  const step = options?.snap ? options.snapSize ?? 0 : 0
  const ground = settings.ground
  const roof = settings.roof
  const floor = settings.floor

  const yaw = options?.yaw ?? 0
  if (plane === 'ground') {
    let x = position[0]
    let z = position[2]
    if (options?.space === 'world') {
      const flat = worldToFloor(position, ground, floor)
      x = flat.x
      z = flat.z
    }
    const [xMin, xMax] = xLimits(ground.width)
    const [zMin, zMax] = zLimits(ground.depth, 16)
    const footprint = cabinetFootprint(type)
    if (footprint) {
      x = snapCenterToGrid(x, footprintSpan(footprint.width, footprint.depth, yaw, 'x'), CABINET_SNAP_M)
      z = snapCenterToGrid(z, footprintSpan(footprint.width, footprint.depth, yaw, 'z'), CABINET_SNAP_M)
    } else {
      x = quantize(x, step)
      z = quantize(z, step)
    }
    return [round3(clamp(x, xMin, xMax)), 0, round3(clamp(z, zMin, zMax))]
  }

  let x = position[0]
  let y = position[1]
  let z = position[2]
  const [xMin, xMax] = xLimits(ground.width)

  if (plane === 'wall') {
    const footprint = cabinetFootprint(type)
    if (footprint) {
      x = snapCenterToGrid(x, footprintSpan(footprint.width, footprint.depth, yaw, 'x'), CABINET_SNAP_M)
      y = quantize(y, CABINET_SNAP_M)
    } else {
      x = quantize(x, step)
      y = quantize(y, step)
    }
    x = clamp(x, xMin, xMax)
    y = clamp(y, 0, roof.wallHeight + 0.3)
    return [round3(x), round3(y), round3(wallSetback(type))]
  }

  if (options?.prefer === 'y') {
    const along = zOnRoof(y, roof)
    if (along != null) z = along
  }
  const [zMin, zMax] = zLimits(ground.depth, 14)
  x = clamp(quantize(x, step), xMin, xMax)
  z = clamp(quantize(z, step), zMin, zMax)
  return [round3(x), round3(roofHeight(z, roof)), round3(z)]
}

type Seat = {
  type: FurnitureType
  rotationY: number
  /** Floor GLB marked to stay upright on the low side of the slope. */
  stayLevel?: boolean
  /** Unscaled horizontal size of a floor GLB, in metres. Model scale is applied separately. */
  footprint?: { width: number; depth: number }
  modelScale?: number
}

/** World position used to draw a piece. Ground coordinates are patio metres; this lifts them onto the new floor. */
export function worldPosition(
  plane: SnapPlaneId,
  stored: Vec3,
  settings: PlaneSettings,
  seat?: Seat,
  runHeight?: number | null,
): Vec3 {
  if (plane === 'ground') {
    const onFloor = floorToWorld(stored[0], stored[2], settings.ground, settings.floor)
    if (seat?.stayLevel && seat.type === 'custom') {
      const scale = seat.modelScale ?? 1
      const footprint = seat.footprint
        ? { width: Math.max(0.05, seat.footprint.width * scale), depth: Math.max(0.05, seat.footprint.depth * scale) }
        : { width: 0.2, depth: 0.2 }
      const y = lowestFloorY(stored[0], stored[2], seat.rotationY, footprint, settings.ground, settings.floor)
      return [round3(onFloor[0]), round3(y), round3(onFloor[2])]
    }
    const footprint = seat ? cabinetFootprint(seat.type) : null
    const y =
      seat && footprint
        ? runHeight != null
          ? runHeight
          : highestFloorY(stored[0], stored[2], seat.rotationY, footprint, settings.ground, settings.floor)
        : onFloor[1]
    return [round3(onFloor[0]), round3(y), round3(onFloor[2])]
  }
  // Fans and lights stay on the current soffit. Ceiling width and depth do not enter that height.
  // Anything else left on the roof keeps the height it was given.
  if (plane === 'roof') {
    const followsCeiling = seat?.type === 'fan' || seat?.type === 'light'
    const y = followsCeiling ? roofHeight(stored[2], settings.roof) : stored[1]
    return [round3(stored[0]), round3(y), round3(stored[2])]
  }
  return [round3(stored[0]), round3(stored[1]), round3(stored[2])]
}

type WorldItem = {
  plane: SnapPlaneId
  position: Vec3
  pinned?: Vec3
  type: FurnitureType
  rotationY: number
  stayLevel?: boolean
  footprint?: { width: number; depth: number }
  modelScale?: number
}

/**
 * Drawn position.
 * Ground pieces ride the new floor's height and pitch. Cabinets share one run height.
 * Fans and lights ride the ceiling height and slope. A stored pin is ignored so a later
 * height or pitch change can carry the piece.
 */
export function itemWorld(item: WorldItem, settings: PlaneSettings, runHeight?: number | null): Vec3 {
  return worldPosition(item.plane, item.position, settings, item, runHeight)
}

export function pieceWorld(item: WorldItem, items: WorldItem[], settings: PlaneSettings): Vec3 {
  return itemWorld(item, settings, cabinetRunHeight(items, settings.ground, settings.floor))
}

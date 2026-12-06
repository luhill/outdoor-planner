import { INNER_SOFFIT_Y, PERGOLA_DEPTH, PERGOLA_WIDTH, ROOF_PITCH_DEG } from './calib'
import type { FurnitureType, SnapPlaneId } from './types'

export type { SnapPlaneId }

/** Distance from the wall (z = 0) to the piece origin so the back face sits on the wall. */
export const WALL_SETBACK: Record<FurnitureType, number> = {
  dining: 0.9,
  lounge: 0.5,
  kitchen: 0.4,
  planter: 0.35,
  firepit: 0.5,
  cabinet: 0.3,
  cabinet60: 0.3,
  cabinet80: 0.3,
  wine: 0.3,
  gas: 0.3,
  kamado: 0.3,
  sink: 0.3,
  fan: 0.7,
  light: 0,
  custom: 0.4,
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
}

/** New tiled floor, measured from the reference ground. */
export type FloorSettings = {
  /** Metres. Positive moves the left edge right (inset). Negative extends past the reference. */
  left: number
  /** Metres. Positive moves the right edge left (inset). Negative extends past the reference. */
  right: number
  /** Metres. Positive pulls the front (yard) edge back toward the wall. */
  front: number
  /** Height of the back edge above the reference plane, metres. */
  height: number
  /** Pitch of the new floor, degrees. Positive drops the front edge. Added on top of the reference tilt. */
  pitchDeg: number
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
}

export const DEFAULT_FLOOR: FloorSettings = {
  left: 0,
  right: 0,
  front: 0,
  height: 0,
  pitchDeg: 0,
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
  }
}

export function sanitizeFloor(input: Partial<FloorSettings> | null | undefined, ground: GroundSettings = DEFAULT_GROUND): FloorSettings {
  const left = clamp(finite(input?.left, 0), -8, ground.width - 0.6)
  const right = clamp(finite(input?.right, 0), -8, Math.max(-8, ground.width - left - 0.6))
  const front = clamp(finite(input?.front, 0), -8, ground.depth - 0.6)
  return {
    left: round3(left),
    right: round3(right),
    front: round3(front),
    height: round3(clamp(finite(input?.height, 0), -1.5, 1.5)),
    pitchDeg: round3(clamp(finite(input?.pitchDeg, 0), -12, 12)),
  }
}

/** Rectangle of the new floor in reference patio metres. x = 0 is the reference left edge, z = 0 is the wall. */
export function floorSize(ground: GroundSettings, floor: FloorSettings) {
  return {
    x0: floor.left,
    z0: 0,
    width: ground.width - floor.left - floor.right,
    depth: ground.depth - floor.front,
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
  options?: { snap?: boolean; snapSize?: number; prefer?: 'y' | 'z'; space?: 'world' | 'patio'; settings?: PlaneSettings },
): Vec3 {
  const settings = options?.settings ?? { ground: DEFAULT_GROUND, roof: DEFAULT_ROOF, floor: DEFAULT_FLOOR }
  const step = options?.snap ? options.snapSize ?? 0 : 0
  const ground = settings.ground
  const roof = settings.roof
  const floor = settings.floor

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
    return [round3(clamp(quantize(x, step), xMin, xMax)), 0, round3(clamp(quantize(z, step), zMin, zMax))]
  }

  let x = position[0]
  let y = position[1]
  let z = position[2]
  const [xMin, xMax] = xLimits(ground.width)

  if (plane === 'wall') {
    x = clamp(quantize(x, step), xMin, xMax)
    y = clamp(quantize(y, step), 0, roof.wallHeight + 0.3)
    return [round3(x), round3(y), WALL_SETBACK[type]]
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

/** World position used to draw a piece. Ground coordinates are patio metres; this lifts them onto the new floor. */
export function worldPosition(plane: SnapPlaneId, stored: Vec3, settings: PlaneSettings): Vec3 {
  if (plane === 'ground') {
    const [x, y, z] = floorToWorld(stored[0], stored[2], settings.ground, settings.floor)
    return [round3(x), round3(y), round3(z)]
  }
  if (plane === 'roof') return [round3(stored[0]), round3(roofHeight(stored[2], settings.roof)), round3(stored[2])]
  return [round3(stored[0]), round3(stored[1]), round3(stored[2])]
}

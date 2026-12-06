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
  cabinet: 0.25,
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
  /** Inner soffit height at the wall, metres. */
  wallHeight: number
  /** Degrees, up and away from the wall (+Z). */
  slopeDeg: number
}

export type PlaneSettings = {
  ground: GroundSettings
  roof: RoofSettings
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
 * Ground stores metres along the wall and out from it (y is 0); the mesh is lifted onto the slab when drawn.
 * Wall locks Z to the wall. Roof stores horizontal Z and sets Y from the soffit.
 * `space: 'world'` means `position` is a world-space point (a drag hit). Otherwise X/Z are patio coordinates.
 * `prefer: 'y'` on the roof turns a height drag into movement along the slope.
 */
export function projectToPlane(
  plane: SnapPlaneId,
  type: FurnitureType,
  position: Vec3,
  options?: { snap?: boolean; snapSize?: number; prefer?: 'y' | 'z'; space?: 'world' | 'patio'; settings?: PlaneSettings },
): Vec3 {
  const settings = options?.settings ?? { ground: DEFAULT_GROUND, roof: DEFAULT_ROOF }
  const step = options?.snap ? options.snapSize ?? 0 : 0
  const ground = settings.ground
  const roof = settings.roof

  if (plane === 'ground') {
    let x = position[0]
    let z = position[2]
    if (options?.space === 'world') {
      const flat = worldToFlat(position, ground)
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

/** World position used to draw a piece. Ground coordinates are patio metres; this lifts them onto the slab. */
export function worldPosition(plane: SnapPlaneId, stored: Vec3, settings: PlaneSettings): Vec3 {
  if (plane === 'ground') {
    const [x, y, z] = flatToWorld(stored[0], stored[2], settings.ground)
    return [round3(x), round3(y), round3(z)]
  }
  if (plane === 'roof') return [round3(stored[0]), round3(roofHeight(stored[2], settings.roof)), round3(stored[2])]
  return [round3(stored[0]), round3(stored[1]), round3(stored[2])]
}

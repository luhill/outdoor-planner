import { INNER_SOFFIT_Y, ROOF_PITCH } from './calib'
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

const TAN_PITCH = Math.tan(ROOF_PITCH)

/** Soffit height of the 5° flyover. 3.12 m at the wall, about 3.56 m at z = 5. */
export function roofHeight(z: number) {
  return INNER_SOFFIT_Y + z * TAN_PITCH
}

export function zOnRoof(y: number) {
  return (y - INNER_SOFFIT_Y) / TAN_PITCH
}

export function planeForNewPiece(type: FurnitureType, active: SnapPlaneId): SnapPlaneId {
  if (type === 'fan' || type === 'light') return active === 'wall' ? 'wall' : 'roof'
  return active === 'roof' ? 'ground' : active
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

function round3(n: number) {
  return Math.round(n * 1000) / 1000
}

function quantize(n: number, step: number) {
  if (step <= 0) return n
  return Math.round(n / step) * step
}

/**
 * Stick a piece to the active plane.
 * Ground locks Y to the patio. Wall locks Z to the wall. Roof sets Y from Z along the 5° soffit.
 * `prefer: 'y'` on the roof turns a height drag into movement along the slope.
 */
export function projectToPlane(
  plane: SnapPlaneId,
  type: FurnitureType,
  position: [number, number, number],
  options?: { snap?: boolean; snapSize?: number; prefer?: 'y' | 'z' },
): [number, number, number] {
  const step = options?.snap ? options.snapSize ?? 0 : 0
  let x = clamp(quantize(position[0], step), -4, 22)
  let y = position[1]
  let z = position[2]

  if (plane === 'ground') {
    z = clamp(quantize(z, step), -1, 16)
    return [round3(x), 0, round3(z)]
  }

  if (plane === 'wall') {
    y = clamp(quantize(y, step), 0, INNER_SOFFIT_Y + 0.3)
    return [round3(x), round3(y), WALL_SETBACK[type]]
  }

  if (options?.prefer === 'y') z = zOnRoof(y)
  z = clamp(quantize(z, step), -1, 14)
  return [round3(x), round3(roofHeight(z)), round3(z)]
}

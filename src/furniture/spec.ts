import type { FurnitureType } from '../types'

/** 1 unit = 1 metre. */
export const DINING = { width: 1.5, depth: 0.96 }
export const LOUNGE = { width: 2.17, depth: 1.45, seat: 0.71 }
export const SIDE = { width: 0.71, depth: 0.71, height: 0.315 }
export const CORNER_M = 0.6
export const CABINET_DEPTH = 0.6
export const CABINET_SNAP_M = 0.2

export function isCabinet(type: FurnitureType | string | undefined): boolean {
  return (
    type === 'cabinet' ||
    type === 'cabinet60' ||
    type === 'cabinet60open' ||
    type === 'cabinet80' ||
    type === 'cabinet80open' ||
    type === 'corner' ||
    type === 'wine' ||
    type === 'gas' ||
    type === 'kamado' ||
    type === 'sink'
  )
}

/** Carcass footprint. Corner units are square so an L of 60 cm runs meets cleanly. */
export function cabinetFootprint(type: FurnitureType | string): { width: number; depth: number } | null {
  if (!isCabinet(type)) return null
  if (type === 'cabinet80' || type === 'cabinet80open' || type === 'gas' || type === 'kamado' || type === 'sink') {
    return { width: 0.8, depth: CABINET_DEPTH }
  }
  return { width: CORNER_M, depth: CORNER_M }
}

/** Axis-aligned size of a rectangle rotated about Y. */
export function footprintSpan(width: number, depth: number, yaw: number, axis: 'x' | 'z') {
  const c = Math.abs(Math.cos(yaw))
  const s = Math.abs(Math.sin(yaw))
  return axis === 'x' ? width * c + depth * s : width * s + depth * c
}

/**
 * Snap a center coordinate so both edges land on `step`.
 * A 60 cm unit and an 80 cm unit then share an edge on the same 20 cm grid.
 */
export function snapCenterToGrid(center: number, span: number, step: number) {
  if (step <= 0) return center
  const edge = center - span / 2
  return Math.round(edge / step) * step + span / 2
}

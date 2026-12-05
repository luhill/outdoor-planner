/** Site calibration. 1 unit = 1 metre. See docs/pergola-reference.md. */

export const PERGOLA_WIDTH = 16.7
export const PERGOLA_DEPTH = 5
export const ROOF_PITCH_DEG = 5
export const ROOF_PITCH = (ROOF_PITCH_DEG * Math.PI) / 180

/** Estimated clearance above the house fascia. Not measured from the photos. */
export const INNER_SOFFIT_Y = 3.12
export const ROOF_RISE = Math.tan(ROOF_PITCH) * PERGOLA_DEPTH
export const OUTER_SOFFIT_Y = INNER_SOFFIT_Y + ROOF_RISE

/**
 * Posts seen in the pool-side photo, mapped with an uncorrected pixel scale.
 * Estimated. x = 0 is the timber-arbour end, x = 16.7 is the brick/pool end.
 */
export const POST_X = [1.5, 4.5, 13.2]

export const WALL_TOP_Y = 2.4
export const FASCIA_TOP_Y = 2.68
export const GUTTER_Y = 2.5

/** arielview.png. Rear wall / top of the demolished cover. */
export const AERIAL_W = 866
export const AERIAL_H = 765
export const WALL_PX0 = 176
export const WALL_PX1 = 722
export const WALL_PY = 195
export const METERS_PER_PIXEL = PERGOLA_WIDTH / (WALL_PX1 - WALL_PX0)

export function aerialPlacement() {
  const mpp = METERS_PER_PIXEL
  return {
    mpp,
    planeW: AERIAL_W * mpp,
    planeD: AERIAL_H * mpp,
    cx: (AERIAL_W / 2 - WALL_PX0) * mpp,
    cz: (AERIAL_H / 2 - WALL_PY) * mpp,
  }
}

/** Sun arc for the daylight slider. Azimuth 0 looks from the yard (+Z) at noon. */
export function sunAngles(hour: number) {
  const t = (hour - 6) / 12
  const elevDeg = Math.sin(Math.PI * t) * 68
  const azDeg = -90 + t * 180
  return { elevDeg, azDeg, t }
}

export function sunVector(hour: number): [number, number, number] {
  const { elevDeg, azDeg } = sunAngles(hour)
  const elev = (elevDeg * Math.PI) / 180
  const az = (azDeg * Math.PI) / 180
  const r = 42
  const y = Math.sin(elev) * r
  const h = Math.cos(elev) * r
  const x = Math.sin(az) * h
  const z = Math.cos(az) * h
  return [8.35 + x, Math.max(1.2, y), 2.5 + z]
}

export function formatHour(hour: number) {
  const hh = Math.floor(hour)
  const mm = Math.round((hour - hh) * 60) % 60
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
}

import * as THREE from 'three'
import { PERGOLA_DEPTH, PERGOLA_WIDTH } from './calib'
import { floorSize, type FloorSettings, type GroundSettings } from './planes'

export type FloorNode = { id: string; x: number; z: number }

export type FrontTexture = 'grass' | 'turf' | 'cobble' | 'granite' | 'upload'

export type FrontZone = {
  /** False uses a strip derived from the current floor. Moving or resizing locks it. */
  edited: boolean
  /** Far right corner, along the wall. Width extends to the left from here. */
  x: number
  /** That same corner's distance from the wall. Depth extends toward the wall from here. */
  z: number
  width: number
  depth: number
  texture: FrontTexture
  uploadUrl: string | null
}

export const DEFAULT_FRONT_ZONE: FrontZone = {
  edited: false,
  x: 0,
  z: 0,
  width: 0,
  depth: 0.3,
  texture: 'grass',
  uploadUrl: null,
}

export type SideZone = {
  /** Center along the wall, in patio metres. Not derived from the tile outline. */
  x: number
  /** Center out from the wall. */
  z: number
  width: number
  depth: number
  /** True once a handle has been dragged. The outline is then this zone's nodes, not the tile polygon. */
  edited: boolean
  handles: boolean
  nodes: FloorNode[]
  texture: FrontTexture
  uploadUrl: string | null
}

/** How far the starting rectangle sits beside the default patio, and how far it runs past that patio's front. */
const SIDE_BAND_M = 2
const SIDE_FORWARD_M = 1.2
const DEFAULT_SIDE_DEPTH = PERGOLA_DEPTH + SIDE_FORWARD_M

/**
 * A fixed starting rectangle: 2 m left of the default patio, across its left half,
 * from the wall to 1.2 m past the default front. Later tile moves do not recompute it.
 */
export const DEFAULT_SIDE_ZONE: SideZone = {
  x: (-SIDE_BAND_M + PERGOLA_WIDTH / 2) / 2,
  z: DEFAULT_SIDE_DEPTH / 2,
  width: SIDE_BAND_M + PERGOLA_WIDTH / 2,
  depth: DEFAULT_SIDE_DEPTH,
  edited: false,
  handles: false,
  nodes: [],
  texture: 'grass',
  uploadUrl: null,
}

/** The grassy zone's rectangle. The tile polygon is not an input. */
export function sideZoneBox(zone: SideZone) {
  return {
    x: zone.x,
    z: zone.z,
    width: zone.width,
    depth: zone.depth,
    minX: zone.x - zone.width / 2,
    maxX: zone.x + zone.width / 2,
    minZ: zone.z - zone.depth / 2,
    maxZ: zone.z + zone.depth / 2,
    texture: zone.texture,
    uploadUrl: zone.uploadUrl,
  }
}

/** Four corners of the zone rectangle. Existing ids are kept. Not the tile corners. */
export function sideZoneCorners(zone: SideZone, existing: { id: string }[] = []): FloorNode[] {
  const box = sideZoneBox(zone)
  const spots = [
    { x: box.minX, z: box.minZ },
    { x: box.maxX, z: box.minZ },
    { x: box.maxX, z: box.maxZ },
    { x: box.minX, z: box.maxZ },
  ]
  return spots.map((spot, index) => ({ id: existing[index]?.id ?? '', x: spot.x, z: spot.z }))
}

/** Drawn outline: the dragged nodes, or the rectangle when those nodes have not been edited. */
export function sideZonePoints(zone: SideZone): { x: number; z: number }[] {
  if (zone.edited && zone.nodes.length >= 3) return zone.nodes
  return sideZoneCorners(zone)
}

export function sideCoverBoxes(zone: SideZone): CoverBox[] {
  if (zone.edited && zone.nodes.length >= 3) return polygonCoverBoxes(zone.nodes)
  const box = sideZoneBox(zone)
  return [{ x: box.x, z: box.z, hx: box.width / 2, hz: box.depth / 2 }]
}

/** Corners of the rectangular floor, wall edge first, then the yard edge. Existing ids are kept. */
export function rectangleNodes(ground: GroundSettings, floor: FloorSettings, existing: { id: string }[] = []): FloorNode[] {
  const size = floorSize(ground, floor)
  const x0 = size.x0
  const x1 = size.x0 + size.width
  const spots = [
    { x: x0, z: 0 },
    { x: x1, z: 0 },
    { x: x1, z: size.depth },
    { x: x0, z: size.depth },
  ]
  return spots.map((spot, i) => ({ id: existing[i]?.id ?? '', x: spot.x, z: spot.z }))
}

export type CoverBox = { x: number; z: number; hx: number; hz: number }

/** The yard edge of the tiles. An edited outline uses its furthest node. */
export function tileFrontZ(ground: GroundSettings, floor: FloorSettings, nodes: FloorNode[], edited: boolean) {
  const size = floorSize(ground, floor)
  if (edited && nodes.length >= 3) return Math.max(...nodes.map((node) => node.z))
  return size.depth
}

/**
 * The strip along the yard edge, opposite the wall. Until it is edited it is
 * half the floor width and 30 cm past the tiles, centered on the floor.
 * After that, x and z are the far right corner (furthest from the wall).
 * Width grows to the left. Depth grows toward the wall. x/z in the result
 * are the mesh center.
 */
export function frontZonePlacement(
  ground: GroundSettings,
  floor: FloorSettings,
  zone: FrontZone,
  nodes: FloorNode[] = [],
  outlineEdited = false,
) {
  const size = floorSize(ground, floor)
  const limitZ = tileFrontZ(ground, floor, nodes, outlineEdited)
  const texture = zone.texture
  const uploadUrl = zone.uploadUrl
  const width = zone.edited ? zone.width : size.width / 2
  const depth = zone.edited ? zone.depth : 0.3
  const rightX = zone.edited ? zone.x : size.x0 + size.width / 2 + width / 2
  const outerZ = zone.edited ? zone.z : limitZ + depth
  const leftX = rightX - width
  const innerZ = outerZ - depth
  return {
    x: leftX + width / 2,
    z: innerZ + depth / 2,
    width,
    depth,
    leftX,
    rightX,
    innerZ,
    outerZ,
    texture,
    uploadUrl,
  }
}

export function pointInPolygon(x: number, z: number, poly: { x: number; z: number }[]) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (!a || !b) continue
    const crosses = a.z > z !== b.z > z
    if (crosses && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z || 1e-9) + a.x) inside = !inside
  }
  return inside
}

/** Boxes whose union covers the polygon. Used for the invisible splat mask. */
export function polygonCoverBoxes(poly: { x: number; z: number }[], cell = 0.6): CoverBox[] {
  if (poly.length < 3) return []
  let minX = Infinity
  let maxX = -Infinity
  let minZ = Infinity
  let maxZ = -Infinity
  for (const point of poly) {
    minX = Math.min(minX, point.x)
    maxX = Math.max(maxX, point.x)
    minZ = Math.min(minZ, point.z)
    maxZ = Math.max(maxZ, point.z)
  }
  let step = cell
  const spanX = Math.max(maxX - minX, step)
  const spanZ = Math.max(maxZ - minZ, step)
  while (Math.ceil(spanX / step) * Math.ceil(spanZ / step) > 480) step *= 1.4
  const boxes: CoverBox[] = []
  for (let x = minX + step / 2; x <= maxX; x += step) {
    for (let z = minZ + step / 2; z <= maxZ; z += step) {
      const h = step * 0.45
      const hit =
        pointInPolygon(x, z, poly) ||
        pointInPolygon(x - h, z - h, poly) ||
        pointInPolygon(x + h, z - h, poly) ||
        pointInPolygon(x - h, z + h, poly) ||
        pointInPolygon(x + h, z + h, poly)
      if (hit) boxes.push({ x, z, hx: step / 2, hz: step / 2 })
    }
  }
  return boxes
}

export function tileCoverBoxes(ground: GroundSettings, floor: FloorSettings, nodes: FloorNode[], edited: boolean): CoverBox[] {
  if (edited && nodes.length >= 3) return polygonCoverBoxes(nodes)
  const size = floorSize(ground, floor)
  return [{ x: size.x0 + size.width / 2, z: size.depth / 2, hx: size.width / 2, hz: size.depth / 2 }]
}

/** Floor-local mesh. X is along the wall, Z is out from it, Y is up. */
export function polygonGeometry(local: { x: number; z: number }[], y = 0.012) {
  const shape = new THREE.Shape(local.map((point) => new THREE.Vector2(point.x, point.z)))
  const geo = new THREE.ShapeGeometry(shape)
  const pos = geo.attributes.position
  if (!pos) return geo
  for (let i = 0; i < pos.count; i++) {
    const along = pos.getY(i)
    pos.setXYZ(i, pos.getX(i), y, along)
  }
  pos.needsUpdate = true
  geo.computeVertexNormals()
  const normal = geo.attributes.normal
  if (normal && normal.getY(0) < 0) {
    const index = geo.index
    if (index) {
      for (let i = 0; i < index.count; i += 3) {
        const a = index.getX(i)
        index.setX(i, index.getX(i + 2))
        index.setX(i + 2, a)
      }
      index.needsUpdate = true
      geo.computeVertexNormals()
    }
  }
  const uv = new Float32Array(pos.count * 2)
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i)
    uv[i * 2 + 1] = pos.getZ(i)
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geo.setAttribute('uv2', new THREE.BufferAttribute(uv.slice(), 2))
  geo.computeBoundingBox()
  geo.computeTangents()
  return geo
}

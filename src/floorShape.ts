import * as THREE from 'three'
import { floorSize, type FloorSettings, type GroundSettings } from './planes'

export type FloorNode = { id: string; x: number; z: number }

export type FrontTexture = 'grass' | 'pebbles' | 'upload'

export type FrontZone = {
  /** False uses a strip derived from the current floor. Moving or resizing locks it. */
  edited: boolean
  x: number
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
  edited: boolean
  handles: boolean
  nodes: FloorNode[]
  texture: FrontTexture
  uploadUrl: string | null
}

export const DEFAULT_SIDE_ZONE: SideZone = {
  edited: false,
  handles: false,
  nodes: [],
  texture: 'grass',
  uploadUrl: null,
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

/** How far the left zone sits beside the tiles, and how far it runs past their front edge. */
export const SIDE_BAND_M = 2
export const SIDE_FORWARD_M = 1.2

export type CoverBox = { x: number; z: number; hx: number; hz: number }

/** The yard edge of the tiles. An edited outline uses its furthest node. */
export function tileFrontZ(ground: GroundSettings, floor: FloorSettings, nodes: FloorNode[], edited: boolean) {
  const size = floorSize(ground, floor)
  if (edited && nodes.length >= 3) return Math.max(...nodes.map((node) => node.z))
  return size.depth
}

/**
 * The strip along the yard edge, opposite the wall. Half the floor width,
 * and 30 cm past the tile edge, until the user moves or resizes it.
 * Depth grows away from the wall: the edge against the tiles stays put.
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
  if (!zone.edited) {
    const depth = 0.3
    return {
      x: size.x0 + size.width / 2,
      z: limitZ + depth / 2,
      width: size.width / 2,
      depth,
      innerZ: limitZ,
      outerZ: limitZ + depth,
      texture,
      uploadUrl,
    }
  }
  const depth = zone.depth
  const innerZ = Math.max(zone.z - depth / 2, limitZ)
  return {
    x: zone.x,
    z: innerZ + depth / 2,
    width: zone.width,
    depth,
    innerZ,
    outerZ: innerZ + depth,
    texture,
    uploadUrl,
  }
}

/** Left zone: beside the tiles, then forward of their left half. */
export function sideZoneShape(ground: GroundSettings, floor: FloorSettings): FloorNode[] {
  const size = floorSize(ground, floor)
  const x0 = size.x0
  const xL = x0 - SIDE_BAND_M
  const front = x0 + size.width * 0.5
  const z1 = size.depth
  const z2 = size.depth + SIDE_FORWARD_M
  return [
    { id: '', x: xL, z: 0 },
    { id: '', x: x0, z: 0 },
    { id: '', x: x0, z: z1 },
    { id: '', x: front, z: z1 },
    { id: '', x: front, z: z2 },
    { id: '', x: xL, z: z2 },
  ]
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

export function sideCoverBoxes(ground: GroundSettings, floor: FloorSettings, nodes: FloorNode[], edited: boolean): CoverBox[] {
  if (edited && nodes.length >= 3) return polygonCoverBoxes(nodes)
  const size = floorSize(ground, floor)
  const x0 = size.x0
  const xL = x0 - SIDE_BAND_M
  const front = x0 + size.width * 0.5
  const z2 = size.depth + SIDE_FORWARD_M
  return [
    { x: (xL + x0) / 2, z: z2 / 2, hx: SIDE_BAND_M / 2, hz: z2 / 2 },
    { x: (x0 + front) / 2, z: (size.depth + z2) / 2, hx: (front - x0) / 2, hz: SIDE_FORWARD_M / 2 },
  ]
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
  return geo
}

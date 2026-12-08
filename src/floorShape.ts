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

/**
 * The strip along the yard edge, opposite the wall. Half the floor width,
 * and 30 cm past the tile edge, until the user moves or resizes it.
 */
export function frontZonePlacement(ground: GroundSettings, floor: FloorSettings, zone: FrontZone) {
  const size = floorSize(ground, floor)
  if (!zone.edited) {
    return {
      x: size.x0 + size.width / 2,
      z: size.depth + 0.15,
      width: size.width / 2,
      depth: 0.3,
      texture: zone.texture,
      uploadUrl: zone.uploadUrl,
    }
  }
  return {
    x: zone.x,
    z: zone.z,
    width: zone.width,
    depth: zone.depth,
    texture: zone.texture,
    uploadUrl: zone.uploadUrl,
  }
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

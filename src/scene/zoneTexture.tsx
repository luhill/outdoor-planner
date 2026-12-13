import { useLoader } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { FrontTexture } from '../floorShape'
import { UPLOAD_TILE_M, ZONE_MATERIALS, ZONE_TEXTURE_IDS, type ZoneTextureId } from '../zoneMaterials'

const ZONE_URLS = ZONE_TEXTURE_IDS.flatMap((id) => {
  const material = ZONE_MATERIALS[id]
  return [material.color, material.normal, material.roughness]
})

export type ZoneMaps = {
  map: THREE.Texture
  normalMap: THREE.Texture | null
  roughnessMap: THREE.Texture | null
  tile: { x: number; y: number }
}

function isZoneId(texture: FrontTexture): texture is ZoneTextureId {
  return texture === 'grass' || texture === 'turf' || texture === 'cobble' || texture === 'granite'
}

/**
 * Color, OpenGL normal, and roughness for a ground zone.
 * Plane meshes use 0–1 UVs, so the repeat is the mesh size divided by the tile.
 * Polygon meshes store UVs in metres, so the repeat is one tile per that many metres.
 */
export function useZoneMaterial(
  texture: FrontTexture,
  uploadUrl: string | null,
  width: number,
  depth: number,
  uv: 'plane' | 'metres',
): ZoneMaps {
  const loaded = useLoader(THREE.TextureLoader, ZONE_URLS)
  const clones = useMemo(() => {
    return loaded.map((source, index) => {
      const map = source.clone()
      map.colorSpace = index % 3 === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace
      map.wrapS = map.wrapT = THREE.RepeatWrapping
      map.anisotropy = 8
      map.needsUpdate = true
      return map
    })
  }, [loaded])
  useEffect(() => () => clones.forEach((map) => map.dispose()), [clones])

  const upload = useMemo(() => {
    if (!uploadUrl) return null
    const map = new THREE.TextureLoader().load(uploadUrl)
    map.colorSpace = THREE.SRGBColorSpace
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.anisotropy = 8
    return map
  }, [uploadUrl])
  useEffect(() => () => upload?.dispose(), [upload])

  const id: ZoneTextureId = isZoneId(texture) ? texture : 'grass'
  const spec = ZONE_MATERIALS[id]
  const base = ZONE_TEXTURE_IDS.indexOf(id) * 3
  const color = clones[base]!
  const normal = clones[base + 1]!
  const rough = clones[base + 2]!

  useEffect(() => {
    const spanX = Math.max(width, 0.05)
    const spanY = Math.max(depth, 0.05)
    const repeatX = uv === 'metres' ? 1 / spec.tile.x : spanX / spec.tile.x
    const repeatY = uv === 'metres' ? 1 / spec.tile.y : spanY / spec.tile.y
    for (const map of [color, normal, rough]) {
      map.repeat.set(repeatX, repeatY)
      map.needsUpdate = true
    }
    if (upload) {
      upload.repeat.set(uv === 'metres' ? 1 / UPLOAD_TILE_M : spanX / UPLOAD_TILE_M, uv === 'metres' ? 1 / UPLOAD_TILE_M : spanY / UPLOAD_TILE_M)
      upload.needsUpdate = true
    }
  }, [color, normal, rough, upload, uv, spec, width, depth])

  if (texture === 'upload' && upload) {
    return { map: upload, normalMap: null, roughnessMap: null, tile: { x: UPLOAD_TILE_M, y: UPLOAD_TILE_M } }
  }
  return { map: color, normalMap: normal, roughnessMap: rough, tile: spec.tile }
}

/**
 * The fiber reconciler writes the renderer output color space onto every texture prop.
 * Data maps have to be attached after that, or the normal and roughness are decoded as sRGB.
 */
export function ZoneMaterial({
  maps,
  fallbackRoughness,
  polygonOffsetFactor,
  polygonOffsetUnits,
}: {
  maps: ZoneMaps
  fallbackRoughness: number
  polygonOffsetFactor: number
  polygonOffsetUnits: number
}) {
  const ref = useRef<THREE.MeshStandardMaterial>(null)
  useLayoutEffect(() => {
    const material = ref.current
    if (!material) return
    maps.map.colorSpace = THREE.SRGBColorSpace
    material.map = maps.map
    material.normalMap = maps.normalMap
    if (maps.normalMap) maps.normalMap.colorSpace = THREE.NoColorSpace
    material.roughnessMap = maps.roughnessMap
    if (maps.roughnessMap) maps.roughnessMap.colorSpace = THREE.NoColorSpace
    material.roughness = maps.roughnessMap ? 1 : fallbackRoughness
    material.needsUpdate = true
  }, [maps, fallbackRoughness])
  return (
    <meshStandardMaterial
      ref={ref}
      metalness={0}
      polygonOffset
      polygonOffsetFactor={polygonOffsetFactor}
      polygonOffsetUnits={polygonOffsetUnits}
    />
  )
}

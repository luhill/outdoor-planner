import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { floorSize } from '../planes'
import { usePlanner } from '../store'
import { builtinTileTexture } from '../textures'
import { GuideFill } from './SnapPlanes'

const TILE_M = 0.6
const CAP = 4096

type TileCell = { x: number; z: number; tw: number; td: number }

/** 60 cm cells across the patio, with a grout gap. The last row and column are clipped to the slab. */
export function tileLayout(width: number, depth: number, groutMm: number): TileCell[] {
  const g = Math.min(Math.max(groutMm, 0) / 1000, TILE_M * 0.45)
  const tiles: TileCell[] = []
  const cols = Math.max(1, Math.ceil(width / TILE_M - 1e-6))
  const rows = Math.max(1, Math.ceil(depth / TILE_M - 1e-6))
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const x0 = c * TILE_M
      const z0 = r * TILE_M
      const cellW = Math.min(TILE_M, width - x0)
      const cellD = Math.min(TILE_M, depth - z0)
      const tw = cellW - g
      const td = cellD - g
      if (tw < 0.02 || td < 0.02) continue
      tiles.push({ x: x0 + g / 2 + tw / 2, z: z0 + g / 2 + td / 2, tw, td })
    }
  }
  return tiles
}

function useTileMap(tileId: string, uploads: { id: string; url: string }[]) {
  const cache = useRef(new Map<string, THREE.Texture>())
  const [revision, setRevision] = useState(0)
  const upload = uploads.find((entry) => entry.id === tileId)

  useEffect(() => {
    if (!upload || cache.current.has(upload.id)) return
    let alive = true
    new THREE.TextureLoader().load(upload.url, (loaded) => {
      if (!alive) {
        loaded.dispose()
        return
      }
      loaded.colorSpace = THREE.SRGBColorSpace
      loaded.anisotropy = 8
      loaded.wrapS = loaded.wrapT = THREE.ClampToEdgeWrapping
      cache.current.set(upload.id, loaded)
      setRevision((value) => value + 1)
    })
    return () => {
      alive = false
    }
  }, [upload])

  const cached = upload ? cache.current.get(upload.id) : undefined
  return { map: cached ?? builtinTileTexture(tileId), revision }
}

/** 60 cm tiles on the new floor only. The reference ground is a guide, drawn with the other planes. */
export function TileFloor() {
  const ground = usePlanner((s) => s.ground)
  const floor = usePlanner((s) => s.floor)
  const groutMm = usePlanner((s) => s.groutMm)
  const groutColor = usePlanner((s) => s.groutColor)
  const tileId = usePlanner((s) => s.tileId)
  const uploads = usePlanner((s) => s.tileUploads)
  const size = floorSize(ground, floor)
  const tiles = useMemo(() => tileLayout(size.width, size.depth, groutMm), [size.width, size.depth, groutMm])
  const { map } = useTileMap(tileId, uploads)
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1), [])
  const material = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.84, metalness: 0.02 }), [])

  useEffect(() => {
    material.map = map
    material.needsUpdate = true
  }, [material, map])

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    mesh.raycast = () => {}
    const dummy = new THREE.Object3D()
    const count = Math.min(tiles.length, CAP)
    for (let i = 0; i < count; i++) {
      const tile = tiles[i]!
      dummy.position.set(floor.left + tile.x - ground.width / 2, 0.008, tile.z)
      dummy.rotation.set(-Math.PI / 2, 0, 0)
      dummy.scale.set(tile.tw, tile.td, 1)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.count = count
    mesh.instanceMatrix.needsUpdate = true
  }, [tiles, ground.width, floor.left])

  const refPitch = (ground.pitchDeg * Math.PI) / 180
  const refRoll = (ground.rollDeg * Math.PI) / 180
  const floorPitch = (floor.pitchDeg * Math.PI) / 180
  const centerX = (floor.left - floor.right) / 2

  return (
    <group name="NewFloor" position={[ground.width / 2, 0, 0]} rotation={[refPitch, 0, refRoll]}>
      <group position={[0, floor.height, 0]} rotation={[floorPitch, 0, 0]}>
        <mesh name="GroutBed" position={[centerX, 0.002, size.depth / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[size.width, size.depth]} />
          <meshStandardMaterial color={groutColor} roughness={0.96} />
        </mesh>
        <instancedMesh ref={meshRef} args={[geo, material, CAP]} name="FloorTiles" receiveShadow frustumCulled={false} dispose={null} />
        <group name="NewFloorEdge" position={[centerX, 0.015, size.depth / 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <GuideFill width={size.width} height={size.depth} fill="#c4a574" edge="#6b4a22" opacity={0.14} />
        </group>
      </group>
    </group>
  )
}

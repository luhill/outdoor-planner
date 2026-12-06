import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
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

/** 60 cm tiles and the ground guide, on the resized and tilted patio slab. */
export function TileFloor() {
  const ground = usePlanner((s) => s.ground)
  const groutMm = usePlanner((s) => s.groutMm)
  const groutColor = usePlanner((s) => s.groutColor)
  const tileId = usePlanner((s) => s.tileId)
  const uploads = usePlanner((s) => s.tileUploads)
  const showGround = usePlanner((s) => s.showGround)
  const tiles = useMemo(() => tileLayout(ground.width, ground.depth, groutMm), [ground.width, ground.depth, groutMm])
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
      dummy.position.set(tile.x - ground.width / 2, 0.008, tile.z)
      dummy.rotation.set(-Math.PI / 2, 0, 0)
      dummy.scale.set(tile.tw, tile.td, 1)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.count = count
    mesh.instanceMatrix.needsUpdate = true
  }, [tiles, ground.width])

  const pitch = (ground.pitchDeg * Math.PI) / 180
  const roll = (ground.rollDeg * Math.PI) / 180

  return (
    <group name="GroundSlab" position={[ground.width / 2, 0, 0]} rotation={[pitch, 0, roll]}>
      <mesh name="GroutBed" position={[0, 0.002, ground.depth / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[ground.width, ground.depth]} />
        <meshStandardMaterial color={groutColor} roughness={0.96} />
      </mesh>
      <instancedMesh ref={meshRef} args={[geo, material, CAP]} name="FloorTiles" receiveShadow frustumCulled={false} dispose={null} />
      {showGround && (
        <group name="GroundGuide" position={[0, 0.02, ground.depth / 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <GuideFill width={ground.width} height={ground.depth} fill="#1f8f5a" edge="#0c5a32" opacity={0.16} />
        </group>
      )}
    </group>
  )
}

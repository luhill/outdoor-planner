import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { polygonGeometry } from '../floorShape'
import { floorSize } from '../planes'
import { actions, usePlanner, type TileUpload } from '../store'
import { FloorOutline } from './FloorOutline'
import { FrontStrip } from './FrontStrip'
import { SideZone } from './SideZone'
import type { TilePackage } from '../tilePackages'
import { TILE_MAP_KINDS, normalIsDirectX, type TileMapKind } from '../tileMaps'
import { builtinTileTexture } from '../textures'
import { GuideFill } from './SnapPlanes'

const TILE_M = 0.6
const CAP = 4096

type TileCell = { x: number; z: number; tw: number; td: number }
type MapFile = { url: string; name: string }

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

function prepareTileTexture(tex: THREE.Texture, kind: TileMapKind, repeat: boolean) {
  tex.colorSpace = kind === 'map' ? THREE.SRGBColorSpace : THREE.NoColorSpace
  tex.wrapS = tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
  tex.anisotropy = 8
  tex.needsUpdate = true
  return tex
}

function loadTileTexture(url: string, kind: TileMapKind, repeat: boolean, cache: Map<string, THREE.Texture>) {
  const cached = cache.get(url)
  if (cached) {
    prepareTileTexture(cached, kind, repeat)
    return Promise.resolve(cached)
  }
  return new Promise<THREE.Texture>((resolve, reject) => {
    new THREE.TextureLoader().load(
      url,
      (loaded) => {
        cache.set(url, prepareTileTexture(loaded, kind, repeat))
        resolve(loaded)
      },
      undefined,
      () => reject(new Error(`Could not read ${url}`)),
    )
  })
}

function sourceMaps(tileId: string, uploads: TileUpload[], packages: TilePackage[]) {
  const pkg = packages.find((entry) => entry.id === tileId) ?? null
  if (pkg) return { maps: pkg.maps, normalName: pkg.maps.normalMap?.name ?? '', sheet: pkg }
  const upload = uploads.find((entry) => entry.id === tileId) ?? null
  if (upload) return { maps: upload.maps, normalName: upload.maps.normalMap?.name ?? '', sheet: null }
  return { maps: null as Partial<Record<TileMapKind, MapFile>> | null, normalName: '', sheet: null }
}

/** Base color, normal, roughness, metalness, AO, and height on one physical material. */
function useTileMaterial(
  tileId: string,
  uploads: TileUpload[],
  packages: TilePackage[],
  heightMm: number,
  floorWidth: number,
  floorDepth: number,
) {
  const cache = useRef(new Map<string, THREE.Texture>())
  const sizeRef = useRef({ floorWidth, floorDepth, heightMm })
  sizeRef.current = { floorWidth, floorDepth, heightMm }
  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        name: 'TilePhysical',
        roughness: 0.82,
        metalness: 0,
        envMapIntensity: 1,
      }),
    [],
  )
  const [ready, setReady] = useState(0)
  const sheet = packages.some((entry) => entry.id === tileId)

  useEffect(() => {
    let alive = true
    const source = sourceMaps(tileId, uploads, packages)
    const apply = (maps: Partial<Record<TileMapKind, THREE.Texture | null>>, normalName: string) => {
      if (!alive) return
      for (const kind of TILE_MAP_KINDS) material[kind] = maps[kind] ?? null
      material.roughness = material.roughnessMap ? 1 : 0.82
      material.metalness = material.metalnessMap ? 1 : 0
      material.aoMapIntensity = material.aoMap ? 1 : 0
      const { floorWidth: width, floorDepth: depth, heightMm: height } = sizeRef.current
      if (source.sheet) {
        for (const kind of TILE_MAP_KINDS) {
          const tex = maps[kind]
          if (!tex) continue
          tex.wrapS = tex.wrapT = THREE.RepeatWrapping
          tex.repeat.set(width / source.sheet.widthM, depth / source.sheet.heightM)
          tex.needsUpdate = true
        }
        const scale = maps.displacementMap ? height / 1000 : 0
        material.displacementScale = scale
        material.displacementBias = -scale / 2
        material.userData.textureWidthM = source.sheet.widthM
        material.userData.textureHeightM = source.sheet.heightM
        material.userData.packageId = source.sheet.id
      } else {
        const scale = maps.displacementMap ? height / 1000 / TILE_M : 0
        material.displacementScale = scale
        material.displacementBias = -scale / 2
        material.userData.textureWidthM = undefined
        material.userData.textureHeightM = undefined
        material.userData.packageId = undefined
      }
      material.normalScale.set(1, normalIsDirectX(normalName) ? -1 : 1)
      material.needsUpdate = true
      setReady((value) => value + 1)
    }

    if (!source.maps) {
      apply({ map: builtinTileTexture(tileId) }, '')
      return () => {
        alive = false
      }
    }

    const jobs = TILE_MAP_KINDS.flatMap((kind) => {
      const file = source.maps?.[kind]
      return file ? [loadTileTexture(file.url, kind, Boolean(source.sheet), cache.current).then((tex) => [kind, tex] as const)] : []
    })
    void Promise.allSettled(jobs).then((results) => {
      const maps: Partial<Record<TileMapKind, THREE.Texture>> = {}
      for (const result of results) {
        if (result.status === 'fulfilled') maps[result.value[0]] = result.value[1]
      }
      if (!maps.map) maps.map = builtinTileTexture('sandstone')
      apply(maps, source.normalName)
    })
    return () => {
      alive = false
    }
  }, [tileId, uploads, packages, material])

  useEffect(() => {
    const source = sourceMaps(tileId, uploads, packages)
    if (source.sheet) {
      for (const kind of TILE_MAP_KINDS) {
        const tex = material[kind]
        if (!tex || tex instanceof THREE.CanvasTexture) continue
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping
        tex.repeat.set(floorWidth / source.sheet.widthM, floorDepth / source.sheet.heightM)
        tex.needsUpdate = true
      }
      const scale = material.displacementMap ? heightMm / 1000 : 0
      material.displacementScale = scale
      material.displacementBias = -scale / 2
    } else if (material.displacementMap) {
      const scale = heightMm / 1000 / TILE_M
      material.displacementScale = scale
      material.displacementBias = -scale / 2
    }
    material.needsUpdate = true
  }, [floorWidth, floorDepth, heightMm, tileId, uploads, packages, material, ready])

  return { material, ready, sheet }
}

/** Tiles on the new floor only. Built-in swatches are 60 cm. A package is one sheet at the metadata size. */
export function TileFloor() {
  const showFloor = usePlanner((s) => s.showFloor)
  const ground = usePlanner((s) => s.ground)
  const floor = usePlanner((s) => s.floor)
  const groutMm = usePlanner((s) => s.groutMm)
  const groutColor = usePlanner((s) => s.groutColor)
  const tileId = usePlanner((s) => s.tileId)
  const uploads = usePlanner((s) => s.tileUploads)
  const packages = usePlanner((s) => s.tilePackages)
  const heightMm = usePlanner((s) => s.tileHeightMm)
  const floorNodes = usePlanner((s) => s.floorNodes)
  const floorOutlineEdited = usePlanner((s) => s.floorOutlineEdited)
  const floorHandles = usePlanner((s) => s.floorHandles)
  const sideZone = usePlanner((s) => s.sideZone)
  const selectedFloorNodeId = usePlanner((s) => s.selectedFloorNodeId)
  const selectedSideNodeId = usePlanner((s) => s.selectedSideNodeId)
  const size = floorSize(ground, floor)
  const polygon = floorOutlineEdited && floorNodes.length >= 3
  const tiles = useMemo(() => tileLayout(size.width, size.depth, groutMm), [size.width, size.depth, groutMm])
  const { material, ready, sheet } = useTileMaterial(tileId, uploads, packages, heightMm, size.width, size.depth)
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const cellGeo = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(1, 1, 32, 32)
    geometry.setAttribute('uv2', geometry.getAttribute('uv'))
    return geometry
  }, [])
  const segX = Math.min(160, Math.max(1, Math.round(size.width / 0.2)))
  const segZ = Math.min(80, Math.max(1, Math.round(size.depth / 0.2)))
  const sheetGeo = useMemo(() => {
    if (!sheet) return null
    const geometry = new THREE.PlaneGeometry(size.width, size.depth, segX, segZ)
    geometry.setAttribute('uv2', geometry.getAttribute('uv'))
    return geometry
  }, [sheet, size.width, size.depth, segX, segZ])

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh || sheet) return
    mesh.raycast = () => {}
    const dummy = new THREE.Object3D()
    const count = Math.min(tiles.length, CAP)
    for (let i = 0; i < count; i++) {
      const tile = tiles[i]!
      dummy.position.set(size.x0 + tile.x - ground.width / 2, 0.008, tile.z)
      dummy.rotation.set(-Math.PI / 2, 0, 0)
      dummy.scale.set(tile.tw, tile.td, 1)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.count = count
    mesh.instanceMatrix.needsUpdate = true
  }, [tiles, ground.width, size.x0, ready, sheet])

  const polyGeo = useMemo(() => {
    if (!polygon) return null
    return polygonGeometry(
      floorNodes.map((node) => ({ x: node.x - ground.width / 2, z: node.z })),
      0.012,
    )
  }, [polygon, floorNodes, ground.width])
  const wasPolygon = useRef(false)

  useEffect(() => {
    return () => {
      polyGeo?.dispose()
    }
  }, [polyGeo])

  useEffect(() => {
    const source = sourceMaps(tileId, uploads, packages)
    const applyRepeat = (rx: number, ry: number) => {
      for (const kind of TILE_MAP_KINDS) {
        const tex = material[kind]
        if (!tex) continue
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping
        tex.repeat.set(rx, ry)
        tex.needsUpdate = true
      }
    }
    if (polygon) {
      const rx = source.sheet ? 1 / source.sheet.widthM : 1 / TILE_M
      const ry = source.sheet ? 1 / source.sheet.heightM : 1 / TILE_M
      applyRepeat(rx, ry)
      if (material.displacementMap) {
        const scale = heightMm / 1000
        material.displacementScale = scale
        material.displacementBias = -scale / 2
      }
      wasPolygon.current = true
      return
    }
    if (!wasPolygon.current) return
    if (source.sheet) {
      applyRepeat(size.width / source.sheet.widthM, size.depth / source.sheet.heightM)
      const scale = material.displacementMap ? heightMm / 1000 : 0
      material.displacementScale = scale
      material.displacementBias = -scale / 2
    } else {
      applyRepeat(1, 1)
      if (material.displacementMap) {
        const scale = heightMm / 1000 / TILE_M
        material.displacementScale = scale
        material.displacementBias = -scale / 2
      }
    }
    wasPolygon.current = false
  }, [polygon, material, ready, size.width, size.depth, heightMm, tileId, uploads, packages])

  const refPitch = (ground.pitchDeg * Math.PI) / 180
  const refRoll = (ground.rollDeg * Math.PI) / 180
  const floorPitch = (floor.pitchDeg * Math.PI) / 180
  const centerLocalX = size.x0 + size.width / 2 - ground.width / 2

  return (
    <group name="NewFloor" position={[ground.width / 2, 0, 0]} rotation={[refPitch, 0, refRoll]} userData={{ width: size.width, depth: size.depth, x0: size.x0 }}>
      <group position={[0, floor.height, 0]} rotation={[floorPitch, 0, 0]}>
        <Suspense fallback={null}>
          <SideZone />
        </Suspense>
        <group name="NewFloorSlab" visible={showFloor}>
        {polygon && polyGeo ? (
          <mesh name="FloorPolygon" geometry={polyGeo} material={material} receiveShadow userData={{ edited: true, nodes: floorNodes.length }} />
        ) : (
          <>
            <mesh name="GroutBed" position={[centerLocalX, 0.002, size.depth / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[size.width, size.depth]} />
              <meshStandardMaterial color={groutColor} roughness={0.96} />
            </mesh>
            {sheet && sheetGeo ? (
              <mesh name="FloorTiles" geometry={sheetGeo} material={material} position={[centerLocalX, 0.012, size.depth / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
            ) : (
              <instancedMesh ref={meshRef} args={[cellGeo, material, CAP]} name="FloorTiles" receiveShadow frustumCulled={false} dispose={null} />
            )}
            <group name="NewFloorEdge" position={[centerLocalX, 0.015, size.depth / 2]} rotation={[-Math.PI / 2, 0, 0]}>
              <GuideFill width={size.width} height={size.depth} fill="#c4a574" edge="#6b4a22" opacity={0.14} />
            </group>
          </>
        )}
        {floorHandles && (
          <FloorOutline
            nodes={floorNodes}
            color="#1f6b52"
            nodeName="FloorNode"
            lineName="FloorOutlineLine"
            groupName="FloorOutline"
            selectedId={selectedFloorNodeId}
            onSelect={(id) => actions.selectFloorNode(id)}
            onMove={(id, x, z) => actions.moveFloorNode(id, x, z)}
          />
        )}
        </group>
        {sideZone.handles && (
          <FloorOutline
            nodes={sideZone.nodes}
            color="#2a4f86"
            nodeName="SideNode"
            lineName="SideOutlineLine"
            groupName="SideOutline"
            selectedId={selectedSideNodeId}
            onSelect={(id) => actions.selectSideNode(id)}
            onMove={(id, x, z) => actions.moveSideNode(id, x, z)}
          />
        )}
        <Suspense fallback={null}>
          <FrontStrip />
        </Suspense>
      </group>
    </group>
  )
}

import { useMemo } from 'react'
import * as THREE from 'three'
import { FASCIA_TOP_Y, GUTTER_Y, PERGOLA_WIDTH, WALL_TOP_Y } from '../calib'
import { brickTexture, corrugatedTexture, wallTexture } from '../textures'

const W = PERGOLA_WIDTH
const DEPTH = 8.6
const EAVE = FASCIA_TOP_Y
const RIDGE = 4.15
const HIP = 3.2

function hipGeometry() {
  const positions: number[] = []
  const uvs: number[] = []
  const ridgeZ = -DEPTH / 2
  const push = (a: number[], b: number[], c: number[]) => {
    positions.push(...a, ...b, ...c)
    for (const v of [a, b, c]) uvs.push((v[0] + 1) / (W + 2), (v[2] + DEPTH + 0.2) / (DEPTH + 0.4))
  }
  const quad = (a: number[], b: number[], c: number[], d: number[]) => {
    push(a, b, c)
    push(a, c, d)
  }
  // Patio slope, seen from +Z.
  quad(
    [0, EAVE, -0.05],
    [HIP, RIDGE, ridgeZ],
    [W - HIP, RIDGE, ridgeZ],
    [W, EAVE, -0.05],
  )
  // Far slope.
  quad(
    [W, EAVE, -DEPTH],
    [W - HIP, RIDGE, ridgeZ],
    [HIP, RIDGE, ridgeZ],
    [0, EAVE, -DEPTH],
  )
  // Arbour-end hip.
  push([0, EAVE, -0.05], [0, EAVE, -DEPTH], [HIP, RIDGE, ridgeZ])
  // Pool-end hip.
  push([W, EAVE, -DEPTH], [W, EAVE, -0.05], [W - HIP, RIDGE, ridgeZ])

  const [flipped, flippedUv] = faceUp(positions, uvs)
  const geom = new THREE.BufferGeometry()
  geom.setAttribute('position', new THREE.Float32BufferAttribute(flipped, 3))
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(flippedUv, 2))
  geom.computeVertexNormals()
  return geom
}

/** Roof faces must point upward. A downward normal is the back of the sheet and reads as black. */
function faceUp(positions: number[], uvs: number[]) {
  const out: number[] = []
  const outUv: number[] = []
  for (let i = 0, u = 0; i < positions.length; i += 9, u += 6) {
    const ax = positions[i]
    const ay = positions[i + 1]
    const az = positions[i + 2]
    const bx = positions[i + 3]
    const by = positions[i + 4]
    const bz = positions[i + 5]
    const cx = positions[i + 6]
    const cy = positions[i + 7]
    const cz = positions[i + 8]
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az)
    const ua = [uvs[u], uvs[u + 1]]
    const ub = [uvs[u + 2], uvs[u + 3]]
    const uc = [uvs[u + 4], uvs[u + 5]]
    if (ny < 0) {
      out.push(ax, ay, az, cx, cy, cz, bx, by, bz)
      outUv.push(...ua, ...uc, ...ub)
    } else {
      out.push(ax, ay, az, bx, by, bz, cx, cy, cz)
      outUv.push(...ua, ...ub, ...uc)
    }
  }
  return [out, outUv]
}

export function House() {
  const roof = useMemo(() => hipGeometry(), [])
  const wall = useMemo(() => wallTexture(), [])
  const tiles = useMemo(() => corrugatedTexture(), [])
  const bricks = useMemo(() => brickTexture(), [])

  const door = (x: number, width: number, key: string) => (
    <group key={key} position={[x, 0, 0.03]}>
      <mesh position={[0, 1.05, 0]} castShadow>
        <boxGeometry args={[width, 2.1, 0.06]} />
        <meshStandardMaterial color="#1a1c1b" roughness={0.4} metalness={0.4} />
      </mesh>
      <mesh position={[0, 1.08, 0.04]}>
        <boxGeometry args={[width - 0.1, 1.95, 0.02]} />
        <meshStandardMaterial color="#1c3038" roughness={0.05} metalness={0.15} transparent opacity={0.45} />
      </mesh>
    </group>
  )

  return (
    <group name="House">
      <mesh position={[W / 2, WALL_TOP_Y / 2, -0.12]} castShadow receiveShadow>
        <boxGeometry args={[W, WALL_TOP_Y, 0.22]} />
        <meshStandardMaterial map={wall} color="#f4f5f2" roughness={0.85} />
      </mesh>
      <mesh position={[W / 2, 1.3, -DEPTH / 2]} castShadow receiveShadow>
        <boxGeometry args={[W, 2.6, DEPTH - 0.4]} />
        <meshStandardMaterial map={wall} color="#f3f4f1" roughness={0.88} />
      </mesh>
      <mesh position={[-0.12, 1.3, -2.2]} castShadow>
        <boxGeometry args={[0.22, 2.6, 4.2]} />
        <meshStandardMaterial map={wall} color="#f3f4f1" roughness={0.88} />
      </mesh>

      <mesh position={[W / 2, EAVE - 0.08, 0.02]} castShadow>
        <boxGeometry args={[W + 0.1, 0.16, 0.12]} />
        <meshStandardMaterial color="#6e5644" roughness={0.7} />
      </mesh>
      <mesh position={[W / 2, GUTTER_Y, 0.1]} castShadow>
        <boxGeometry args={[W + 0.15, 0.1, 0.12]} />
        <meshStandardMaterial color="#c5c8c6" roughness={0.32} metalness={0.85} />
      </mesh>

      <mesh geometry={roof} castShadow receiveShadow>
        <meshStandardMaterial map={tiles} color="#6a7176" roughness={0.48} metalness={0.42} side={THREE.DoubleSide} />
      </mesh>

      {door(3.1, 1.8, 'd1')}
      {door(7.7, 2.5, 'd2')}
      {door(11.0, 1.5, 'd3')}

      {/* Brick return and lower roof at the pool end. Context, estimated. */}
      <mesh position={[W + 0.35, 1.15, -1.1]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 2.3, 2.4]} />
        <meshStandardMaterial map={bricks} roughness={0.9} />
      </mesh>
      <mesh position={[W + 1.5, 2.15, -2.4]} rotation={[0.15, 0, 0]} castShadow>
        <boxGeometry args={[2.6, 0.06, 3.2]} />
        <meshStandardMaterial map={tiles} color="#6a7176" roughness={0.48} metalness={0.42} />
      </mesh>
    </group>
  )
}

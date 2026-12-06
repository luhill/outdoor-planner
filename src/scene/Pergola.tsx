import * as THREE from 'three'
import { POST_X } from '../calib'
import { usePlanner } from '../store'

const frame = new THREE.MeshStandardMaterial({ color: '#242624', roughness: 0.42, metalness: 0.58 })
const soffitMat = new THREE.MeshStandardMaterial({
  color: '#f4efe2',
  roughness: 0.78,
  metalness: 0,
  emissive: '#e7dcc4',
  emissiveIntensity: 0.55,
})
const topMat = new THREE.MeshStandardMaterial({ color: '#d5d0c0', roughness: 0.62, metalness: 0.08 })
const concrete = new THREE.MeshStandardMaterial({ color: '#c2beb4', roughness: 0.9, metalness: 0.02 })

const PANEL_T = 0.04
const BEAM_H = 0.22
const BEAM_T = 0.08

/** Cranked bracket: up the wall, out over the gutter, then up to the soffit. */
function Bracket({ x, wallHeight, slope }: { x: number; wallHeight: number; slope: number }) {
  const kick = 0.22
  const riserTop = wallHeight + kick * Math.tan(slope)
  const riserH = Math.max(0.04, riserTop - 2.55)
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[0, 2.45, 0.02]} castShadow material={frame}>
        <boxGeometry args={[0.04, 0.28, 0.04]} />
      </mesh>
      <mesh position={[0, 2.55, kick / 2]} castShadow material={frame}>
        <boxGeometry args={[0.04, 0.04, kick]} />
      </mesh>
      <mesh position={[0, 2.55 + riserH / 2, kick]} castShadow material={frame}>
        <boxGeometry args={[0.045, riserH, 0.045]} />
      </mesh>
    </group>
  )
}

function Post({ x, depth, outerY }: { x: number; depth: number; outerY: number }) {
  const top = Math.max(0.4, outerY - BEAM_H + 0.02)
  return (
    <group position={[x, 0, depth - 0.04]}>
      <mesh position={[0, 0.02, 0]} receiveShadow material={concrete}>
        <boxGeometry args={[0.18, 0.04, 0.18]} />
      </mesh>
      <mesh position={[0, top / 2, 0]} castShadow material={frame}>
        <boxGeometry args={[0.09, top, 0.09]} />
      </mesh>
    </group>
  )
}

/** The flyover mesh uses the same width, depth, soffit height, and slope as the snap planes. */
export function Pergola() {
  const ground = usePlanner((s) => s.ground)
  const roof = usePlanner((s) => s.roof)
  const width = ground.width
  const depth = ground.depth
  const wallHeight = roof.wallHeight
  const slope = (roof.slopeDeg * Math.PI) / 180
  const sheetLen = depth / Math.max(0.2, Math.cos(slope))
  const outerY = wallHeight + Math.tan(slope) * depth
  const brackets: number[] = []
  for (let x = 0.6; x < width - 0.2; x += 1.2) brackets.push(Math.round(x * 100) / 100)
  const posts = POST_X.filter((x) => x > 0.3 && x < width - 0.3)

  return (
    <group name="FlyoverPergola">
      {/* Sheet length follows the slope; the horizontal run is the patio depth. Low edge at the wall. */}
      <group position={[width / 2, wallHeight, 0]} rotation={[-slope, 0, 0]}>
        <mesh position={[0, PANEL_T * 0.72, sheetLen / 2]} castShadow receiveShadow material={topMat}>
          <boxGeometry args={[width, 0.012, sheetLen]} />
        </mesh>
        <mesh position={[0, PANEL_T * 0.28, sheetLen / 2]} material={soffitMat}>
          <boxGeometry args={[Math.max(0.2, width - 0.02), 0.012, Math.max(0.2, sheetLen - 0.02)]} />
        </mesh>
        <mesh position={[-width / 2 + 0.025, PANEL_T / 2, sheetLen / 2]} castShadow material={frame}>
          <boxGeometry args={[0.05, 0.16, sheetLen]} />
        </mesh>
        <mesh position={[width / 2 - 0.025, PANEL_T / 2, sheetLen / 2]} castShadow material={frame}>
          <boxGeometry args={[0.05, 0.16, sheetLen]} />
        </mesh>
      </group>

      <mesh position={[width / 2, outerY - BEAM_H / 2 + 0.01, depth - BEAM_T / 2]} castShadow material={frame}>
        <boxGeometry args={[width, BEAM_H, BEAM_T]} />
      </mesh>

      <mesh position={[width / 2, wallHeight - 0.06, 0.03]} castShadow material={frame}>
        <boxGeometry args={[width, 0.1, 0.05]} />
      </mesh>

      {brackets.map((x) => (
        <Bracket key={x} x={x} wallHeight={wallHeight} slope={slope} />
      ))}
      {posts.map((x) => (
        <Post key={x} x={x} depth={depth} outerY={outerY} />
      ))}
    </group>
  )
}

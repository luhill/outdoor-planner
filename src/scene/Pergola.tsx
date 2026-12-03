import * as THREE from 'three'
import {
  INNER_SOFFIT_Y,
  OUTER_SOFFIT_Y,
  PERGOLA_DEPTH,
  PERGOLA_WIDTH,
  POST_X,
  ROOF_PITCH,
} from '../calib'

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
const SHEET_LEN = PERGOLA_DEPTH / Math.cos(ROOF_PITCH)
const BEAM_H = 0.22
const BEAM_T = 0.08

/** Cranked bracket: up the wall, out over the gutter, then up to the soffit. */
function Bracket({ x }: { x: number }) {
  const kick = 0.22
  const riserTop = INNER_SOFFIT_Y + kick * Math.tan(ROOF_PITCH)
  const riserH = riserTop - 2.55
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

function Post({ x }: { x: number }) {
  const top = OUTER_SOFFIT_Y - BEAM_H + 0.02
  return (
    <group position={[x, 0, PERGOLA_DEPTH - 0.04]}>
      <mesh position={[0, 0.02, 0]} receiveShadow material={concrete}>
        <boxGeometry args={[0.18, 0.04, 0.18]} />
      </mesh>
      <mesh position={[0, top / 2, 0]} castShadow material={frame}>
        <boxGeometry args={[0.09, top, 0.09]} />
      </mesh>
    </group>
  )
}

export function Pergola() {
  const brackets: number[] = []
  for (let x = 0.6; x < PERGOLA_WIDTH - 0.2; x += 1.2) brackets.push(Math.round(x * 100) / 100)

  return (
    <group name="FlyoverPergola">
      {/* Sheet length follows the slope; horizontal run stays 5.0 m. Low edge at the wall. */}
      <group position={[PERGOLA_WIDTH / 2, INNER_SOFFIT_Y, 0]} rotation={[-ROOF_PITCH, 0, 0]}>
        <mesh position={[0, PANEL_T * 0.72, SHEET_LEN / 2]} castShadow receiveShadow material={topMat}>
          <boxGeometry args={[PERGOLA_WIDTH, 0.012, SHEET_LEN]} />
        </mesh>
        <mesh position={[0, PANEL_T * 0.28, SHEET_LEN / 2]} material={soffitMat}>
          <boxGeometry args={[PERGOLA_WIDTH - 0.02, 0.012, SHEET_LEN - 0.02]} />
        </mesh>
        <mesh position={[-PERGOLA_WIDTH / 2 + 0.025, PANEL_T / 2, SHEET_LEN / 2]} castShadow material={frame}>
          <boxGeometry args={[0.05, 0.16, SHEET_LEN]} />
        </mesh>
        <mesh position={[PERGOLA_WIDTH / 2 - 0.025, PANEL_T / 2, SHEET_LEN / 2]} castShadow material={frame}>
          <boxGeometry args={[0.05, 0.16, SHEET_LEN]} />
        </mesh>
      </group>

      <mesh
        position={[PERGOLA_WIDTH / 2, OUTER_SOFFIT_Y - BEAM_H / 2 + 0.01, PERGOLA_DEPTH - BEAM_T / 2]}
        castShadow
        material={frame}
      >
        <boxGeometry args={[PERGOLA_WIDTH, BEAM_H, BEAM_T]} />
      </mesh>

      <mesh position={[PERGOLA_WIDTH / 2, INNER_SOFFIT_Y - 0.06, 0.03]} castShadow material={frame}>
        <boxGeometry args={[PERGOLA_WIDTH, 0.1, 0.05]} />
      </mesh>

      {brackets.map((x) => (
        <Bracket key={x} x={x} />
      ))}
      {POST_X.map((x) => (
        <Post key={x} x={x} />
      ))}
    </group>
  )
}

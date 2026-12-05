import { useMemo } from 'react'
import * as THREE from 'three'
import { INNER_SOFFIT_Y, PERGOLA_DEPTH, PERGOLA_WIDTH, ROOF_PITCH } from '../calib'
import { usePlanner } from '../store'

const SHEET_LEN = PERGOLA_DEPTH / Math.cos(ROOF_PITCH)

function GuideFill({ width, height, fill, edge, opacity }: { width: number; height: number; fill: string; edge: string; opacity: number }) {
  const outline = useMemo(() => {
    const hw = width / 2
    const hh = height / 2
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-hw, -hh, 0.01),
      new THREE.Vector3(hw, -hh, 0.01),
      new THREE.Vector3(hw, hh, 0.01),
      new THREE.Vector3(-hw, hh, 0.01),
      new THREE.Vector3(-hw, -hh, 0.01),
    ])
    const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: edge, toneMapped: false }))
    line.renderOrder = 4
    line.raycast = () => {}
    return line
  }, [width, height, edge])

  return (
    <group>
      <mesh raycast={() => null} renderOrder={2}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial color={fill} transparent opacity={opacity} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
      <primitive object={outline} />
    </group>
  )
}

/** Semi-transparent ground, wall, and roof guides. They are not clickable. */
export function SnapPlanes() {
  const showGround = usePlanner((s) => s.showGround)
  const showWall = usePlanner((s) => s.showWall)
  const showRoof = usePlanner((s) => s.showRoof)

  return (
    <group name="SnapPlanes">
      {showGround && (
        <group position={[PERGOLA_WIDTH / 2, 0.08, PERGOLA_DEPTH / 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <GuideFill width={PERGOLA_WIDTH} height={PERGOLA_DEPTH} fill="#1f8f5a" edge="#0c5a32" opacity={0.38} />
        </group>
      )}
      {showWall && (
        <group position={[PERGOLA_WIDTH / 2, INNER_SOFFIT_Y / 2, 0.08]}>
          <GuideFill width={PERGOLA_WIDTH} height={INNER_SOFFIT_Y} fill="#2f74d0" edge="#123a78" opacity={0.42} />
        </group>
      )}
      {showRoof && (
        <group position={[PERGOLA_WIDTH / 2, INNER_SOFFIT_Y, 0]} rotation={[-ROOF_PITCH, 0, 0]}>
          {/* Just above the sheet so the 5° plane reads from the planning camera. Snap height stays on the soffit. */}
          <group position={[0, 0.14, SHEET_LEN / 2]} rotation={[Math.PI / 2, 0, 0]}>
            <GuideFill width={PERGOLA_WIDTH} height={SHEET_LEN} fill="#e39b2d" edge="#8a4e08" opacity={0.4} />
          </group>
        </group>
      )}
    </group>
  )
}

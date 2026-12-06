import { useMemo } from 'react'
import * as THREE from 'three'
import { sheetLength } from '../planes'
import { usePlanner } from '../store'

export function GuideFill({ width, height, fill, edge, opacity }: { width: number; height: number; fill: string; edge: string; opacity: number }) {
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

/** Semi-transparent wall and roof guides. The ground guide lives on the tiled slab. They are not clickable. */
export function SnapPlanes() {
  const showWall = usePlanner((s) => s.showWall)
  const showRoof = usePlanner((s) => s.showRoof)
  const ground = usePlanner((s) => s.ground)
  const roof = usePlanner((s) => s.roof)
  const slope = (roof.slopeDeg * Math.PI) / 180
  const sheet = sheetLength(ground.depth, roof)

  return (
    <group name="SnapPlanes">
      {showWall && (
        <group name="WallGuide" position={[ground.width / 2, roof.wallHeight / 2, 0.08]}>
          <GuideFill width={ground.width} height={roof.wallHeight} fill="#2f74d0" edge="#123a78" opacity={0.42} />
        </group>
      )}
      {showRoof && (
        <group name="RoofGuide" position={[ground.width / 2, roof.wallHeight, 0]} rotation={[-slope, 0, 0]}>
          {/* Just above the sheet so the slope reads from the planning camera. Snap height stays on the soffit. */}
          <group position={[0, 0.14, sheet / 2]} rotation={[Math.PI / 2, 0, 0]}>
            <GuideFill width={ground.width} height={sheet} fill="#e39b2d" edge="#8a4e08" opacity={0.4} />
          </group>
        </group>
      )}
    </group>
  )
}

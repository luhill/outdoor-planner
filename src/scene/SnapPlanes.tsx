import { useMemo } from 'react'
import * as THREE from 'three'
import { sheetLength } from '../planes'
import { usePlanner } from '../store'

export function GuideFill({
  width,
  height,
  fill,
  edge,
  opacity,
  behind = false,
}: {
  width: number
  height: number
  fill: string
  edge: string
  opacity: number
  /** Draw just behind coplanar cabinet backs so the wall face does not cut them. */
  behind?: boolean
}) {
  const lineZ = behind ? -0.004 : 0.01
  const outline = useMemo(() => {
    const hw = width / 2
    const hh = height / 2
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-hw, -hh, lineZ),
      new THREE.Vector3(hw, -hh, lineZ),
      new THREE.Vector3(hw, hh, lineZ),
      new THREE.Vector3(-hw, hh, lineZ),
      new THREE.Vector3(-hw, -hh, lineZ),
    ])
    const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: edge, toneMapped: false }))
    line.renderOrder = 4
    line.raycast = () => {}
    return line
  }, [width, height, edge, lineZ])

  return (
    <group>
      <mesh raycast={() => null} renderOrder={2}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial
          color={fill}
          transparent
          opacity={opacity}
          side={THREE.DoubleSide}
          depthWrite={false}
          toneMapped={false}
          polygonOffset={behind}
          polygonOffsetFactor={behind ? 4 : 0}
          polygonOffsetUnits={behind ? 4 : 0}
        />
      </mesh>
      <primitive object={outline} />
    </group>
  )
}

/** Reference planes only: the alignment ground, the wall, and the ceiling. They are not clickable. */
export function SnapPlanes() {
  const showGround = usePlanner((s) => s.showGround)
  const showWall = usePlanner((s) => s.showWall)
  const showRoof = usePlanner((s) => s.showRoof)
  const ground = usePlanner((s) => s.ground)
  const roof = usePlanner((s) => s.roof)
  const slope = (roof.slopeDeg * Math.PI) / 180
  const sheet = sheetLength(roof.depth, roof)
  const pitch = (ground.pitchDeg * Math.PI) / 180
  const roll = (ground.rollDeg * Math.PI) / 180

  return (
    <group name="SnapPlanes">
      {showGround && (
        <group name="ReferenceGround" position={[ground.width / 2, 0, 0]} rotation={[pitch, 0, roll]}>
          <group name="GroundGuide" position={[0, 0.004, ground.depth / 2]} rotation={[-Math.PI / 2, 0, 0]}>
            <GuideFill width={ground.width} height={ground.depth} fill="#1f8f5a" edge="#0c5a32" opacity={0.28} />
          </group>
        </group>
      )}
      {showWall && (
        <group name="WallGuide" position={[ground.width / 2, roof.wallHeight / 2, 0]} userData={{ faceZ: 0 }}>
          <GuideFill width={ground.width} height={roof.wallHeight} fill="#2f74d0" edge="#123a78" opacity={0.35} behind />
        </group>
      )}
      {showRoof && (
        <group name="CeilingGuide" position={[ground.width / 2, roof.wallHeight, 0]} rotation={[-slope, 0, 0]} userData={{ width: roof.width, depth: roof.depth }}>
          <group position={[0, 0.02, sheet / 2]} rotation={[Math.PI / 2, 0, 0]}>
            <GuideFill width={roof.width} height={sheet} fill="#e39b2d" edge="#8a4e08" opacity={0.32} />
          </group>
        </group>
      )}
    </group>
  )
}

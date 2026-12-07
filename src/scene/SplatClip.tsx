import { useThree } from '@react-three/fiber'
import { SplatEdit, SplatEditRgbaBlendMode, SplatEditSdf, SplatEditSdfType } from '@sparkjsdev/spark'
import { useEffect, useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { floorSize } from '../planes'
import { usePlanner } from '../store'

const DEG = Math.PI / 180

/**
 * A box above the new floor. Spark hides splat points inside it so grass does
 * not grow through the tiles. The box uses the floor's position, size, and pitch.
 */
export function SplatClip() {
  const { scene } = useThree()
  const ground = usePlanner((s) => s.ground)
  const floor = usePlanner((s) => s.floor)
  const showFloor = usePlanner((s) => s.showFloor)
  const editRef = useRef<SplatEdit | null>(null)
  const frameRef = useRef<THREE.Group | null>(null)
  const sdfRef = useRef<SplatEditSdf | null>(null)

  useEffect(() => {
    const edit = new SplatEdit({
      name: 'FloorSplatClip',
      rgbaBlendMode: SplatEditRgbaBlendMode.MULTIPLY,
    })
    const frame = new THREE.Group()
    frame.name = 'FloorSplatClipFrame'
    const sdf = new SplatEditSdf({
      type: SplatEditSdfType.BOX,
      opacity: 0,
      color: new THREE.Color(0, 0, 0),
    })
    sdf.name = 'FloorSplatClipBox'
    edit.add(frame)
    frame.add(sdf)
    scene.add(edit)
    editRef.current = edit
    frameRef.current = frame
    sdfRef.current = sdf
    return () => {
      scene.remove(edit)
      editRef.current = null
      frameRef.current = null
      sdfRef.current = null
    }
  }, [scene])

  useLayoutEffect(() => {
    const edit = editRef.current
    const frame = frameRef.current
    const sdf = sdfRef.current
    if (!edit || !frame || !sdf) return
    const active = showFloor && floor.clipHeight > 0.001
    edit.visible = active
    if (!active) return
    const size = floorSize(ground, floor)
    const centerLocalX = size.x0 + size.width / 2 - ground.width / 2
    edit.position.set(ground.width / 2, 0, 0)
    edit.rotation.set(ground.pitchDeg * DEG, 0, ground.rollDeg * DEG)
    edit.scale.set(1, 1, 1)
    frame.position.set(0, floor.height, 0)
    frame.rotation.set(floor.pitchDeg * DEG, 0, 0)
    frame.scale.set(1, 1, 1)
    sdf.position.set(centerLocalX, floor.clipHeight / 2, size.depth / 2)
    sdf.rotation.set(0, 0, 0)
    sdf.scale.set(size.width / 2, Math.max(floor.clipHeight, 0.001) / 2, size.depth / 2)
    edit.updateMatrixWorld(true)
  }, [ground, floor, showFloor])

  if (!showFloor || floor.clipHeight <= 0.001) return null
  const size = floorSize(ground, floor)
  const centerLocalX = size.x0 + size.width / 2 - ground.width / 2
  return (
    <group name="SplatClipGuide" position={[ground.width / 2, 0, 0]} rotation={[ground.pitchDeg * DEG, 0, ground.rollDeg * DEG]}>
      <group position={[0, floor.height, 0]} rotation={[floor.pitchDeg * DEG, 0, 0]}>
        <mesh
          name="SplatClipZone"
          position={[centerLocalX, floor.clipHeight / 2, size.depth / 2]}
          userData={{ width: size.width, depth: size.depth, height: floor.clipHeight }}
          raycast={() => null}
        >
          <boxGeometry args={[size.width, floor.clipHeight, size.depth]} />
          <meshBasicMaterial color="#7d6b4a" transparent opacity={0.14} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

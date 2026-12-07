import { useThree } from '@react-three/fiber'
import { SplatEdit, SplatEditRgbaBlendMode, SplatEditSdf, SplatEditSdfType } from '@sparkjsdev/spark'
import { useEffect, useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { floorSize, type FloorSettings, type GroundSettings } from '../planes'
import { usePlanner } from '../store'

const DEG = Math.PI / 180

/**
 * How far under the floor, along its normal, the grass mask reaches.
 * The height control only sets the reach above the tiles. The footprint is the same.
 */
const CLIP_BELOW_M = 40

/**
 * Spark hides splat points inside a box on the new floor: the user-set height
 * above the tiles, and the column under the floor inside the same footprint.
 * The box uses the floor's position, size, and pitch.
 */
function placeClip(edit: SplatEdit, frame: THREE.Group, sdf: SplatEditSdf, ground: GroundSettings, floor: FloorSettings, showFloor: boolean) {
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
  const above = Math.max(floor.clipHeight, 0.001)
  const below = CLIP_BELOW_M
  sdf.position.set(centerLocalX, (above - below) / 2, size.depth / 2)
  sdf.rotation.set(0, 0, 0)
  sdf.scale.set(size.width / 2, (above + below) / 2, size.depth / 2)
  sdf.userData.aboveM = floor.clipHeight
  sdf.userData.belowM = below
  edit.updateMatrixWorld(true)
}

export function SplatClip() {
  const { scene } = useThree()
  const ground = usePlanner((s) => s.ground)
  const floor = usePlanner((s) => s.floor)
  const showFloor = usePlanner((s) => s.showFloor)
  const editRef = useRef<SplatEdit | null>(null)
  const frameRef = useRef<THREE.Group | null>(null)
  const sdfRef = useRef<SplatEditSdf | null>(null)
  const latest = useRef({ ground, floor, showFloor })
  latest.current = { ground, floor, showFloor }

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
    const current = latest.current
    placeClip(edit, frame, sdf, current.ground, current.floor, current.showFloor)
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
    placeClip(edit, frame, sdf, ground, floor, showFloor)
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

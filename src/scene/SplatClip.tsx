import { useThree } from '@react-three/fiber'
import { SplatEdit, SplatEditRgbaBlendMode, SplatEditSdf, SplatEditSdfType } from '@sparkjsdev/spark'
import { useEffect, useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { frontZonePlacement, sideZoneBox, tileCoverBoxes, type CoverBox } from '../floorShape'
import { type FloorSettings, type GroundSettings } from '../planes'
import { getState, usePlanner } from '../store'

const DEG = Math.PI / 180

/**
 * How far under the floor, along its normal, the grass mask reaches.
 * The height control only sets the reach above the tiles.
 */
const CLIP_BELOW_M = 40

type ClipBox = CoverBox & { name: string; kind: string }

/**
 * Spark hides splat points inside boxes on the tiles, the front strip, and the
 * left zone: the user-set height above each surface, and 40 m under it.
 * The boxes are not drawn, so furniture and models stay unmarked.
 */
function clipBoxes(ground: GroundSettings, floor: FloorSettings, showFloor: boolean): ClipBox[] {
  if (!showFloor || floor.clipHeight <= 0.001) return []
  const state = getState()
  const named = (boxes: CoverBox[], name: string, kind: string) => boxes.map((box) => ({ ...box, name, kind }))
  const tiles = named(tileCoverBoxes(ground, floor, state.floorNodes, state.floorOutlineEdited), 'FloorSplatClipBox', 'tiles')
  const placement = frontZonePlacement(ground, floor, state.frontZone, state.floorNodes, state.floorOutlineEdited)
  const strip: ClipBox[] = [
    {
      name: 'StripSplatClip',
      kind: 'strip',
      x: placement.x,
      z: placement.z,
      hx: placement.width / 2,
      hz: placement.depth / 2,
    },
  ]
  const sideBox = sideZoneBox(state.sideZone)
  const side: ClipBox[] = [
    {
      name: 'SideSplatClip',
      kind: 'side',
      x: sideBox.x,
      z: sideBox.z,
      hx: sideBox.width / 2,
      hz: sideBox.depth / 2,
    },
  ]
  return [...tiles, ...strip, ...side]
}

function placeClip(edit: SplatEdit, frame: THREE.Group, pool: SplatEditSdf[], ground: GroundSettings, floor: FloorSettings, showFloor: boolean) {
  const boxes = clipBoxes(ground, floor, showFloor)
  edit.visible = boxes.length > 0
  edit.position.set(ground.width / 2, 0, 0)
  edit.rotation.set(ground.pitchDeg * DEG, 0, ground.rollDeg * DEG)
  edit.scale.set(1, 1, 1)
  frame.position.set(0, floor.height, 0)
  frame.rotation.set(floor.pitchDeg * DEG, 0, 0)
  frame.scale.set(1, 1, 1)
  while (pool.length < boxes.length) {
    const sdf = new SplatEditSdf({
      type: SplatEditSdfType.BOX,
      opacity: 0,
      color: new THREE.Color(0, 0, 0),
    })
    frame.add(sdf)
    pool.push(sdf)
  }
  while (pool.length > boxes.length) {
    const extra = pool.pop()
    if (extra) frame.remove(extra)
  }
  const above = Math.max(floor.clipHeight, 0.001)
  const below = CLIP_BELOW_M
  const hy = (above + below) / 2
  const y = (above - below) / 2
  boxes.forEach((box, index) => {
    const sdf = pool[index]
    if (!sdf) return
    sdf.name = box.name
    sdf.position.set(box.x - ground.width / 2, y, box.z)
    sdf.scale.set(box.hx, hy, box.hz)
    sdf.userData.kind = box.kind
    sdf.userData.aboveM = floor.clipHeight
    sdf.userData.belowM = below
    sdf.userData.patioX = box.x
    sdf.userData.patioZ = box.z
    sdf.userData.hx = box.hx
    sdf.userData.hz = box.hz
  })
  edit.updateMatrixWorld(true)
}

export function SplatClip() {
  const { scene } = useThree()
  const ground = usePlanner((s) => s.ground)
  const floor = usePlanner((s) => s.floor)
  const showFloor = usePlanner((s) => s.showFloor)
  const floorNodes = usePlanner((s) => s.floorNodes)
  const floorOutlineEdited = usePlanner((s) => s.floorOutlineEdited)
  const frontZone = usePlanner((s) => s.frontZone)
  const sideZone = usePlanner((s) => s.sideZone)
  const editRef = useRef<SplatEdit | null>(null)
  const frameRef = useRef<THREE.Group | null>(null)
  const poolRef = useRef<SplatEditSdf[]>([])
  const latest = useRef({ ground, floor, showFloor })
  latest.current = { ground, floor, showFloor }

  useEffect(() => {
    const edit = new SplatEdit({
      name: 'FloorSplatClip',
      rgbaBlendMode: SplatEditRgbaBlendMode.MULTIPLY,
    })
    const frame = new THREE.Group()
    frame.name = 'FloorSplatClipFrame'
    edit.add(frame)
    scene.add(edit)
    editRef.current = edit
    frameRef.current = frame
    const current = latest.current
    placeClip(edit, frame, poolRef.current, current.ground, current.floor, current.showFloor)
    return () => {
      scene.remove(edit)
      editRef.current = null
      frameRef.current = null
      poolRef.current = []
    }
  }, [scene])

  useLayoutEffect(() => {
    const edit = editRef.current
    const frame = frameRef.current
    if (!edit || !frame) return
    placeClip(edit, frame, poolRef.current, ground, floor, showFloor)
  }, [ground, floor, showFloor, floorNodes, floorOutlineEdited, frontZone, sideZone])

  return null
}

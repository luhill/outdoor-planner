import { TransformControls } from '@react-three/drei'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { FinishSync, FurnitureModel } from '../furniture/models'
import { isCabinet } from '../furniture/spec'
import { floorToWorld, itemWorld, projectToPlane, worldPosition } from '../planes'
import { floorBasis, itemQuaternion, planeBasis, yawFromQuaternion } from './pose'
import { actions, getState, interactionState, snapAngle, usePlanner } from '../store'
import type { FurnitureItem } from '../types'

const WALL = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)

const raycaster = new THREE.Raycaster()
const ndc = new THREE.Vector2()
const hitPoint = new THREE.Vector3()

function dragPlane(item: FurnitureItem) {
  const { ground, roof, floor } = getState()
  if (item.plane === 'wall') return WALL
  if (item.plane === 'roof') {
    const normal = new THREE.Vector3(0, 1, 0).applyQuaternion(planeBasis('roof', ground, roof, floor))
    return new THREE.Plane().setFromNormalAndCoplanarPoint(normal, new THREE.Vector3(0, roof.wallHeight, 0))
  }
  const normal = new THREE.Vector3(0, 1, 0).applyQuaternion(floorBasis(ground, floor))
  const origin = floorToWorld(ground.width / 2, 0, ground, floor)
  return new THREE.Plane().setFromNormalAndCoplanarPoint(normal, new THREE.Vector3(origin[0], origin[1], origin[2]))
}

function pointerOnPlane(clientX: number, clientY: number, camera: THREE.Camera, el: HTMLElement, plane: THREE.Plane) {
  const rect = el.getBoundingClientRect()
  ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1
  ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(ndc, camera)
  return raycaster.ray.intersectPlane(plane, hitPoint)
}

function ItemShell({ item }: { item: FurnitureItem }) {
  const ref = useRef<THREE.Group>(null)
  const selected = usePlanner((s) => s.selectedId === item.id)
  const ground = usePlanner((s) => s.ground)
  const roof = usePlanner((s) => s.roof)
  const floor = usePlanner((s) => s.floor)

  useLayoutEffect(() => {
    const group = ref.current
    if (!group) return
    group.userData.itemId = item.id
    group.userData.pieceType = item.type
    group.traverse((obj) => obj.layers.enable(1))
  })

  useLayoutEffect(() => {
    const group = ref.current
    if (!group) return
    if (interactionState.gizmo && getState().selectedId === item.id) return
    const world = itemWorld(item, { ground, roof, floor })
    group.position.set(world[0], world[1], world[2])
    group.quaternion.copy(itemQuaternion(item.plane, item.rotationY, ground, roof, floor, item.type))
  }, [item, ground, roof, floor])

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (getState().view !== 'orbit') return
    e.stopPropagation()
    actions.select(item.id)
    if (getState().transformMode !== 'translate') return
    const point = e.ray.intersectPlane(dragPlane(item), hitPoint)
    if (!point) return
    const { ground, roof, floor } = getState()
    const world = itemWorld(item, { ground, roof, floor })
    interactionState.pending = {
      id: item.id,
      dx: world[0] - point.x,
      dy: world[1] - point.y,
      dz: world[2] - point.z,
      cx: e.nativeEvent.clientX,
      cy: e.nativeEvent.clientY,
    }
  }

  return (
    <group ref={ref} name={item.name} onPointerDown={onPointerDown}>
      <FurnitureModel type={item.type} modelUrl={item.modelUrl} plane={item.plane} />
      {selected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
          <ringGeometry args={[0.42, 0.5, 40]} />
          <meshBasicMaterial color="#1f6b52" side={THREE.DoubleSide} depthTest={false} />
        </mesh>
      )}
    </group>
  )
}

function AttachedGizmo({ item }: { item: FurnitureItem }) {
  const mode = usePlanner((s) => s.transformMode)
  const snap = usePlanner((s) => s.snap)
  const snapSize = usePlanner((s) => s.snapSize)
  const { scene } = useThree()
  const [target, setTarget] = useState<THREE.Object3D | null>(null)
  const dragStart = useRef(new THREE.Vector3())

  useLayoutEffect(() => {
    let found: THREE.Object3D | null = null
    scene.traverse((obj) => {
      if (obj.userData.itemId === item.id) found = obj
    })
    setTarget(found)
  }, [scene, item.id])

  if (!target) return null

  const showY = mode === 'rotate' || (mode === 'translate' && item.plane !== 'ground')
  const showZ = mode === 'translate' && item.plane !== 'wall'

  return (
    <TransformControls
      object={target}
      mode={mode}
      space={mode === 'rotate' ? 'local' : 'world'}
      size={0.8}
      showX={mode === 'translate'}
      showY={showY}
      showZ={showZ}
      translationSnap={snap && mode === 'translate' && !isCabinet(item.type) ? snapSize : undefined}
      rotationSnap={snap && mode === 'rotate' ? Math.PI / 12 : undefined}
      onMouseDown={() => {
        dragStart.current.copy(target.position)
        interactionState.gizmo = true
        interactionState.pending = null
        interactionState.meshDrag = null
        actions.setDragging(true)
      }}
      onObjectChange={() => {
        const { ground, roof, floor, snap: snapOn, snapSize: step } = getState()
        if (mode === 'rotate') {
          const yaw = snapAngle(yawFromQuaternion(target.quaternion, item.plane, ground, roof, floor, item.type))
          target.quaternion.copy(itemQuaternion(item.plane, yaw, ground, roof, floor, item.type))
          return
        }
        const yMoved = Math.abs(target.position.y - dragStart.current.y)
        const zMoved = Math.abs(target.position.z - dragStart.current.z)
        const prefer = item.plane === 'roof' && yMoved > zMoved + 1e-4 ? 'y' : 'z'
        const stored = projectToPlane(item.plane, item.type, [target.position.x, target.position.y, target.position.z], {
          snap: snapOn,
          snapSize: step,
          prefer,
          space: 'world',
          settings: { ground, roof, floor },
          yaw: item.rotationY,
        })
        const world = worldPosition(item.plane, stored, { ground, roof, floor }, item)
        target.position.set(world[0], world[1], world[2])
        target.quaternion.copy(itemQuaternion(item.plane, item.rotationY, ground, roof, floor, item.type))
      }}
      onMouseUp={() => {
        const { ground, roof, floor, snap: snapOn, snapSize: step, transformMode } = getState()
        const settings = { ground, roof, floor }
        const stored =
          transformMode === 'rotate'
            ? item.position
            : projectToPlane(item.plane, item.type, [target.position.x, target.position.y, target.position.z], {
                snap: snapOn,
                snapSize: step,
                space: 'world',
                settings,
                yaw: item.rotationY,
              })
        const yaw = snapAngle(yawFromQuaternion(target.quaternion, item.plane, ground, roof, floor, item.type))
        interactionState.gizmo = false
        actions.setDragging(false)
        actions.updateItem(item.id, { position: stored, rotationY: yaw })
      }}
    />
  )
}

export function Furniture() {
  const items = usePlanner((s) => s.items)
  const selectedId = usePlanner((s) => s.selectedId)
  const view = usePlanner((s) => s.view)
  const { camera, gl } = useThree()
  const selected = items.find((item) => item.id === selectedId) ?? null

  useEffect(() => {
    const el = gl.domElement
    const move = (event: PointerEvent) => {
      const pending = interactionState.pending
      if (pending && !interactionState.gizmo) {
        const dist = Math.hypot(event.clientX - pending.cx, event.clientY - pending.cy)
        if (dist > 4) {
          interactionState.meshDrag = { id: pending.id, dx: pending.dx, dy: pending.dy, dz: pending.dz }
          interactionState.pending = null
          actions.setDragging(true)
        }
      }
      const drag = interactionState.meshDrag
      if (!drag) return
      const current = getState().items.find((entry) => entry.id === drag.id)
      if (!current) return
      const hit = pointerOnPlane(event.clientX, event.clientY, camera, el, dragPlane(current))
      if (!hit) return
      const { snap, snapSize, ground, roof, floor } = getState()
      const stored = projectToPlane(
        current.plane,
        current.type,
        [hit.x + drag.dx, hit.y + drag.dy, hit.z + drag.dz],
        { snap, snapSize, space: 'world', settings: { ground, roof, floor }, yaw: current.rotationY },
      )
      if (
        Math.abs(current.position[0] - stored[0]) < 1e-4 &&
        Math.abs(current.position[1] - stored[1]) < 1e-4 &&
        Math.abs(current.position[2] - stored[2]) < 1e-4
      ) {
        return
      }
      actions.updateItem(drag.id, { position: stored })
    }
    const up = () => {
      interactionState.pending = null
      if (interactionState.meshDrag) {
        interactionState.meshDrag = null
        actions.setDragging(false)
      }
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
  }, [camera, gl])

  return (
    <group name="Furniture">
      <FinishSync />
      {items.map((item) => (
        <ItemShell key={item.id} item={item} />
      ))}
      {selected && view === 'orbit' && <AttachedGizmo key={selected.id} item={selected} />}
    </group>
  )
}

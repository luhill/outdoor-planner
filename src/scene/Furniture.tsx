import { TransformControls } from '@react-three/drei'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { FurnitureModel } from '../furniture/models'
import { projectToPlane } from '../planes'
import { actions, getState, interactionState, snapAngle, usePlanner } from '../store'
import type { FurnitureItem } from '../types'
import { INNER_SOFFIT_Y, ROOF_PITCH } from '../calib'

const GROUND = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
const WALL = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
const roofNormal = new THREE.Vector3(0, 1, -Math.tan(ROOF_PITCH)).normalize()
const ROOF = new THREE.Plane(roofNormal, -roofNormal.dot(new THREE.Vector3(0, INNER_SOFFIT_Y, 0)))

const raycaster = new THREE.Raycaster()
const ndc = new THREE.Vector2()
const hitPoint = new THREE.Vector3()

function dragPlane(item: FurnitureItem) {
  if (item.plane === 'wall') return WALL
  if (item.plane === 'roof') return ROOF
  return GROUND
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

  useLayoutEffect(() => {
    const group = ref.current
    if (!group) return
    group.userData.itemId = item.id
    group.traverse((obj) => obj.layers.enable(1))
  })

  useLayoutEffect(() => {
    const group = ref.current
    if (!group) return
    if (interactionState.gizmo && getState().selectedId === item.id) return
    group.position.set(item.position[0], item.position[1], item.position[2])
    group.rotation.set(0, item.rotationY, 0)
  }, [item])

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (getState().view !== 'orbit') return
    e.stopPropagation()
    actions.select(item.id)
    if (getState().transformMode !== 'translate') return
    const point = e.ray.intersectPlane(dragPlane(item), hitPoint)
    if (!point) return
    interactionState.pending = {
      id: item.id,
      dx: item.position[0] - point.x,
      dy: item.position[1] - point.y,
      dz: item.position[2] - point.z,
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
      space="world"
      size={0.8}
      showX={mode === 'translate'}
      showY={showY}
      showZ={showZ}
      translationSnap={snap && mode === 'translate' ? snapSize : undefined}
      rotationSnap={snap && mode === 'rotate' ? Math.PI / 12 : undefined}
      onMouseDown={() => {
        dragStart.current.copy(target.position)
        interactionState.gizmo = true
        interactionState.pending = null
        interactionState.meshDrag = null
        actions.setDragging(true)
      }}
      onObjectChange={() => {
        target.rotation.x = 0
        target.rotation.z = 0
        if (mode === 'rotate') {
          target.rotation.y = snapAngle(target.rotation.y)
          return
        }
        const yMoved = Math.abs(target.position.y - dragStart.current.y)
        const zMoved = Math.abs(target.position.z - dragStart.current.z)
        const prefer = item.plane === 'roof' && yMoved > zMoved + 1e-4 ? 'y' : 'z'
        const { snap: snapOn, snapSize: step } = getState()
        const [x, y, z] = projectToPlane(item.plane, item.type, [target.position.x, target.position.y, target.position.z], {
          snap: snapOn,
          snapSize: step,
          prefer,
        })
        target.position.set(x, y, z)
      }}
      onMouseUp={() => {
        interactionState.gizmo = false
        actions.setDragging(false)
        actions.updateItem(item.id, {
          position: [target.position.x, target.position.y, target.position.z],
          rotationY: snapAngle(target.rotation.y),
        })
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
      const { snap, snapSize } = getState()
      const [x, y, z] = projectToPlane(
        current.plane,
        current.type,
        [hit.x + drag.dx, hit.y + drag.dy, hit.z + drag.dz],
        { snap, snapSize },
      )
      if (
        Math.abs(current.position[0] - x) < 1e-4 &&
        Math.abs(current.position[1] - y) < 1e-4 &&
        Math.abs(current.position[2] - z) < 1e-4
      ) {
        return
      }
      actions.updateItem(drag.id, { position: [x, y, z] })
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
      {items.map((item) => (
        <ItemShell key={item.id} item={item} />
      ))}
      {selected && view === 'orbit' && <AttachedGizmo key={selected.id} item={selected} />}
    </group>
  )
}

import { TransformControls } from '@react-three/drei'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { FurnitureModel } from '../furniture/models'
import { actions, getState, interactionState, snapAngle, snapValue, usePlanner } from '../store'
import type { FurnitureItem } from '../types'

const GROUND = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
const raycaster = new THREE.Raycaster()
const ndc = new THREE.Vector2()
const hitPoint = new THREE.Vector3()

function groundPoint(clientX: number, clientY: number, camera: THREE.Camera, el: HTMLElement) {
  const rect = el.getBoundingClientRect()
  ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1
  ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(ndc, camera)
  return raycaster.ray.intersectPlane(GROUND, hitPoint)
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
    group.position.set(item.position[0], 0, item.position[2])
    group.rotation.set(0, item.rotationY, 0)
  }, [item])

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (getState().view !== 'orbit') return
    e.stopPropagation()
    actions.select(item.id)
    if (getState().transformMode !== 'translate') return
    const point = e.ray.intersectPlane(GROUND, hitPoint)
    if (!point) return
    interactionState.pending = {
      id: item.id,
      dx: item.position[0] - point.x,
      dz: item.position[2] - point.z,
      cx: e.nativeEvent.clientX,
      cy: e.nativeEvent.clientY,
    }
  }

  return (
    <group ref={ref} name={item.name} onPointerDown={onPointerDown}>
      <FurnitureModel type={item.type} modelUrl={item.modelUrl} />
      {selected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, 0]}>
          <ringGeometry args={[0.62, 0.7, 40]} />
          <meshBasicMaterial color="#1f6b52" side={THREE.DoubleSide} />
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

  useLayoutEffect(() => {
    let found: THREE.Object3D | null = null
    scene.traverse((obj) => {
      if (obj.userData.itemId === item.id) found = obj
    })
    setTarget(found)
  }, [scene, item.id])

  if (!target) return null

  return (
    <TransformControls
      object={target}
      mode={mode}
      space="world"
      size={0.8}
      showX={mode === 'translate'}
      showY={mode === 'rotate'}
      showZ={mode === 'translate'}
      translationSnap={snap && mode === 'translate' ? snapSize : undefined}
      rotationSnap={snap && mode === 'rotate' ? Math.PI / 12 : undefined}
      onMouseDown={() => {
        interactionState.gizmo = true
        interactionState.pending = null
        interactionState.meshDrag = null
        actions.setDragging(true)
      }}
      onObjectChange={() => {
        target.position.y = 0
        target.rotation.x = 0
        target.rotation.z = 0
        if (mode === 'rotate') target.rotation.y = snapAngle(target.rotation.y)
        if (mode === 'translate') {
          target.position.x = THREE.MathUtils.clamp(snapValue(target.position.x), -4, 24)
          target.position.z = THREE.MathUtils.clamp(snapValue(target.position.z), 0, 20)
        }
      }}
      onMouseUp={() => {
        interactionState.gizmo = false
        actions.setDragging(false)
        actions.updateItem(item.id, {
          position: [snapValue(target.position.x), 0, snapValue(target.position.z)],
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
          interactionState.meshDrag = { id: pending.id, dx: pending.dx, dz: pending.dz }
          interactionState.pending = null
          actions.setDragging(true)
        }
      }
      const drag = interactionState.meshDrag
      if (!drag) return
      const hit = groundPoint(event.clientX, event.clientY, camera, el)
      if (!hit) return
      const x = THREE.MathUtils.clamp(snapValue(hit.x + drag.dx), -4, 24)
      const z = THREE.MathUtils.clamp(snapValue(hit.z + drag.dz), 0, 20)
      const current = getState().items.find((entry) => entry.id === drag.id)
      if (current && Math.abs(current.position[0] - x) < 1e-4 && Math.abs(current.position[2] - z) < 1e-4) return
      actions.updateItem(drag.id, { position: [x, 0, z] })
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

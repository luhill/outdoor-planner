import { useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { floorToWorld, worldToFloor } from '../planes'
import { floorBasis } from './pose'
import { actions, getState, usePlanner } from '../store'

const raycaster = new THREE.Raycaster()
const ndc = new THREE.Vector2()
const hitPoint = new THREE.Vector3()

function floorDragPlane() {
  const { ground, floor } = getState()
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

export function FloorOutline({
  nodes,
  color,
  nodeName,
  lineName,
  groupName,
  onMove,
  selectedId,
  onSelect,
}: {
  nodes: { id: string; x: number; z: number }[]
  color: string
  nodeName: string
  lineName: string
  groupName: string
  onMove: (id: string, x: number, z: number) => void
  selectedId?: string | null
  onSelect?: (id: string) => void
}) {
  const ground = usePlanner((s) => s.ground)
  const { camera, gl } = useThree()
  const dragId = useRef<string | null>(null)
  const group = useRef<THREE.Group>(null)
  const moveRef = useRef(onMove)
  moveRef.current = onMove

  const outline = useMemo(() => {
    const geometry = new THREE.BufferGeometry()
    const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, toneMapped: false }))
    line.name = lineName
    line.raycast = () => {}
    line.renderOrder = 5
    return line
  }, [color, lineName])

  useLayoutEffect(() => {
    if (nodes.length === 0) return
    const points = nodes.map((node) => new THREE.Vector3(node.x - ground.width / 2, 0.04, node.z))
    const first = points[0]
    if (!first) return
    const next = new THREE.BufferGeometry().setFromPoints([...points, first])
    outline.geometry.dispose()
    outline.geometry = next
  }, [nodes, ground.width, outline])

  useLayoutEffect(() => {
    group.current?.traverse((obj) => {
      obj.layers.enable(1)
    })
    outline.layers.enable(1)
  })

  useEffect(() => {
    const move = (event: PointerEvent) => {
      const id = dragId.current
      if (!id) return
      const hit = pointerOnPlane(event.clientX, event.clientY, camera, gl.domElement, floorDragPlane())
      if (!hit) return
      const { ground: g, floor } = getState()
      const patio = worldToFloor([hit.x, hit.y, hit.z], g, floor)
      moveRef.current(id, patio.x, patio.z)
    }
    const up = () => {
      if (!dragId.current) return
      dragId.current = null
      actions.setDragging(false)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
  }, [camera, gl])

  if (nodes.length === 0) return null

  const onPointerDown = (event: ThreeEvent<PointerEvent>, id: string) => {
    event.stopPropagation()
    event.nativeEvent.stopPropagation()
    dragId.current = id
    onSelect?.(id)
    actions.setDragging(true)
  }

  return (
    <group ref={group} name={groupName}>
      <primitive object={outline} />
      {nodes.map((node) => (
        <mesh
          key={node.id}
          name={nodeName}
          position={[node.x - ground.width / 2, 0.08, node.z]}
          userData={{ nodeId: node.id, patioX: node.x, patioZ: node.z, selected: node.id === selectedId }}
          onUpdate={(mesh) => mesh.layers.enable(1)}
          onPointerDown={(event) => onPointerDown(event, node.id)}
        >
          <cylinderGeometry args={[node.id === selectedId ? 0.4 : 0.32, node.id === selectedId ? 0.4 : 0.32, 0.08, 20]} />
          <meshBasicMaterial color={node.id === selectedId ? '#f4d35e' : color} depthTest={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

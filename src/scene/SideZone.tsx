import { useEffect, useMemo } from 'react'
import { polygonGeometry, sideZoneShape } from '../floorShape'
import { usePlanner } from '../store'
import { useZoneMap } from './zoneTexture'

export function SideZone() {
  const ground = usePlanner((s) => s.ground)
  const floor = usePlanner((s) => s.floor)
  const side = usePlanner((s) => s.sideZone)
  const showFloor = usePlanner((s) => s.showFloor)
  const points = useMemo(
    () => (side.edited && side.nodes.length >= 3 ? side.nodes : sideZoneShape(ground, floor)),
    [side.edited, side.nodes, ground, floor],
  )
  const geometry = useMemo(() => {
    return polygonGeometry(
      points.map((point) => ({ x: point.x - ground.width / 2, z: point.z })),
      0.004,
    )
  }, [points, ground.width])
  useEffect(() => () => geometry.dispose(), [geometry])

  let minX = Infinity
  let maxX = -Infinity
  let minZ = Infinity
  let maxZ = -Infinity
  for (const point of points) {
    minX = Math.min(minX, point.x)
    maxX = Math.max(maxX, point.x)
    minZ = Math.min(minZ, point.z)
    maxZ = Math.max(maxZ, point.z)
  }
  const map = useZoneMap(side.texture, side.uploadUrl, Math.max(maxX - minX, 0.3), Math.max(maxZ - minZ, 0.3))
  if (!showFloor) return null

  return (
    <mesh
      name="SideZone"
      geometry={geometry}
      renderOrder={1}
      receiveShadow
      raycast={() => null}
      userData={{ edited: side.edited, texture: side.texture, minX, maxX, minZ, maxZ, points: points.length }}
    >
      <meshStandardMaterial map={map} roughness={0.94} metalness={0} polygonOffset polygonOffsetFactor={2} polygonOffsetUnits={2} />
    </mesh>
  )
}

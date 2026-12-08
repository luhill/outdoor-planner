import { useEffect, useMemo } from 'react'
import { polygonGeometry, sideZoneBox, sideZonePoints } from '../floorShape'
import { usePlanner } from '../store'
import { useZoneMap } from './zoneTexture'

export function SideZone() {
  const ground = usePlanner((s) => s.ground)
  const side = usePlanner((s) => s.sideZone)
  const showFloor = usePlanner((s) => s.showFloor)
  const points = useMemo(() => sideZonePoints(side), [side])
  const edited = side.edited && side.nodes.length >= 3
  const box = sideZoneBox(side)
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
  const spanX = Math.max(maxX - minX, 0.3)
  const spanZ = Math.max(maxZ - minZ, 0.3)
  const map = useZoneMap(side.texture, side.uploadUrl, edited ? spanX : box.width, edited ? spanZ : box.depth)
  const geometry = useMemo(() => {
    if (!edited) return null
    return polygonGeometry(
      points.map((point) => ({ x: point.x - ground.width / 2, z: point.z })),
      0.004,
    )
  }, [edited, points, ground.width])
  useEffect(() => () => geometry?.dispose(), [geometry])
  if (!showFloor) return null

  const userData = {
    x: box.x,
    z: box.z,
    width: box.width,
    depth: box.depth,
    minX,
    maxX,
    minZ,
    maxZ,
    edited,
    points: points.length,
    texture: side.texture,
  }
  const material = <meshStandardMaterial map={map} roughness={0.94} metalness={0} polygonOffset polygonOffsetFactor={2} polygonOffsetUnits={2} />
  if (edited && geometry) {
    return (
      <mesh name="SideZone" geometry={geometry} renderOrder={1} receiveShadow raycast={() => null} userData={userData}>
        {material}
      </mesh>
    )
  }
  return (
    <mesh
      name="SideZone"
      position={[box.x - ground.width / 2, 0.004, box.z]}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={1}
      receiveShadow
      raycast={() => null}
      userData={userData}
    >
      <planeGeometry args={[box.width, box.depth]} />
      {material}
    </mesh>
  )
}

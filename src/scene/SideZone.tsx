import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { polygonGeometry, sideZoneBox, sideZonePoints } from '../floorShape'
import { usePlanner } from '../store'
import { useZoneMaterial, ZoneMaterial } from './zoneTexture'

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
  const maps = useZoneMaterial(side.texture, side.uploadUrl, edited ? spanX : box.width, edited ? spanZ : box.depth, edited ? 'metres' : 'plane')
  const geometry = useMemo(() => {
    if (!edited) return null
    return polygonGeometry(
      points.map((point) => ({ x: point.x - ground.width / 2, z: point.z })),
      0.004,
    )
  }, [edited, points, ground.width])
  const plane = useMemo(() => {
    const geo = new THREE.PlaneGeometry(Math.max(box.width, 0.05), Math.max(box.depth, 0.05))
    geo.computeTangents()
    return geo
  }, [box.width, box.depth])
  useEffect(() => () => geometry?.dispose(), [geometry])
  useEffect(() => () => plane.dispose(), [plane])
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
  const material = <ZoneMaterial maps={maps} fallbackRoughness={0.94} polygonOffsetFactor={2} polygonOffsetUnits={2} />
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
      geometry={plane}
      renderOrder={1}
      receiveShadow
      raycast={() => null}
      userData={userData}
    >
      {material}
    </mesh>
  )
}

import { sideZoneBox } from '../floorShape'
import { usePlanner } from '../store'
import { useZoneMap } from './zoneTexture'

export function SideZone() {
  const ground = usePlanner((s) => s.ground)
  const side = usePlanner((s) => s.sideZone)
  const showFloor = usePlanner((s) => s.showFloor)
  const box = sideZoneBox(side)
  const map = useZoneMap(box.texture, box.uploadUrl, box.width, box.depth)
  if (!showFloor) return null
  return (
    <mesh
      name="SideZone"
      position={[box.x - ground.width / 2, 0.004, box.z]}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={1}
      receiveShadow
      raycast={() => null}
      userData={{
        x: box.x,
        z: box.z,
        width: box.width,
        depth: box.depth,
        minX: box.minX,
        maxX: box.maxX,
        minZ: box.minZ,
        maxZ: box.maxZ,
        texture: box.texture,
      }}
    >
      <planeGeometry args={[box.width, box.depth]} />
      <meshStandardMaterial map={map} roughness={0.94} metalness={0} polygonOffset polygonOffsetFactor={2} polygonOffsetUnits={2} />
    </mesh>
  )
}

import { frontZonePlacement } from '../floorShape'
import { usePlanner } from '../store'
import { useZoneMap } from './zoneTexture'

export function FrontStrip() {
  const ground = usePlanner((s) => s.ground)
  const floor = usePlanner((s) => s.floor)
  const zone = usePlanner((s) => s.frontZone)
  const nodes = usePlanner((s) => s.floorNodes)
  const outlineEdited = usePlanner((s) => s.floorOutlineEdited)
  const showFloor = usePlanner((s) => s.showFloor)
  const placement = frontZonePlacement(ground, floor, zone, nodes, outlineEdited)
  const map = useZoneMap(placement.texture, placement.uploadUrl, placement.width, placement.depth)
  if (!showFloor) return null
  const localX = placement.x - ground.width / 2
  return (
    <mesh
      name="FrontStrip"
      position={[localX, 0.018, placement.z]}
      rotation={[-Math.PI / 2, 0, 0]}
      userData={{
        x: placement.x,
        z: placement.z,
        width: placement.width,
        depth: placement.depth,
        leftX: placement.leftX,
        rightX: placement.rightX,
        innerZ: placement.innerZ,
        outerZ: placement.outerZ,
        texture: placement.texture,
        edited: zone.edited,
      }}
      receiveShadow
      raycast={() => null}
    >
      <planeGeometry args={[placement.width, placement.depth]} />
      <meshStandardMaterial map={map} roughness={0.92} metalness={0} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
    </mesh>
  )
}

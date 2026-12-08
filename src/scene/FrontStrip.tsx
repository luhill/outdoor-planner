import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { frontZonePlacement } from '../floorShape'
import { usePlanner } from '../store'
import { useZoneMaterial, ZoneMaterial } from './zoneTexture'

export function FrontStrip() {
  const ground = usePlanner((s) => s.ground)
  const floor = usePlanner((s) => s.floor)
  const zone = usePlanner((s) => s.frontZone)
  const nodes = usePlanner((s) => s.floorNodes)
  const outlineEdited = usePlanner((s) => s.floorOutlineEdited)
  const showFloor = usePlanner((s) => s.showFloor)
  const placement = frontZonePlacement(ground, floor, zone, nodes, outlineEdited)
  const maps = useZoneMaterial(placement.texture, placement.uploadUrl, placement.width, placement.depth, 'plane')
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(Math.max(placement.width, 0.05), Math.max(placement.depth, 0.05))
    geo.computeTangents()
    return geo
  }, [placement.width, placement.depth])
  useEffect(() => () => geometry.dispose(), [geometry])
  if (!showFloor) return null
  const localX = placement.x - ground.width / 2
  return (
    <mesh
      name="FrontStrip"
      position={[localX, 0.018, placement.z]}
      rotation={[-Math.PI / 2, 0, 0]}
      geometry={geometry}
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
      <ZoneMaterial maps={maps} fallbackRoughness={0.92} polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
    </mesh>
  )
}

import { useMemo } from 'react'
import * as THREE from 'three'
import aerialUrl from '../../reference-images/arielview.png'
import { aerialPlacement, PERGOLA_DEPTH, PERGOLA_WIDTH } from '../calib'
import { usePlanner } from '../store'
import { grassTexture, paverTexture } from '../textures'

export function Ground() {
  const showOverlay = usePlanner((s) => s.showOverlay)
  const overlayOpacity = usePlanner((s) => s.overlayOpacity)
  const showGrid = usePlanner((s) => s.showGrid)
  const pavers = useMemo(() => paverTexture(), [])
  const grass = useMemo(() => grassTexture(), [])
  const aerial = useMemo(() => {
    const tex = new THREE.TextureLoader().load(aerialUrl)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    return tex
  }, [])
  const place = useMemo(() => aerialPlacement(), [])

  return (
    <group name="Ground">
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[10, 0, 8]} receiveShadow>
        <planeGeometry args={[48, 36]} />
        <meshStandardMaterial map={grass} color="#67a04a" roughness={0.95} />
      </mesh>

      <mesh position={[PERGOLA_WIDTH / 2, 0.025, PERGOLA_DEPTH / 2]} receiveShadow>
        <boxGeometry args={[PERGOLA_WIDTH, 0.05, PERGOLA_DEPTH]} />
        <meshStandardMaterial map={pavers} color="#8a7064" roughness={0.9} />
      </mesh>

      {showOverlay && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[place.cx, 0.045, place.cz]} receiveShadow>
          <planeGeometry args={[place.planeW, place.planeD]} />
          <meshStandardMaterial
            map={aerial}
            transparent={overlayOpacity < 0.999}
            opacity={overlayOpacity}
            roughness={1}
            metalness={0}
            polygonOffset
            polygonOffsetFactor={-1}
          />
        </mesh>
      )}

      {showGrid && <gridHelper args={[40, 40, '#5c564c', '#ddd6cc']} position={[8, 0.05, 8]} />}
    </group>
  )
}

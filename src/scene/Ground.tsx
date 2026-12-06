import { useMemo } from 'react'
import { usePlanner } from '../store'
import { grassTexture } from '../textures'
import { TileFloor } from './TileFloor'

export function Ground() {
  const showGrid = usePlanner((s) => s.showGrid)
  const hasSplat = usePlanner((s) => s.splatUpload != null || s.splatFile != null)
  const grass = useMemo(() => grassTexture(), [])

  return (
    <group name="Ground">
      {!hasSplat && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[10, 0, 8]} receiveShadow>
          <planeGeometry args={[48, 36]} />
          <meshStandardMaterial map={grass} color="#67a04a" roughness={0.95} />
        </mesh>
      )}

      <TileFloor />

      {showGrid && <gridHelper args={[40, 40, '#5c564c', '#ddd6cc']} position={[8, 0.05, 8]} />}
    </group>
  )
}

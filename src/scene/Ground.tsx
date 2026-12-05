import { useMemo } from 'react'
import { PERGOLA_DEPTH, PERGOLA_WIDTH } from '../calib'
import { usePlanner } from '../store'
import { grassTexture, paverTexture } from '../textures'

export function Ground() {
  const showGrid = usePlanner((s) => s.showGrid)
  const hasSplat = usePlanner((s) => s.splatUpload != null || s.splatFile != null)
  const pavers = useMemo(() => paverTexture(), [])
  const grass = useMemo(() => grassTexture(), [])

  return (
    <group name="Ground">
      {!hasSplat && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[10, 0, 8]} receiveShadow>
          <planeGeometry args={[48, 36]} />
          <meshStandardMaterial map={grass} color="#67a04a" roughness={0.95} />
        </mesh>
      )}

      <mesh position={[PERGOLA_WIDTH / 2, 0.025, PERGOLA_DEPTH / 2]} receiveShadow>
        <boxGeometry args={[PERGOLA_WIDTH, 0.05, PERGOLA_DEPTH]} />
        <meshStandardMaterial map={pavers} color="#8a7064" roughness={0.9} />
      </mesh>

      {showGrid && <gridHelper args={[40, 40, '#5c564c', '#ddd6cc']} position={[8, 0.05, 8]} />}
    </group>
  )
}

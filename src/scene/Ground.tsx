import { usePlanner } from '../store'
import { TileFloor } from './TileFloor'

export function Ground() {
  const showGrid = usePlanner((s) => s.showGrid)

  return (
    <group name="Ground">
      <TileFloor />
      {showGrid && <gridHelper args={[40, 40, '#5c564c', '#ddd6cc']} position={[8, 0.05, 8]} />}
    </group>
  )
}

import { useMemo } from 'react'
import { brickTexture, reedTexture } from '../textures'

function Palm({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 2.4, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.16, 4.8, 7]} />
        <meshStandardMaterial color="#6d5436" roughness={0.95} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[0, 4.7, 0]} rotation={[1.05, (i / 7) * Math.PI * 2, 0]} castShadow>
          <boxGeometry args={[0.12, 0.025, 1.7]} />
          <meshStandardMaterial color="#2f6a34" roughness={0.8} />
        </mesh>
      ))}
    </group>
  )
}

/** Pool, lawn path, timber arbour, and fences. Sizes are estimated from a cropped aerial. */
export function Site() {
  const reeds = useMemo(() => reedTexture(), [])
  const bricks = useMemo(() => brickTexture(), [])

  return (
    <group name="SiteContext">
      <mesh position={[14.2, 0.03, 10.4]} receiveShadow>
        <boxGeometry args={[9.2, 0.06, 7.2]} />
        <meshStandardMaterial color="#e4d3b0" roughness={0.85} />
      </mesh>
      <mesh position={[14.2, 0.08, 10.5]} receiveShadow>
        <boxGeometry args={[7.9, 0.08, 5.8]} />
        <meshStandardMaterial color="#0a4c9e" roughness={0.12} metalness={0.08} />
      </mesh>
      <mesh position={[14.2, 0.1, 10.5]}>
        <boxGeometry args={[7.5, 0.02, 5.4]} />
        <meshStandardMaterial color="#1664d0" roughness={0.08} metalness={0.15} />
      </mesh>

      {[-3.6, -1.8, 0, 1.8, 3.6].map((dx) => (
        <mesh key={`fl${dx}`} position={[14.2 + dx, 0.62, 7.35]} castShadow>
          <boxGeometry args={[0.05, 1.15, 0.05]} />
          <meshStandardMaterial color="#1a1a1a" metalness={0.4} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[14.2, 0.7, 7.35]}>
        <boxGeometry args={[7.6, 1.0, 0.02]} />
        <meshStandardMaterial color="#d5e4ea" transparent opacity={0.18} roughness={0.05} />
      </mesh>
      {[-2.6, -1.3, 0, 1.3, 2.6].map((dz) => (
        <mesh key={`fs${dz}`} position={[18.55, 0.62, 10.5 + dz]} castShadow>
          <boxGeometry args={[0.05, 1.15, 0.05]} />
          <meshStandardMaterial color="#1a1a1a" metalness={0.4} roughness={0.4} />
        </mesh>
      ))}

      {[5.45, 6.15, 6.85, 7.55].map((z) => (
        <mesh key={z} position={[8.3, 0.03, z]} receiveShadow>
          <boxGeometry args={[0.45, 0.04, 0.45]} />
          <meshStandardMaterial color="#d5d2cb" roughness={0.85} />
        </mesh>
      ))}

      <group position={[9.6, 0, 7.3]} name="TimberArbour">
        {[
          [0, 0],
          [1.8, 0],
          [0, 1.6],
          [1.8, 1.6],
        ].map(([x, z]) => (
          <mesh key={`${x}-${z}`} position={[x, 1.15, z]} castShadow>
            <boxGeometry args={[0.12, 2.3, 0.12]} />
            <meshStandardMaterial color="#8a623c" roughness={0.8} />
          </mesh>
        ))}
        <mesh position={[0.9, 2.35, 0]} castShadow>
          <boxGeometry args={[2.1, 0.1, 0.1]} />
          <meshStandardMaterial color="#6e4e30" roughness={0.75} />
        </mesh>
        <mesh position={[0.9, 2.35, 1.6]} castShadow>
          <boxGeometry args={[2.1, 0.1, 0.1]} />
          <meshStandardMaterial color="#6e4e30" roughness={0.75} />
        </mesh>
        <mesh position={[0, 2.35, 0.8]} castShadow>
          <boxGeometry args={[0.1, 0.08, 1.8]} />
          <meshStandardMaterial color="#6e4e30" roughness={0.75} />
        </mesh>
        <mesh position={[1.8, 2.35, 0.8]} castShadow>
          <boxGeometry args={[0.1, 0.08, 1.8]} />
          <meshStandardMaterial color="#6e4e30" roughness={0.75} />
        </mesh>
      </group>

      <mesh position={[14.5, 0.9, 14.6]} receiveShadow>
        <boxGeometry args={[10, 1.8, 0.08]} />
        <meshStandardMaterial map={reeds} roughness={0.95} />
      </mesh>
      <mesh position={[-3.2, 0.9, 6]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[14, 1.8, 0.06]} />
        <meshStandardMaterial color="#3c4244" roughness={0.7} metalness={0.25} />
      </mesh>

      <Palm position={[19.2, 0, 8.2]} />
      <Palm position={[20.4, 0, 11.5]} />
      <Palm position={[18.6, 0, 14.2]} />
      <Palm position={[12.4, 0, 15.2]} />

      <mesh position={[17.4, 0.35, 5.4]} castShadow>
        <boxGeometry args={[0.7, 0.7, 0.7]} />
        <meshStandardMaterial map={bricks} roughness={0.9} />
      </mesh>
    </group>
  )
}

/** Image slots on the patio tile. `map` is the base color. */
export const TILE_MAP_KINDS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'displacementMap'] as const

export type TileMapKind = (typeof TILE_MAP_KINDS)[number]

export const TILE_MAP_LABEL: Record<TileMapKind, string> = {
  map: 'Base color',
  normalMap: 'Normal',
  roughnessMap: 'Roughness',
  metalnessMap: 'Metalness',
  aoMap: 'AO',
  displacementMap: 'Height',
}

export const TILE_IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp'

const TOKEN = '(?:^|[^a-z0-9])'
const END = '(?:[^a-z0-9]|$)'

/** First match wins. Height is checked before normal so a displacement file is not read as a bump. */
const PATTERNS: { kind: TileMapKind; re: RegExp }[] = [
  { kind: 'displacementMap', re: new RegExp(`${TOKEN}(?:displacement|displace|height|disp)${END}`, 'i') },
  { kind: 'normalMap', re: new RegExp(`${TOKEN}(?:normal|opengl|normalgl|nrm|nor)${END}`, 'i') },
  { kind: 'roughnessMap', re: new RegExp(`${TOKEN}(?:roughness|rough|rgh)${END}`, 'i') },
  { kind: 'metalnessMap', re: new RegExp(`${TOKEN}(?:metalness|metallic|metal)${END}`, 'i') },
  { kind: 'aoMap', re: new RegExp(`${TOKEN}(?:ambientocclusion|occlusion|ao|occ)${END}`, 'i') },
  { kind: 'map', re: new RegExp(`${TOKEN}(?:albedo|basecolor|base_color|diffuse|color|col|diff)${END}`, 'i') },
]

export function classifyTileMap(filename: string): TileMapKind | null {
  const stem = filename.replace(/\.[^.]+$/, '').replace(/[\s-]+/g, '_')
  for (const { kind, re } of PATTERNS) {
    if (re.test(stem)) return kind
  }
  return null
}

/** DirectX normals point the opposite way on Y. OpenGL is the default. */
export function normalIsDirectX(filename: string) {
  return new RegExp(`${TOKEN}(?:directx|normaldx|dx)${END}`, 'i').test(filename.replace(/\.[^.]+$/, ''))
}

export function isTileImage(file: File) {
  const name = file.name.toLowerCase()
  return file.type.startsWith('image/') || /\.(png|jpe?g|webp)$/.test(name)
}

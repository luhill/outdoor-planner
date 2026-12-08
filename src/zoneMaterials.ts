/** Photo materials for the front strip and the left zone. Tile size is the real-world repeat, in metres. */

export type ZoneTextureId = 'grass' | 'turf' | 'cobble' | 'granite'

export type ZoneMaterial = {
  label: string
  /** Physical width and height of one seamless repeat. */
  tile: { x: number; y: number }
  color: string
  normal: string
  roughness: string
}

/**
 * CC0 scans, kept as 1024 px JPEGs.
 * Grass is ambientCG Grass001 (published 1.40 m).
 * Fake turf is ambientCG Grass005, a short even lawn; that scan publishes no size, so the repeat is 1 m.
 * River cobble is Poly Haven "Ganges River Pebbles" (2.16 m).
 * Crushed granite is ambientCG Gravel001. The scan is 1024×728, so the repeat keeps that shape at about 1 m across.
 * Gravel001 has no roughness map; the one here is generated from its height, kept in the rough range.
 */
export const ZONE_MATERIALS: Record<ZoneTextureId, ZoneMaterial> = {
  grass: {
    label: 'Grass',
    tile: { x: 1.4, y: 1.4 },
    color: '/textures/zones/grass/color.jpg',
    normal: '/textures/zones/grass/normal.jpg',
    roughness: '/textures/zones/grass/roughness.jpg',
  },
  turf: {
    label: 'Fake turf',
    tile: { x: 1, y: 1 },
    color: '/textures/zones/turf/color.jpg',
    normal: '/textures/zones/turf/normal.jpg',
    roughness: '/textures/zones/turf/roughness.jpg',
  },
  cobble: {
    label: 'River cobble',
    tile: { x: 2.16, y: 2.16 },
    color: '/textures/zones/cobble/color.jpg',
    normal: '/textures/zones/cobble/normal.jpg',
    roughness: '/textures/zones/cobble/roughness.jpg',
  },
  granite: {
    label: 'Crushed granite',
    tile: { x: 1.024, y: 0.728 },
    color: '/textures/zones/granite/color.jpg',
    normal: '/textures/zones/granite/normal.jpg',
    roughness: '/textures/zones/granite/roughness.jpg',
  },
}

export const ZONE_TEXTURE_IDS = Object.keys(ZONE_MATERIALS) as ZoneTextureId[]

/** An uploaded photo repeats every 60 cm, the same pitch as the patio tiles. */
export const UPLOAD_TILE_M = 0.6

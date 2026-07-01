import * as THREE from 'three'

// --- Utility: lat/lon to 3D point on unit sphere ---
export function latLonToVec3(lat: number, lon: number, radius = 1): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180)
  const theta = (lon + 180) * (Math.PI / 180)
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  )
}

// --- Platform coordinates ---
export const PLATFORM_COORDS: Record<string, [number, number]> = {
  reddit:      [37, -95],
  twitter:     [40, -74],
  discord:     [48,   2],
  hackernews:  [37, -122],
  tiktok:      [22,  114],
  youtube:     [37, -122],
  default:     [51,   0],
}

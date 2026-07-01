import { describe, it, expect } from 'vitest'
import { latLonToVec3, PLATFORM_COORDS } from './globeUtils'
import * as THREE from 'three'

describe('3D Globe Utilities', () => {
  it('should map coordinates to 3D unit sphere space accurately', () => {
    // Equator/prime meridian mapping (lat=0, lon=0)
    const vec = latLonToVec3(0, 0, 1)
    expect(vec).toBeInstanceOf(THREE.Vector3)
    
    // We expect coordinates mapping to fall inside the boundaries of a unit sphere
    expect(Math.abs(vec.length() - 1)).toBeLessThan(0.0001)
  })

  it('should contain coordinates mappings for expected platforms', () => {
    expect(PLATFORM_COORDS.twitter).toEqual([40, -74])
    expect(PLATFORM_COORDS.reddit).toEqual([37, -95])
    expect(PLATFORM_COORDS.discord).toEqual([48, 2])
  })

  it('should apply radius multiplier correctly', () => {
    const vec = latLonToVec3(45, 45, 5)
    expect(Math.abs(vec.length() - 5)).toBeLessThan(0.0001)
  })
})

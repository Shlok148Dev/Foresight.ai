'use client'

import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Html } from '@react-three/drei'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import { useRef, useMemo, useState, useEffect, Suspense } from 'react'
import * as THREE from 'three'
import { useTrendStore } from '@/store/trends'

// --- Utility: lat/lon to 3D point on unit sphere ---
function latLonToVec3(lat: number, lon: number, radius = 1): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180)
  const theta = (lon + 180) * (Math.PI / 180)
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  )
}

// --- Platform coordinates ---
const PLATFORM_COORDS: Record<string, [number, number]> = {
  reddit:      [37, -95],
  twitter:     [40, -74],
  discord:     [48,   2],
  hackernews:  [37, -122],
  tiktok:      [22,  114],
  youtube:     [37, -122],
  default:     [51,   0],
}

// --- Globe mesh with custom shader ---
function GlobeMesh() {
  const meshRef = useRef<THREE.Mesh>(null)

  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec2 vUv;
      varying vec3 vPosition;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vUv = uv;
        vPosition = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vNormal;
      varying vec2 vUv;
      varying vec3 vPosition;
      uniform float uTime;

      void main() {
        vec3 baseColor = vec3(0.02, 0.02, 0.1);

        // Grid lines
        float gridX = abs(sin(vUv.x * 80.0));
        float gridY = abs(sin(vUv.y * 40.0));
        float grid  = max(
          step(0.97, gridX),
          step(0.97, gridY)
        ) * 0.06;

        // Fresnel glow on edges
        vec3 viewDir = normalize(cameraPosition - vPosition);
        float fresnel = pow(1.0 - max(dot(vNormal, viewDir), 0.0), 3.0);
        vec3 glowColor = vec3(0.39, 0.4, 0.945);

        vec3 col = baseColor
          + grid * glowColor
          + fresnel * glowColor * 0.6;

        gl_FragColor = vec4(col, 0.95);
      }
    `,
    transparent: true,
    side: THREE.FrontSide,
  }), [])

  useFrame(({ clock }) => {
    if (material.uniforms.uTime)
      material.uniforms.uTime.value = clock.elapsedTime
  })

  const selectTrend = useTrendStore(s => s.selectTrend)

  return (
    <mesh 
      ref={meshRef} 
      material={material}
      onClick={(e) => {
        e.stopPropagation()
        selectTrend(null)
      }}
    >
      <sphereGeometry args={[1, 64, 64]} />
    </mesh>
  )
}

// --- Atmosphere ---
function Atmosphere() {
  return (
    <mesh scale={[1.05, 1.05, 1.05]}>
      <sphereGeometry args={[1, 32, 32]} />
      <meshBasicMaterial
        color="#6366f1"
        transparent
        opacity={0.04}
        side={THREE.BackSide}
      />
    </mesh>
  )
}

// --- Platform Colors mapping for premium community themes ---
const PLATFORM_COLORS: Record<string, string> = {
  reddit: '#ff4500',      // Red-Orange
  twitter: '#1da1f2',     // Cyan
  discord: '#5865f2',     // Blurple
  hackernews: '#ff6600',  // Orange
  tiktok: '#ff0050',      // Hot Pink
  youtube: '#ff0000',     // Red
  default: '#6366f1',     // Indigo
}

// --- Deterministic hash offset helper to cluster sub-communities around base platform coordinates ---
function getDeterministicOffset(id: string): [number, number] {
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash)
  }
  const latOffset = ((hash & 0xFF) / 255) * 8 - 4
  const lonOffset = (((hash >> 8) & 0xFF) / 255) * 8 - 4
  return [latOffset, lonOffset]
}

// --- Animated/Pulsing Critical Path Edge or standard edge ---
function PropagationEdge({ p1, p2, isCritical }: { p1: THREE.Vector3; p2: THREE.Vector3; isCritical: boolean }) {
  const lineRef = useRef<THREE.Line>(null)
  
  const points = useMemo(() => {
    const mid = p1.clone().add(p2).normalize()
    const dist = p1.distanceTo(p2)
    const elevation = 1.01 + dist * 0.18
    mid.multiplyScalar(elevation)
    const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2)
    return curve.getPoints(20)
  }, [p1, p2])

  useFrame(({ clock }) => {
    if (!lineRef.current) return
    const mat = lineRef.current.material as THREE.LineBasicMaterial
    if (isCritical) {
      const t = clock.elapsedTime
      mat.opacity = 0.5 + Math.sin(t * 6) * 0.3
    }
  })

  return (
    <line ref={lineRef}>
      <bufferGeometry>
        <float32BufferAttribute
          attach="attributes-position"
          args={[new Float32Array(points.flatMap(p => [p.x, p.y, p.z])), 3]}
          count={points.length}
        />
      </bufferGeometry>
      <lineBasicMaterial
        color={isCritical ? '#fbbf24' : '#4f46e5'}
        transparent
        opacity={isCritical ? 0.8 : 0.15}
        depthWrite={false}
      />
    </line>
  )
}

// --- Individual Sub-community Node with GraphSAGE influence glow ---
function PropagationNode({ position, node, index }: any) {
  const meshRef = useRef<THREE.Mesh>(null)
  const [hovered, setHovered] = useState(false)

  useFrame(({ clock }) => {
    if (!meshRef.current) return
    const t = clock.elapsedTime
    const pulseSpeed = 1.5 + (node.influence || 0.5) * 2
    const pulse = 1 + Math.sin(t * pulseSpeed + index) * 0.15
    const target = hovered ? 1.8 : pulse
    meshRef.current.scale.setScalar(
      THREE.MathUtils.lerp(
        meshRef.current.scale.x, target, 0.1
      )
    )
  })

  const baseSize = 0.008 + ((node.volume || 1) / 100) * 0.015
  const color = PLATFORM_COLORS[node.platform] || PLATFORM_COLORS.default

  return (
    <mesh
      ref={meshRef}
      position={position}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      <sphereGeometry args={[baseSize, 16, 16]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={hovered ? 2.5 : 0.6 + (node.influence || 0.5) * 1.4}
        transparent
        opacity={0.9}
      />
      {hovered && (
        <Html distanceFactor={8} center>
          <div style={{
            background: 'rgba(5,5,10,0.95)',
            border: `1px solid ${color}`,
            boxShadow: `0 0 10px ${color}40`,
            borderRadius: 8,
            padding: '8px 12px',
            color: '#f8fafc',
            fontSize: 11,
            fontFamily: 'monospace',
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
            zIndex: 100,
          }}>
            <div style={{ fontWeight: 700, color: '#f8fafc', textTransform: 'uppercase' }}>
              {node.id.replace('_', ' ')}
            </div>
            <div style={{ color: '#94a3b8', marginTop: 4 }}>
              Platform: <span style={{ color: color }}>{node.platform}</span>
            </div>
            <div style={{ color: '#94a3b8' }}>
              Volume: <span style={{ color: '#f8fafc' }}>{node.volume}</span>
            </div>
            <div style={{ color: '#f59e0b', fontWeight: 600 }}>
              GNN Influence: {node.influence}
            </div>
          </div>
        </Html>
      )}
    </mesh>
  )
}

// --- Propagation Graph Component rendering GNN results ---
function PropagationGraph() {
  const trends = useTrendStore(s => s.trends)
  const selectedTrendId = useTrendStore(s => s.selectedTrendId)
  
  const selectedTrend = useMemo(() => {
    return trends.find(t => t.id === selectedTrendId)
  }, [trends, selectedTrendId])

  if (!selectedTrend || !selectedTrend.propagationData) return null

  const { nodes, edges } = selectedTrend.propagationData
  const nodePositions = new Map<string, THREE.Vector3>()

  const nodesRender = nodes.map((node, i) => {
    const platform = node.platform || 'default'
    const baseCoords = PLATFORM_COORDS[platform] || PLATFORM_COORDS.default
    const [latOffset, lonOffset] = getDeterministicOffset(node.id)
    const lat = baseCoords[0] + latOffset
    const lon = baseCoords[1] + lonOffset
    const pos = latLonToVec3(lat, lon, 1.02)
    nodePositions.set(node.id, pos)
    
    return (
      <PropagationNode
        key={node.id}
        position={pos}
        node={node}
        index={i}
      />
    )
  })

  const edgesRender = edges.map((edge, i) => {
    const p1 = nodePositions.get(edge.source)
    const p2 = nodePositions.get(edge.target)
    if (!p1 || !p2) return null
    return (
      <PropagationEdge
        key={`${edge.source}-${edge.target}-${i}`}
        p1={p1}
        p2={p2}
        isCritical={!!edge.is_critical}
      />
    )
  })

  return (
    <>
      {edgesRender}
      {nodesRender}
    </>
  )
}

function TrendNode({ position, color, size, trend, index }: any) {
  const meshRef = useRef<THREE.Mesh>(null)
  const [hovered, setHovered] = useState(false)
  const selectTrend = useTrendStore(s => s.selectTrend)

  useFrame(({ clock }) => {
    if (!meshRef.current) return
    const t = clock.elapsedTime
    const pulse = 1 + Math.sin(t * 2 + index) * 0.25
    const target = hovered ? 2.2 : pulse
    meshRef.current.scale.setScalar(
      THREE.MathUtils.lerp(
        meshRef.current.scale.x, target, 0.1
      )
    )
  })

  return (
    <mesh
      ref={meshRef}
      position={position}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
      onClick={() => selectTrend(trend.id)}
    >
      <sphereGeometry args={[size, 16, 16]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={hovered ? 2 : 0.8}
        transparent
        opacity={0.9}
      />
      {hovered && (
        <Html distanceFactor={8} center>
          <div style={{
            background: 'rgba(12,12,20,0.95)',
            border: '1px solid rgba(99,102,241,0.4)',
            borderRadius: 8,
            padding: '8px 12px',
            color: '#f8fafc',
            fontSize: 12,
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
          }}>
            <div style={{ fontWeight: 600 }}>
              {trend.name}
            </div>
            <div style={{ color: '#94a3b8', marginTop: 2 }}>
              Virality: {trend.virality_score}
            </div>
          </div>
        </Html>
      )}
    </mesh>
  )
}

// --- Trend Nodes ---
function TrendNodes() {
  const trends = useTrendStore(s => s.trends)
  const selectedTrendId = useTrendStore(s => s.selectedTrendId)

  // Hide general trend nodes if a specific one is selected to focus on propagation paths
  if (selectedTrendId) return null

  return (
    <>
      {trends.map((trend, i) => {
        const platform = trend.platforms?.[0] ?? 'default'
        const [lat, lon] = PLATFORM_COORDS[platform] ?? PLATFORM_COORDS.default
        const pos = latLonToVec3(lat, lon, 1.01)

        const color =
          trend.status === 'emerging'
            ? '#10b981'
            : trend.status === 'trending'
            ? '#f59e0b'
            : '#ef4444'

        const baseSize = 0.012 + (trend.virality_score / 100) * 0.03

        return (
          <TrendNode
            key={trend.id}
            position={pos}
            color={color}
            size={baseSize}
            trend={trend}
            index={i}
          />
        )
      })}
    </>
  )
}

// --- Ambient particles ---
function Particles({ count = 300 }) {
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2
      const phi   = Math.acos(2 * Math.random() - 1)
      const r = 1.5 + Math.random() * 1.5
      arr[i*3]   = r*Math.sin(phi)*Math.cos(theta)
      arr[i*3+1] = r*Math.cos(phi)
      arr[i*3+2] = r*Math.sin(phi)*Math.sin(theta)
    }
    return arr
  }, [count])

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
          count={count}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.008}
        color="#ffffff"
        transparent
        opacity={0.2}
        sizeAttenuation
      />
    </points>
  )
}

// --- Main export ---
export default function TrendGlobe({
  interactive = true,
  opacity = 1,
}: {
  interactive?: boolean
  opacity?: number
}) {
  const [hasWebGL, setHasWebGL] = useState(true)

  useEffect(() => {
    try {
      const canvas = document.createElement('canvas')
      const support = !!(
        window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
      )
      setHasWebGL(support)
    } catch (e) {
      setHasWebGL(false)
    }
  }, [])

  if (!hasWebGL) {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          opacity,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'transparent',
          position: 'relative',
        }}
      >
        {/* Beautiful 2D SVG Globe Fallback for Non-WebGL/Headless Environments */}
        <svg
          viewBox="0 0 200 200"
          className="w-4/5 h-4/5 text-indigo-500/20 animate-[spin_120s_linear_infinite]"
          style={{ maxWidth: '300px', maxHeight: '300px' }}
        >
          <circle cx="100" cy="100" r="80" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="4,4" />
          <circle cx="100" cy="100" r="60" fill="none" stroke="currentColor" strokeWidth="0.5" />
          <circle cx="100" cy="100" r="40" fill="none" stroke="currentColor" strokeWidth="0.5" />
          <path d="M20,100 L180,100" stroke="currentColor" strokeWidth="0.5" />
          <path d="M100,20 L100,180" stroke="currentColor" strokeWidth="0.5" />
          {/* pulsing nodes */}
          <circle cx="60" cy="60" r="4" fill="#10b981" className="animate-pulse" />
          <circle cx="60" cy="60" r="3" fill="#10b981" />
          <circle cx="140" cy="80" r="4" fill="#f59e0b" className="animate-pulse" />
          <circle cx="140" cy="80" r="3" fill="#f59e0b" />
          <circle cx="90" cy="140" r="4" fill="#ef4444" className="animate-pulse" />
          <circle cx="90" cy="140" r="3" fill="#ef4444" />
        </svg>
        <div className="absolute text-[10px] font-mono text-[var(--color-text-secondary)] bg-[var(--color-bg-surface)]/80 px-2 py-1 rounded border border-[var(--color-border)] bottom-4">
          2D Telemetry Mode
        </div>
      </div>
    )
  }

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        opacity,
      }}
    >
      <Canvas
        camera={{ position: [0, 0, 2.8], fov: 45 }}
        gl={{ antialias: true, alpha: true }}
        dpr={[1, 2]}
        style={{ background: 'transparent' }}
      >
        <ambientLight intensity={0.15} />
        <pointLight
          position={[5, 5, 5]}
          intensity={0.6}
          color="#6366f1"
        />
        <pointLight
          position={[-5, -3, -5]}
          intensity={0.3}
          color="#8b5cf6"
        />

        <Suspense fallback={null}>
          <GlobeMesh />
          <Atmosphere />
          <TrendNodes />
          <PropagationGraph />
          <Particles />
        </Suspense>

        <OrbitControls
          enableZoom={false}
          enablePan={false}
          autoRotate
          autoRotateSpeed={0.4}
          minPolarAngle={Math.PI / 3}
          maxPolarAngle={(Math.PI * 2) / 3}
          enabled={interactive}
        />

        <EffectComposer>
          <Bloom
            luminanceThreshold={0.15}
            luminanceSmoothing={0.9}
            intensity={1.2}
          />
        </EffectComposer>
      </Canvas>
    </div>
  )
}

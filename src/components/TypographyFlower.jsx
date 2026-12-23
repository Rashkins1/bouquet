import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { solidVertex, solidFragment, glowVertex, glowFragment } from '../shaders/wordShaders'

/**
 * The whole bouquet - stems, leaves, sepals, every petal, the centres and the pink
 * wrapping paper - is drawn as instanced sentence quads in two passes. Each flower is
 * its own instanced draw so its head can ride its own stem curve without exceeding the
 * WebGL vertex-attribute budget. No flower mesh exists.
 */
export default function TypographyFlower({ atlas, flower, uniforms }) {
  const butterflyRef = useRef()
  const butterflyStart = useRef(null)
  const parts = useMemo(() => {
    const base = new THREE.PlaneGeometry(1, 1, 8, 1)
    const four = new Set(['iUV', 'iShape', 'iFrom', 'iColor', 'iMeta'])
    const zero = new THREE.Vector3()
    const map = { value: atlas.texture }
    const atlasSize = { value: new THREE.Vector2(atlas.canvas.width, atlas.canvas.height) }

    return flower.groups.map((group) => {
      const g = new THREE.InstancedBufferGeometry()
      g.index = base.index
      g.setAttribute('position', base.getAttribute('position'))
      g.setAttribute('uv', base.getAttribute('uv'))
      for (const [k, arr] of Object.entries(group.attributes)) {
        g.setAttribute(k, new THREE.InstancedBufferAttribute(arr, four.has(k) ? 4 : 3))
      }
      g.instanceCount = group.count

      const stem = group.stem
      const u = {
        ...uniforms,
        uMap: map,
        uAtlasSize: atlasSize,
        uB0: { value: stem ? stem.b0 : zero },
        uB1: { value: stem ? stem.b1 : zero },
        uB2: { value: stem ? stem.b2 : zero },
        uB3: { value: stem ? stem.b3 : zero },
        uHeadBase: { value: stem ? stem.head : zero },
      }
      const solid = new THREE.ShaderMaterial({
        uniforms: u, vertexShader: solidVertex, fragmentShader: solidFragment,
        side: THREE.DoubleSide, alphaToCoverage: true,
      })
      const glow = new THREE.ShaderMaterial({
        uniforms: u, vertexShader: glowVertex, fragmentShader: glowFragment,
        side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      })
      return { geometry: g, solid, glow, butterfly: group.butterfly || null }
    })
  }, [uniforms, atlas, flower])

  useFrame(({ clock }) => {
    const b = butterflyRef.current
    if (!b || !b.userData.butterfly) return
    const { land, from } = b.userData.butterfly
    // Appear only after flowers have fully bloomed, then fly in from the left and land.
    const bloom = uniforms.uBloom.value
    if (bloom < 0.995) {
      butterflyStart.current = null
      b.visible = false
      b.position.set(from.x - land.x, from.y - land.y, from.z - land.z)
      return
    }
    if (butterflyStart.current === null) butterflyStart.current = clock.elapsedTime
    const t = THREE.MathUtils.clamp((clock.elapsedTime - butterflyStart.current) / 3.5, 0, 1)
    const e = t * t * (3 - 2 * t) // smoothstep
    // geometry is built at landing position; offset group so it flies in from the left
    const ox = (from.x - land.x) * (1 - e)
    const oy = (from.y - land.y) * (1 - e) + Math.sin(t * Math.PI) * 1.2 * (1 - e * 0.6)
    const oz = (from.z - land.z) * (1 - e)
    const flutter = Math.sin(clock.elapsedTime * 10) * 0.22 * (1 - e)
    b.position.set(ox, oy + flutter, oz)
    b.rotation.set(0, 0, (1 - e) * -0.18 + Math.sin(clock.elapsedTime * 10) * 0.05 * (1 - e))
    // subtle bob when landed
    if (t > 0.98) b.position.y += Math.sin(clock.elapsedTime * 2.2) * 0.02
    b.visible = true
  })

  return (
    <group>
      {parts.map((p, i) => (
        <group key={i} ref={p.butterfly ? butterflyRef : undefined} userData={p.butterfly ? { butterfly: p.butterfly } : undefined}>
          <mesh geometry={p.geometry} material={p.solid} frustumCulled={false} renderOrder={1} />
          <mesh geometry={p.geometry} material={p.glow} frustumCulled={false} renderOrder={2} />
        </group>
      ))}
    </group>
  )
}

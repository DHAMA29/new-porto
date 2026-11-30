import * as THREE from 'three'
import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { makeNameLabelTexture, makeZzzTexture } from './textures'
import { getCatSim, type CatSim } from './sim'
import { isClick } from './click'
import { useOfficeStore } from './store'

// ============================================================
// Kucing kantor "mochi" — tidur di tempatnya, jalan-jalan,
// bermain bola benang, purr saat dielus. Model low-poly ringan.
// ============================================================
const FUR = '#d98e4a'
const FUR_DARK = '#c17a3a'
const CREAM = '#f3e2c7'

export function Cat() {
  const cat = getCatSim()
  const root = useRef<THREE.Group>(null)
  const bodyRef = useRef<THREE.Group>(null)
  const bodyMesh = useRef<THREE.Mesh>(null)
  const headRef = useRef<THREE.Group>(null)
  const tailA = useRef<THREE.Group>(null)
  const tailB = useRef<THREE.Group>(null)
  const legFL = useRef<THREE.Group>(null)
  const legFR = useRef<THREE.Group>(null)
  const legBL = useRef<THREE.Group>(null)
  const legBR = useRef<THREE.Group>(null)
  const eyeL = useRef<THREE.Mesh>(null)
  const eyeR = useRef<THREE.Mesh>(null)
  const earL = useRef<THREE.Group>(null)
  const earR = useRef<THREE.Group>(null)
  const zzz = useRef<THREE.Sprite>(null)
  const [hovered, setHovered] = useState(false)

  const label = useMemo(() => makeNameLabelTexture('mochi', false), [])
  const zzzTex = useMemo(() => makeZzzTexture(), [])

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime
    const d = Math.min(delta, 0.05)
    const rootG = root.current
    const bodyG = bodyRef.current
    if (!rootG || !bodyG) return

    // posisi & arah
    rootG.position.set(cat.pos.x, 0, cat.pos.z)
    const diff = Math.atan2(Math.sin(cat.yaw - rootG.rotation.y), Math.cos(cat.yaw - rootG.rotation.y))
    rootG.rotation.y += diff * Math.min(1, d * 7)

    const walking = cat.state === 'walking'
    const sleeping = cat.state === 'sleeping'
    const playing = cat.state === 'playing'
    const petted = cat.state === 'petted'
    const idle = cat.state === 'idle'

    // ---------- pose badan ----------
    if (sleeping) {
      // melingkar rendah menempel lantai
      bodyG.position.y = THREE.MathUtils.damp(bodyG.position.y, 0.13, 6, d)
      bodyG.rotation.x = THREE.MathUtils.damp(bodyG.rotation.x, 0.1, 6, d)
      if (bodyMesh.current) {
        const breathe = 1 + Math.sin(t * 1.4) * 0.045
        bodyMesh.current.scale.set(1.08 * breathe, 0.62 * breathe, 1.18 * breathe)
      }
    } else if (idle || petted) {
      // duduk tegak
      bodyG.position.y = THREE.MathUtils.damp(bodyG.position.y, 0.19, 6, d)
      bodyG.rotation.x = THREE.MathUtils.damp(bodyG.rotation.x, -0.5, 6, d)
      if (bodyMesh.current) {
        const breathe = 1 + Math.sin(t * 2.2) * 0.03
        bodyMesh.current.scale.set(0.95 * breathe, 1.0 * breathe, 1.05 * breathe)
      }
    } else if (playing) {
      // jongkok pantul-pantul saat bermain
      const bounce = Math.abs(Math.sin(t * 5.2)) * 0.09
      bodyG.position.y = 0.14 + bounce
      bodyG.rotation.x = -0.25 + Math.sin(t * 5.2) * 0.14
      if (bodyMesh.current) bodyMesh.current.scale.set(1.0, 0.9, 1.08)
    } else {
      // berjalan — bob halus
      bodyG.position.y = 0.2 + Math.abs(Math.sin(t * 9)) * 0.025
      bodyG.rotation.x = 0
      if (bodyMesh.current) bodyMesh.current.scale.set(1.0, 0.92, 1.12)
    }

    // ---------- kepala ----------
    if (headRef.current) {
      if (sleeping || petted) {
        headRef.current.position.y = THREE.MathUtils.damp(headRef.current.position.y, 0.1, 6, d)
        headRef.current.rotation.x = THREE.MathUtils.damp(headRef.current.rotation.x, 0.7, 6, d)
        headRef.current.rotation.y = 0
      } else {
        headRef.current.position.y = THREE.MathUtils.damp(headRef.current.position.y, 0.16, 6, d)
        headRef.current.rotation.x = THREE.MathUtils.damp(headRef.current.rotation.x, playing ? 0.18 : 0.05, 6, d)
        headRef.current.rotation.y = Math.sin(t * (idle ? 0.9 : 0.5)) * (idle ? 0.35 : 0.1)
      }
    }

    // ---------- ekor: sway santai, gagah saat jalan ----------
    const tailSpeed = walking ? 5.5 : playing ? 6.5 : sleeping ? 0.7 : 2.2
    const tailAmp = sleeping ? 0.25 : walking ? 0.55 : 0.4
    if (tailA.current) tailA.current.rotation.z = Math.sin(t * tailSpeed) * tailAmp
    if (tailB.current) tailB.current.rotation.z = Math.sin(t * tailSpeed - 0.9) * (tailAmp + 0.2)

    // ---------- kaki ----------
    const legSwing = walking ? Math.sin(t * 11) * 0.5 : 0
    const legFold = sleeping || idle || petted ? (sleeping ? 1.3 : 0.9) : 0.15
    const setLeg = (ref: React.RefObject<THREE.Group | null>, phase: number) => {
      if (ref.current) {
        ref.current.rotation.x = walking ? legSwing * phase : legFold
        ref.current.position.y = THREE.MathUtils.damp(ref.current.position.y, walking ? -0.02 : -0.08, 8, d)
      }
    }
    setLeg(legFL, 1)
    setLeg(legFR, -1)
    setLeg(legBL, -1)
    setLeg(legBR, 1)

    // ---------- mata ----------
    const eyeClose = sleeping || petted
    if (eyeL.current) eyeL.current.scale.y = eyeClose ? 0.12 : 1
    if (eyeR.current) eyeR.current.scale.y = eyeClose ? 0.12 : 1
    // kedip sesekali
    if (!eyeClose) {
      const blink = (t + 1.2) % 4.2 < 0.12
      if (eyeL.current) eyeL.current.scale.y = blink ? 0.12 : 1
      if (eyeR.current) eyeR.current.scale.y = blink ? 0.12 : 1
    }

    // ---------- telinga berkedip ----------
    const twitch = (t * 0.31) % 5 < 0.18
    if (earL.current) earL.current.rotation.z = twitch ? 0.3 : 0.1
    if (earR.current) earR.current.rotation.z = twitch ? -0.05 : -0.1

    // ---------- sprite Zzz saat tidur ----------
    if (zzz.current) {
      zzz.current.visible = sleeping
      if (sleeping) {
        const cycle = (t * 0.5) % 1
        zzz.current.position.set(0.18, 0.52 + cycle * 0.16, 0)
        const mat = zzz.current.material as THREE.SpriteMaterial
        mat.opacity = 0.85 * (1 - cycle)
        const sc = 0.16 + cycle * 0.1
        zzz.current.scale.set(sc, sc, 1)
      }
    }
  })

  return (
    <group
      ref={root}
      onClick={(e) => {
        if (!isClick(e.nativeEvent)) return
        e.stopPropagation()
        useOfficeStore.getState().setFocus({ kind: 'cat' })
      }}
      onPointerOver={() => { setHovered(true); document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { setHovered(false); document.body.style.cursor = 'auto' }}
    >
      <group ref={bodyRef} position={[0, 0.19, 0]}>
        {/* badan */}
        <mesh ref={bodyMesh} castShadow>
          <sphereGeometry args={[0.2, 16, 12]} />
          <meshStandardMaterial color={hovered ? '#e09c58' : FUR} roughness={0.9} />
        </mesh>
        {/* dada krem */}
        <mesh position={[0, -0.04, 0.14]} scale={[0.7, 0.8, 0.5]}>
          <sphereGeometry args={[0.16, 12, 10]} />
          <meshStandardMaterial color={CREAM} roughness={0.95} />
        </mesh>

        {/* kepala */}
        <group ref={headRef} position={[0, 0.16, 0.17]}>
          <mesh castShadow>
            <sphereGeometry args={[0.115, 14, 12]} />
            <meshStandardMaterial color={FUR} roughness={0.9} />
          </mesh>
          {/* moncong */}
          <mesh position={[0, -0.045, 0.09]} scale={[0.8, 0.6, 0.7]}>
            <sphereGeometry args={[0.07, 10, 8]} />
            <meshStandardMaterial color={CREAM} roughness={0.95} />
          </mesh>
          <mesh position={[0, -0.03, 0.155]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color="#e07a8a" roughness={0.6} />
          </mesh>
          {/* mata */}
          <mesh ref={eyeL} position={[-0.05, 0.02, 0.095]}>
            <sphereGeometry args={[0.02, 8, 8]} />
            <meshStandardMaterial color="#2a3f2a" roughness={0.3} />
          </mesh>
          <mesh ref={eyeR} position={[0.05, 0.02, 0.095]}>
            <sphereGeometry args={[0.02, 8, 8]} />
            <meshStandardMaterial color="#2a3f2a" roughness={0.3} />
          </mesh>
          {/* telinga */}
          <group ref={earL} position={[-0.075, 0.1, 0.01]} rotation={[0, 0, 0.1]}>
            <mesh castShadow>
              <coneGeometry args={[0.045, 0.095, 8]} />
              <meshStandardMaterial color={FUR_DARK} roughness={0.9} />
            </mesh>
          </group>
          <group ref={earR} position={[0.075, 0.1, 0.01]} rotation={[0, 0, -0.1]}>
            <mesh castShadow>
              <coneGeometry args={[0.045, 0.095, 8]} />
              <meshStandardMaterial color={FUR_DARK} roughness={0.9} />
            </mesh>
          </group>
        </group>

        {/* kaki depan & belakang */}
        <group ref={legFL} position={[-0.09, -0.02, 0.12]}>
          <Leg />
        </group>
        <group ref={legFR} position={[0.09, -0.02, 0.12]}>
          <Leg />
        </group>
        <group ref={legBL} position={[-0.09, -0.02, -0.12]}>
          <Leg />
        </group>
        <group ref={legBR} position={[0.09, -0.02, -0.12]}>
          <Leg />
        </group>

        {/* ekor dua segmen */}
        <group ref={tailA} position={[0, 0.05, -0.19]} rotation={[0.6, 0, 0]}>
          <mesh position={[0, 0, -0.09]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.028, 0.036, 0.18, 8]} />
            <meshStandardMaterial color={FUR_DARK} roughness={0.9} />
          </mesh>
          <group ref={tailB} position={[0, 0, -0.18]}>
            <mesh position={[0, 0, -0.08]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.02, 0.028, 0.16, 8]} />
              <meshStandardMaterial color={CREAM} roughness={0.9} />
            </mesh>
          </group>
        </group>
      </group>

      {/* label kecil monokrom */}
      <sprite position={[0, 0.78, 0]} scale={[0.58, 0.15, 1]} renderOrder={900}>
        <spriteMaterial map={label} transparent depthTest={false} />
      </sprite>

      {/* Zzz saat tidur */}
      <sprite ref={zzz} position={[0.18, 0.5, 0]} scale={[0.2, 0.2, 1]} visible={false} renderOrder={920}>
        <spriteMaterial map={zzzTex} transparent depthWrite={false} />
      </sprite>

      {/* area klik tak terlihat */}
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.5, 8]} />
        <meshStandardMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  )
}

function Leg() {
  return (
    <group>
      <mesh position={[0, -0.05, 0]} castShadow>
        <cylinderGeometry args={[0.028, 0.024, 0.1, 8]} />
        <meshStandardMaterial color={FUR} roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.1, 0.02]} scale={[1, 0.6, 1.5]}>
        <sphereGeometry args={[0.032, 8, 8]} />
        <meshStandardMaterial color={CREAM} roughness={0.95} />
      </mesh>
    </group>
  )
}

export type { CatSim }

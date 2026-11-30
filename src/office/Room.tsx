import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { makeFloorTexture, makeCarpetTexture, makeWhiteboardTexture, makePosterTexture, makeNameplateTexture, makeLogoBandTexture } from './textures'
import { ROOM, MANAGER_ROOM, CHARACTERS } from './constants'
import { getNight, lerpDayNight, realClockAngles } from './night'

// ------------------------------------------------------------
// Kantor gaya diorama isometrik (referensi gambar):
//   - lantai krem kayu terang, dinding abu terang
//   - dinding otomatis DISINGKAP saat menghadap kamera (cutaway)
//   - tanpa kaca, tanpa lampu gantung — pandangan selalu bebas
// ------------------------------------------------------------
const HW = ROOM.W / 2
const HD = ROOM.D / 2
const WALL_H = ROOM.H

export function Room() {
  const floorTex = useMemo(() => makeFloorTexture(), [])
  const carpetMeeting = useMemo(() => makeCarpetTexture('#4b5468', 11), [])
  const carpetManager = useMemo(() => makeCarpetTexture('#3d4340', 23), [])

  return (
    <group>
      {/* Platform dasar diorama */}
      <mesh position={[0, -0.31, 0]} receiveShadow>
        <boxGeometry args={[ROOM.W + 1.6, 0.62, ROOM.D + 1.6]} />
        <meshStandardMaterial color="#8a6a48" roughness={0.9} />
      </mesh>

      {/* Lantai kayu krem terang */}
      <mesh position={[0, 0.01, 0]} receiveShadow>
        <boxGeometry args={[ROOM.W, 0.05, ROOM.D]} />
        <meshStandardMaterial map={floorTex} roughness={0.62} />
      </mesh>

      {/* Karpet area rapat & kantor manager */}
      <mesh position={[7.5, 0.045, -5.2]} receiveShadow>
        <boxGeometry args={[7.6, 0.035, 6.2]} />
        <meshStandardMaterial map={carpetMeeting} roughness={0.95} />
      </mesh>
      <mesh position={[10.2, 0.045, 6.5]} receiveShadow>
        <boxGeometry args={[5.6, 0.035, 6.6]} />
        <meshStandardMaterial map={carpetManager} roughness={0.95} />
      </mesh>

      <CutawayWalls />
      <FloorZoneStrips />
      <ManagerRoomWalls />
      <ManagerNameplate />

      <Windows />
      <WallClock />
      <Whiteboard />
      <Posters />
      <BrandBand />
      <RoundRug />
    </group>
  )
}

// ------------------------------------------------------------
// 4 dinding yang otomatis menghilang saat berada di sisi kamera
// (ala The Sims / gambar referensi — sudut pandang selalu bersih)
// ------------------------------------------------------------
function CutawayWalls() {
  const groupN = useRef<THREE.Group>(null)
  const groupS = useRef<THREE.Group>(null)
  const groupE = useRef<THREE.Group>(null)
  const groupW = useRef<THREE.Group>(null)
  const camera = useThree((s) => s.camera)

  useFrame(() => {
    const { x, z } = camera.position
    if (groupN.current) groupN.current.visible = z > -HD - 1.2
    if (groupS.current) groupS.current.visible = z < HD + 1.2
    if (groupE.current) groupE.current.visible = x < HW + 1.2
    if (groupW.current) groupW.current.visible = x > -HW - 1.2
  })

  const wallMat = { color: '#c3c7ce', roughness: 0.95 }
  const trimMat = { color: '#e8eaee', roughness: 0.9 }

  return (
    <group>
      {/* Utara (belakang, z = -HD) */}
      <group ref={groupN}>
        <mesh position={[0, WALL_H / 2, -HD - 0.15]} castShadow receiveShadow>
          <boxGeometry args={[ROOM.W, WALL_H, 0.3]} />
          <meshStandardMaterial {...wallMat} />
        </mesh>
        <mesh position={[0, WALL_H - 0.09, -HD + 0.02]}>
          <boxGeometry args={[ROOM.W, 0.18, 0.07]} />
          <meshStandardMaterial {...trimMat} />
        </mesh>
        <mesh position={[0, 0.09, -HD + 0.02]}>
          <boxGeometry args={[ROOM.W, 0.18, 0.06]} />
          <meshStandardMaterial color="#f3f1ea" />
        </mesh>
      </group>

      {/* Selatan (depan, z = +HD) */}
      <group ref={groupS}>
        <mesh position={[0, WALL_H / 2, HD + 0.15]} castShadow receiveShadow>
          <boxGeometry args={[ROOM.W, WALL_H, 0.3]} />
          <meshStandardMaterial color="#bcc0c8" roughness={0.95} />
        </mesh>
        <mesh position={[0, WALL_H - 0.09, HD - 0.02]}>
          <boxGeometry args={[ROOM.W, 0.18, 0.07]} />
          <meshStandardMaterial {...trimMat} />
        </mesh>
        <mesh position={[0, 0.09, HD - 0.02]}>
          <boxGeometry args={[ROOM.W, 0.18, 0.06]} />
          <meshStandardMaterial color="#f3f1ea" />
        </mesh>
      </group>

      {/* Timur (kanan, x = +HW) */}
      <group ref={groupE}>
        <mesh position={[HW + 0.15, WALL_H / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.3, WALL_H, ROOM.D]} />
          <meshStandardMaterial color="#bfc3cb" roughness={0.95} />
        </mesh>
        <mesh position={[HW - 0.02, WALL_H - 0.09, 0]}>
          <boxGeometry args={[0.07, 0.18, ROOM.D]} />
          <meshStandardMaterial {...trimMat} />
        </mesh>
        <mesh position={[HW - 0.02, 0.09, 0]}>
          <boxGeometry args={[0.06, 0.18, ROOM.D]} />
          <meshStandardMaterial color="#f3f1ea" />
        </mesh>
      </group>

      {/* Barat (kiri, x = -HW) + pintu kayu */}
      <group ref={groupW}>
        <mesh position={[-HW - 0.15, WALL_H / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.3, WALL_H, ROOM.D]} />
          <meshStandardMaterial color="#c0c4cc" roughness={0.95} />
        </mesh>
        <mesh position={[-HW + 0.02, WALL_H - 0.09, 0]}>
          <boxGeometry args={[0.07, 0.18, ROOM.D]} />
          <meshStandardMaterial {...trimMat} />
        </mesh>
        <mesh position={[-HW + 0.02, 0.09, 0]}>
          <boxGeometry args={[0.06, 0.18, ROOM.D]} />
          <meshStandardMaterial color="#f3f1ea" />
        </mesh>
        <WoodenDoor />
      </group>
    </group>
  )
}

// ---------- Pintu kayu di dinding barat ----------
function WoodenDoor() {
  return (
    <group position={[-HW + 0.05, 0, -1.2]}>
      {/* rangka */}
      <mesh position={[0, 1.35, 0]} castShadow>
        <boxGeometry args={[0.16, 2.7, 1.24]} />
        <meshStandardMaterial color="#8a8f99" roughness={0.85} />
      </mesh>
      {/* daun pintu */}
      <mesh position={[0.02, 1.05, 0]} castShadow>
        <boxGeometry args={[0.14, 2.1, 1.0]} />
        <meshStandardMaterial color="#8a5a34" roughness={0.6} />
      </mesh>
      {/* panel gagang */}
      <mesh position={[0.1, 1.05, 0.34]}>
        <boxGeometry args={[0.03, 0.5, 0.05]} />
        <meshStandardMaterial color="#3a3f4b" metalness={0.5} roughness={0.4} />
      </mesh>
    </group>
  )
}

// ------------------------------------------------------------
// Dinding pendek kantor dhama — kesan "ruangan" tanpa menghalangi
// sudut pandang isometrik, dengan celah pintu di utara.
// ------------------------------------------------------------
function ManagerRoomWalls() {
  const H = MANAGER_ROOM.wallH
  const mat = { color: '#d3d7de', roughness: 0.92 }
  const trim = '#4a5060'
  return (
    <group>
      {/* dinding barat (x = 7.4), z 3.0 .. 10 */}
      <mesh position={[MANAGER_ROOM.minX, H / 2, 6.5]} castShadow receiveShadow>
        <boxGeometry args={[0.14, H, 7.0]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      <mesh position={[MANAGER_ROOM.minX, H - 0.05, 6.5]}>
        <boxGeometry args={[0.18, 0.1, 7.0]} />
        <meshStandardMaterial color={trim} />
      </mesh>
      {/* dinding utara (z = 3.0): segmen A x 7.4..8.6 */}
      <mesh position={[8.0, H / 2, MANAGER_ROOM.minZ]} castShadow receiveShadow>
        <boxGeometry args={[1.2, H, 0.14]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      <mesh position={[8.0, H - 0.05, MANAGER_ROOM.minZ]}>
        <boxGeometry args={[1.2, 0.1, 0.18]} />
        <meshStandardMaterial color={trim} />
      </mesh>
      {/* segmen B x 10.4..13 */}
      <mesh position={[11.7, H / 2, MANAGER_ROOM.minZ]} castShadow receiveShadow>
        <boxGeometry args={[2.6, H, 0.14]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      <mesh position={[11.7, H - 0.05, MANAGER_ROOM.minZ]}>
        <boxGeometry args={[2.6, 0.1, 0.18]} />
        <meshStandardMaterial color={trim} />
      </mesh>
      {/* tiang pintu */}
      <mesh position={[8.6, H / 2 + 0.15, MANAGER_ROOM.minZ]} castShadow>
        <boxGeometry args={[0.16, H + 0.3, 0.2]} />
        <meshStandardMaterial color="#8a5a34" roughness={0.6} />
      </mesh>
      <mesh position={[10.4, H / 2 + 0.15, MANAGER_ROOM.minZ]} castShadow>
        <boxGeometry args={[0.16, H + 0.3, 0.2]} />
        <meshStandardMaterial color="#8a5a34" roughness={0.6} />
      </mesh>
    </group>
  )
}

// ---------- Garis lantai penanda zona (halus, tak menghalangi) ----------
function FloorZoneStrips() {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4a3220', roughness: 0.6 }), [])
  const strip = (x: number, z: number, w: number, d: number, key: number) => (
    <mesh key={key} position={[x, 0.052, z]} material={mat}>
      <boxGeometry args={[w, 0.045, d]} />
    </mesh>
  )
  return (
    <group>
      {/* outline kantor dhama dengan gap pintu 8.6..10.4 */}
      {strip(7.4, 6.5, 0.14, 7.0, 0)}
      {strip(8.0, 3.0, 1.2, 0.14, 1)}
      {strip(11.7, 3.0, 2.6, 0.14, 2)}
      {/* area rapat */}
      {strip(7.5, -1.9, 7.6, 0.12, 3)}
      {strip(3.9, -5.2, 0.12, 6.2, 4)}
    </group>
  )
}

// ---------- Papan nama "dhama — MANAGER" di dinding pendek ----------
function ManagerNameplate() {
  const tex = useMemo(() => makeNameplateTexture('dhama', 'MANAGER'), [])
  return (
    <group position={[11.7, 0.92, 3.09]}>
      <mesh>
        <boxGeometry args={[0.66, 0.24, 0.03]} />
        <meshStandardMaterial color="#1b1e25" metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.022]}>
        <planeGeometry args={[0.62, 0.2]} />
        <meshStandardMaterial map={tex} />
      </mesh>
    </group>
  )
}

// ------------------------------------------------------------
// Jendela dengan langit siang/malam
// ------------------------------------------------------------
const WINDOW_DAY = new THREE.Color('#9ec8ee')
const WINDOW_NIGHT = new THREE.Color('#0f1a30')

function Windows() {
  const skyRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([])

  // [x, y, z, rotY] — belakang (menghadap +z), barat (menghadap +x), timur (menghadap -x)
  const spots: { p: [number, number, number]; rot: number }[] = [
    { p: [-8.9, 2.15, -HD + 0.02], rot: 0 },
    { p: [-5.9, 2.15, -HD + 0.02], rot: 0 },
    { p: [-2.9, 2.15, -HD + 0.02], rot: 0 },
    { p: [0.1, 2.15, -HD + 0.02], rot: 0 },
    { p: [3.1, 2.15, -HD + 0.02], rot: 0 },
    { p: [-HW + 0.02, 2.15, -4.0], rot: Math.PI / 2 },
    { p: [-HW + 0.02, 2.15, 0.5], rot: Math.PI / 2 },
    { p: [-HW + 0.02, 2.15, 5.0], rot: Math.PI / 2 },
    { p: [HW - 0.02, 2.15, -5.2], rot: -Math.PI / 2 },
    { p: [HW - 0.02, 2.15, 6.5], rot: -Math.PI / 2 },
  ]

  useFrame(() => {
    const n = getNight()
    skyRefs.current.forEach((m) => {
      if (!m) return
      m.color.lerpColors(WINDOW_DAY, WINDOW_NIGHT, n)
      m.emissive.copy(m.color)
      m.emissiveIntensity = lerpDayNight(0.42, 0.75)
    })
  })

  return (
    <group>
      {spots.map((s, i) => (
        <group key={i} position={s.p} rotation={[0, s.rot, 0]}>
          {/* v8: bingkai rata dinding — bayangannya tak terlihat, castShadow dihapus */}
          <mesh>
            <boxGeometry args={[2.15, 1.75, 0.14]} />
            <meshStandardMaterial color="#f2f3f5" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0, 0.08]}>
            <planeGeometry args={[1.92, 1.52]} />
            <meshStandardMaterial
              ref={(el) => { skyRefs.current[i] = el }}
              color="#9ec8ee"
              emissive="#9ec8ee"
              emissiveIntensity={0.4}
            />
          </mesh>
          <mesh position={[0, 0, 0.1]}>
            <boxGeometry args={[1.95, 0.06, 0.04]} />
            <meshStandardMaterial color="#f2f3f5" />
          </mesh>
          <mesh position={[0, 0, 0.1]}>
            <boxGeometry args={[0.06, 1.55, 0.04]} />
            <meshStandardMaterial color="#f2f3f5" />
          </mesh>
        </group>
      ))}
    </group>
  )
}

// ------------------------------------------------------------
// Jam dinding — mengikuti JAM DUNIA NYATA
// ------------------------------------------------------------
function WallClock() {
  const hourRef = useRef<THREE.Group>(null)
  const minRef = useRef<THREE.Group>(null)

  useFrame(() => {
    const { hour, min } = realClockAngles()
    if (hourRef.current) hourRef.current.rotation.z = -hour
    if (minRef.current) minRef.current.rotation.z = -min
  })

  return (
    <group position={[5.2, 2.75, -HD + 0.06]}>
      <mesh>
        <cylinderGeometry args={[0.34, 0.34, 0.06, 16]} />
        <meshStandardMaterial color="#3a3f4b" />
      </mesh>
      <mesh position={[0, 0, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.3, 20]} />
        <meshStandardMaterial color="#fbf8f0" />
      </mesh>
      <group ref={hourRef} position={[0, 0, 0.06]}>
        <mesh position={[0, 0.07, 0]}>
          <boxGeometry args={[0.035, 0.17, 0.02]} />
          <meshStandardMaterial color="#22262f" />
        </mesh>
      </group>
      <group ref={minRef} position={[0, 0, 0.07]}>
        <mesh position={[0, 0.09, 0]}>
          <boxGeometry args={[0.025, 0.24, 0.02]} />
          <meshStandardMaterial color="#22262f" />
        </mesh>
      </group>
    </group>
  )
}

// ------------------------------------------------------------
// Whiteboard sisi timur (dekat area rapat)
// ------------------------------------------------------------
function Whiteboard() {
  const tex = useMemo(() => makeWhiteboardTexture(), [])
  return (
    <group position={[HW - 0.16, 0, -8.0]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh position={[-0.85, 0.75, 0.25]} rotation={[0.3, 0, 0]}>
        <boxGeometry args={[0.08, 1.7, 0.08]} />
        <meshStandardMaterial color="#555c68" metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh position={[0.85, 0.75, 0.25]} rotation={[0.3, 0, 0]}>
        <boxGeometry args={[0.08, 1.7, 0.08]} />
        <meshStandardMaterial color="#555c68" metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.55, 0]} castShadow>
        <boxGeometry args={[2.4, 1.65, 0.07]} />
        <meshStandardMaterial color="#d8dade" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.55, 0.045]}>
        <planeGeometry args={[2.24, 1.5]} />
        <meshStandardMaterial map={tex} roughness={0.4} />
      </mesh>
    </group>
  )
}

// ------------------------------------------------------------
// Poster dinding
// ------------------------------------------------------------
function Posters() {
  const posters = useMemo(
    () => [
      { tex: makePosterTexture('AI TEAM', '#e8825c', '#b0413e'), pos: [10.5, 2.0, -HD + 0.05] as const, rot: 0 },
      { tex: makePosterTexture('SHIP IT', '#2f9e6e', '#1d6b48'), pos: [-HW + 0.05, 2.1, -5.7] as const, rot: Math.PI / 2 },
      { tex: makePosterTexture('FOCUS', '#3a4152', '#20242c'), pos: [HW - 0.05, 2.0, -1.5] as const, rot: -Math.PI / 2 },
      { tex: makePosterTexture('DEEP WORK', '#41597a', '#232f42'), pos: [-HW + 0.05, 2.1, 2.4] as const, rot: Math.PI / 2 },
      { tex: makePosterTexture('ITERATE', '#8a5a3b', '#5d3a24'), pos: [2.6, 2.0, HD - 0.05] as const, rot: Math.PI },
    ],
    []
  )
  return (
    <group>
      {posters.map((p, i) => (
        <group key={i} position={[p.pos[0], p.pos[1], p.pos[2]]} rotation={[0, p.rot, 0]}>
          <mesh>
            <planeGeometry args={[0.95, 1.25]} />
            <meshStandardMaterial map={p.tex} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

// ------------------------------------------------------------
// Pita branding "AI OFFICE" di atas jendela dinding belakang
// ------------------------------------------------------------
function BrandBand() {
  const tex = useMemo(() => makeLogoBandTexture('AI OFFICE'), [])
  return (
    <group position={[0, 3.26, -HD + 0.04]}>
      <mesh>
        <planeGeometry args={[12.6, 0.46]} />
        <meshStandardMaterial map={tex} transparent roughness={0.85} />
      </mesh>
    </group>
  )
}

// ------------------------------------------------------------
// Karpet bulat lounge — mempercantik zona selatan
// ------------------------------------------------------------
function RoundRug() {
  const tex = useMemo(() => makeCarpetTexture('#6b5140', 41), [])
  return (
    <mesh position={[-9.6, 0.048, 5.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[2.1, 28]} />
      <meshStandardMaterial map={tex} roughness={0.95} />
    </mesh>
  )
}

// re-export agar HUD bisa memakai CHARACTERS bila perlu
export { CHARACTERS }

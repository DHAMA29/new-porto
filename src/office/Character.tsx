import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CHARACTERS, type CharacterInfo } from './constants'
import { useOfficeStore } from './store'
import type { Sim } from './sim'
import { makeNameLabelTexture, makeBubbleTexture } from './textures'
import { isClick } from './click'

// ------------------------------------------------------------
// Karakter low-poly dengan rig animasi (kaki 2 segmen, lengan 2 segmen,
// kepala, mata berkedip, mulut bicara, aksesori per karakter, controller
// PS5). Label nama di atas kepala: monokrom, clean & rapih (tanpa warna).
// ------------------------------------------------------------
export function Character({ sim }: { sim: Sim }) {
  const info = useMemo(() => CHARACTERS.find((c) => c.id === sim.id)!, [sim.id])
  const root = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const torso = useRef<THREE.Group>(null)
  const legL = useRef<THREE.Group>(null)
  const legR = useRef<THREE.Group>(null)
  const calfL = useRef<THREE.Group>(null)
  const calfR = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Group>(null)
  const armR = useRef<THREE.Group>(null)
  const foreL = useRef<THREE.Group>(null)
  const foreR = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const eyeL = useRef<THREE.Mesh>(null)
  const eyeR = useRef<THREE.Mesh>(null)
  const mouth = useRef<THREE.Mesh>(null)
  const cup = useRef<THREE.Group>(null)
  const pad = useRef<THREE.Group>(null)
  const bubbleSprite = useRef<THREE.Sprite>(null)
  const bubbleMat = useRef<THREE.SpriteMaterial>(null)
  const lastBubbleText = useRef('')
  // v8: posisi VISUAL — mengikuti sim.pos dengan damp singkat (lambda 16).
  // Menutupi "pop" dorongan collision & teleport darurat, gerakan terlihat
  // lebih smooth tanpa lag yang terlihat (jarak lag hanya ~0.1 unit).
  const visPos = useRef({ x: NaN, z: NaN })

  // scale di-set SEKALI (dulu per frame — sia-sia)
  useEffect(() => {
    if (root.current) root.current.scale.setScalar(info.scale * 1.18)
  }, [info])

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime
    const d = Math.min(delta, 0.05)
    animateRig(
      {
        sim, info, root, body, torso, legL, legR, calfL, calfR,
        armL, armR, foreL, foreR, head, eyeL, eyeR, mouth, cup, pad,
        bubbleSprite, bubbleMat, lastBubbleText, visPos,
      },
      t,
      d
    )
  })

  return (
    <group ref={root}>
      <group ref={body}>
        <Torso info={info} torsoRef={torso} />
        <Legs legL={legL} legR={legR} calfL={calfL} calfR={calfR} info={info} />
        <Arms armL={armL} armR={armR} foreL={foreL} foreR={foreR} info={info} cup={cup} />
        <Head info={info} head={head} eyeL={eyeL} eyeR={eyeR} mouth={mouth} />
        {/* controller PS5 — hanya terlihat saat main */}
        <group ref={pad} position={[0.16, 0.34, 0.3]} rotation={[0.5, 0, 0]} visible={false}>
          <mesh>
            <boxGeometry args={[0.13, 0.045, 0.075]} />
            <meshStandardMaterial color="#f2f3f5" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.001, 0.05]}>
            <boxGeometry args={[0.11, 0.05, 0.03]} />
            <meshStandardMaterial color="#e4e6ea" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.026, -0.005]}>
            <boxGeometry args={[0.05, 0.008, 0.02]} />
            <meshStandardMaterial color="#191d24" />
          </mesh>
        </group>
      </group>
      <NameLabel info={info} />
      <BubbleSprite bubbleSprite={bubbleSprite} bubbleMat={bubbleMat} />
      {/* area klik tak terlihat — colorWrite false: tak pernah tampil di render */}
      <mesh position={[0, 0.95, 0]} onClick={(e) => {
        if (!isClick(e.nativeEvent)) return
        e.stopPropagation()
        const st = useOfficeStore.getState()
        st.setFocus({ kind: 'char', id: sim.id })
        /* PORTFOLIO: gerbang sandi manager (panel API) tidak disertakan —
           klik dhama cukup memfokuskan kamera seperti karakter lain. */
      }}
        onPointerOver={() => { document.body.style.cursor = 'pointer' }}
        onPointerOut={() => { document.body.style.cursor = 'auto' }}
      >
        <cylinderGeometry args={[0.34, 0.34, 1.9, 8]} />
        <meshStandardMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  )
}

// ================= Bagian-bagian tubuh =================

function Torso({ info, torsoRef }: { info: CharacterInfo; torsoRef: React.RefObject<THREE.Group | null> }) {
  return (
    <group ref={torsoRef}>
      <mesh position={[0, 0.27, 0]} castShadow>
        <boxGeometry args={[0.4, 0.52, 0.26]} />
        <meshStandardMaterial color={info.shirt} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.56, 0]}>
        <cylinderGeometry args={[0.06, 0.07, 0.08, 10]} />
        <meshStandardMaterial color={info.skin} />
      </mesh>
      {info.accessory === 'tie' && (
        <group>
          <mesh position={[0, 0.48, 0.14]}>
            <boxGeometry args={[0.09, 0.07, 0.03]} />
            <meshStandardMaterial color="#1f2530" />
          </mesh>
          <mesh position={[0, 0.28, 0.14]}>
            <boxGeometry args={[0.06, 0.28, 0.02]} />
            <meshStandardMaterial color="#1f2530" />
          </mesh>
        </group>
      )}
      <mesh position={[-0.14, 0.4, 0.14]}>
        <boxGeometry args={[0.07, 0.07, 0.01]} />
        <meshStandardMaterial color={info.accent} />
      </mesh>
    </group>
  )
}

function Legs({
  legL, legR, calfL, calfR, info,
}: {
  legL: React.RefObject<THREE.Group | null>
  legR: React.RefObject<THREE.Group | null>
  calfL: React.RefObject<THREE.Group | null>
  calfR: React.RefObject<THREE.Group | null>
  info: CharacterInfo
}) {
  const make = (side: -1 | 1, legRef: React.RefObject<THREE.Group | null>, calfRef: React.RefObject<THREE.Group | null>) => (
    <group ref={legRef} position={[0.09 * side, 0, 0]}>
      <mesh position={[0, -0.15, 0]} castShadow>
        <boxGeometry args={[0.13, 0.3, 0.15]} />
        <meshStandardMaterial color={info.pants} roughness={0.9} />
      </mesh>
      <group ref={calfRef} position={[0, -0.3, 0]}>
        <mesh position={[0, -0.12, 0]} castShadow>
          <boxGeometry args={[0.11, 0.24, 0.13]} />
          <meshStandardMaterial color={info.pants} roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.245, 0.04]} castShadow>
          <boxGeometry args={[0.12, 0.06, 0.2]} />
          <meshStandardMaterial color="#26221e" roughness={0.6} />
        </mesh>
      </group>
    </group>
  )
  return (
    <group>
      {make(-1, legL, calfL)}
      {make(1, legR, calfR)}
    </group>
  )
}

function Arms({
  armL, armR, foreL, foreR, info, cup,
}: {
  armL: React.RefObject<THREE.Group | null>
  armR: React.RefObject<THREE.Group | null>
  foreL: React.RefObject<THREE.Group | null>
  foreR: React.RefObject<THREE.Group | null>
  info: CharacterInfo
  cup: React.RefObject<THREE.Group | null>
}) {
  return (
    <group>
      <group ref={armL} position={[-0.255, 0.45, 0]}>
        <mesh position={[0, -0.14, 0]} castShadow>
          <boxGeometry args={[0.11, 0.28, 0.13]} />
          <meshStandardMaterial color={info.shirt} roughness={0.85} />
        </mesh>
        <group ref={foreL} position={[0, -0.28, 0]}>
          <mesh position={[0, -0.13, 0]} castShadow>
            <boxGeometry args={[0.1, 0.26, 0.11]} />
            <meshStandardMaterial color={info.skin} roughness={0.85} />
          </mesh>
        </group>
      </group>
      <group ref={armR} position={[0.255, 0.45, 0]}>
        <mesh position={[0, -0.14, 0]} castShadow>
          <boxGeometry args={[0.11, 0.28, 0.13]} />
          <meshStandardMaterial color={info.shirt} roughness={0.85} />
        </mesh>
        <group ref={foreR} position={[0, -0.28, 0]}>
          <mesh position={[0, -0.13, 0]} castShadow>
            <boxGeometry args={[0.1, 0.26, 0.11]} />
            <meshStandardMaterial color={info.skin} roughness={0.85} />
          </mesh>
          <group ref={cup} position={[0, -0.3, 0.02]} visible={false}>
            <mesh>
              <cylinderGeometry args={[0.042, 0.038, 0.1, 8]} />
              <meshStandardMaterial color="#f5f2ea" />
            </mesh>
            <mesh position={[0, 0.052, 0]}>
              <torusGeometry args={[0.03, 0.008, 6, 10]} />
              <meshStandardMaterial color="#f5f2ea" />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  )
}

function Head({
  info, head, eyeL, eyeR, mouth,
}: {
  info: CharacterInfo
  head: React.RefObject<THREE.Group | null>
  eyeL: React.RefObject<THREE.Mesh | null>
  eyeR: React.RefObject<THREE.Mesh | null>
  mouth: React.RefObject<THREE.Mesh | null>
}) {
  return (
    <group ref={head} position={[0, 0.58, 0]}>
      <mesh position={[0, 0.14, 0]} castShadow>
        <sphereGeometry args={[0.185, 14, 10]} />
        <meshStandardMaterial color={info.skin} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.185, -0.02]} scale={[1.06, 0.82, 1.04]}>
        <sphereGeometry args={[0.185, 14, 10]} />
        <meshStandardMaterial color={info.hair} roughness={0.95} />
      </mesh>
      <mesh ref={eyeL} position={[-0.065, 0.16, 0.158]}>
        <sphereGeometry args={[0.023, 6, 6]} />
        <meshStandardMaterial color="#26211c" />
      </mesh>
      <mesh ref={eyeR} position={[0.065, 0.16, 0.158]}>
        <sphereGeometry args={[0.023, 6, 6]} />
        <meshStandardMaterial color="#26211c" />
      </mesh>
      <mesh ref={mouth} position={[0, 0.075, 0.165]}>
        <boxGeometry args={[0.06, 0.018, 0.01]} />
        <meshStandardMaterial color="#8a4b3a" />
      </mesh>

      {info.accessory === 'glasses' && (
        <group position={[0, 0.16, 0.17]}>
          <mesh position={[-0.065, 0, 0]}>
            <boxGeometry args={[0.085, 0.062, 0.012]} />
            <meshStandardMaterial color="#2b2b2b" metalness={0.3} roughness={0.4} transparent opacity={0.92} />
          </mesh>
          <mesh position={[0.065, 0, 0]}>
            <boxGeometry args={[0.085, 0.062, 0.012]} />
            <meshStandardMaterial color="#2b2b2b" metalness={0.3} roughness={0.4} transparent opacity={0.92} />
          </mesh>
          <mesh position={[0, 0.01, 0]}>
            <boxGeometry args={[0.05, 0.012, 0.01]} />
            <meshStandardMaterial color="#2b2b2b" />
          </mesh>
        </group>
      )}
      {info.accessory === 'headphones' && (
        <group>
          <mesh position={[0, 0.2, 0]}>
            <torusGeometry args={[0.185, 0.02, 8, 20, Math.PI]} />
            <meshStandardMaterial color="#26221e" />
          </mesh>
          <mesh position={[-0.185, 0.16, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.055, 0.055, 0.05, 12]} />
            <meshStandardMaterial color="#26221e" roughness={0.6} />
          </mesh>
          <mesh position={[0.185, 0.16, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.055, 0.055, 0.05, 12]} />
            <meshStandardMaterial color="#26221e" roughness={0.6} />
          </mesh>
        </group>
      )}
    </group>
  )
}

// ================= Label nama & bubble (sprite 3D) =================

function NameLabel({ info }: { info: CharacterInfo }) {
  const tex = useMemo(
    () => makeNameLabelTexture(info.name, info.manager),
    [info]
  )
  return (
    <sprite position={[0, 1.95, 0]} scale={[1.42, 0.36, 1]} renderOrder={900}>
      <spriteMaterial map={tex} transparent depthTest={false} />
    </sprite>
  )
}

function BubbleSprite({
  bubbleSprite,
  bubbleMat,
}: {
  bubbleSprite: React.RefObject<THREE.Sprite | null>
  bubbleMat: React.RefObject<THREE.SpriteMaterial | null>
}) {
  return (
    <sprite
      ref={bubbleSprite}
      position={[0, 2.4, 0]}
      scale={[1.8, 0.9, 1]}
      renderOrder={950}
      visible={false}
    >
      <spriteMaterial ref={bubbleMat} transparent depthTest={false} />
    </sprite>
  )
}

// ================= Animasi rig =================

type RigRefs = {
  sim: Sim
  info: CharacterInfo
  root: React.RefObject<THREE.Group | null>
  body: React.RefObject<THREE.Group | null>
  torso: React.RefObject<THREE.Group | null>
  legL: React.RefObject<THREE.Group | null>
  legR: React.RefObject<THREE.Group | null>
  calfL: React.RefObject<THREE.Group | null>
  calfR: React.RefObject<THREE.Group | null>
  armL: React.RefObject<THREE.Group | null>
  armR: React.RefObject<THREE.Group | null>
  foreL: React.RefObject<THREE.Group | null>
  foreR: React.RefObject<THREE.Group | null>
  head: React.RefObject<THREE.Group | null>
  eyeL: React.RefObject<THREE.Mesh | null>
  eyeR: React.RefObject<THREE.Mesh | null>
  mouth: React.RefObject<THREE.Mesh | null>
  cup: React.RefObject<THREE.Group | null>
  pad: React.RefObject<THREE.Group | null>
  bubbleSprite: React.RefObject<THREE.Sprite | null>
  bubbleMat: React.RefObject<THREE.SpriteMaterial | null>
  lastBubbleText: React.RefObject<string>
  visPos: React.RefObject<{ x: number; z: number }>
}

const HIP_STAND = 0.52
const HIP_SIT = 0.495
const LAMBDA = 7

function animateRig(rig: RigRefs, t: number, d: number) {
  const { sim } = rig
  const root = rig.root.current
  const body = rig.body.current
  if (!root || !body) return

  const walking = sim.path.length > 0

  // ----- Posisi & arah hadap (v8: lewat layer visual halus) -----
  const vp = rig.visPos.current!
  if (Number.isNaN(vp.x)) {
    vp.x = sim.pos.x
    vp.z = sim.pos.z
  }
  vp.x = THREE.MathUtils.damp(vp.x, sim.pos.x, 16, d)
  vp.z = THREE.MathUtils.damp(vp.z, sim.pos.z, 16, d)
  root.position.set(vp.x, 0, vp.z)
  const targetYaw = walking ? sim.yaw : sim.faceYaw
  const curYaw = root.rotation.y
  const diff = Math.atan2(Math.sin(targetYaw - curYaw), Math.cos(targetYaw - curYaw))
  root.rotation.y = curYaw + diff * Math.min(1, d * 9)

  // ----- Pose default -----
  let hipY = HIP_STAND
  let thighL = 0, thighR = 0, calfLV = 0, calfRV = 0
  let shoulderL = 0.06, shoulderR = 0.06
  let foreLV = 0.1, foreRV = 0.1
  let armZL = 0.05, armZR = -0.05
  let headPitch = 0, headYaw = 0
  let leanX = 0

  const sway = Math.sin(t * 1.3 + sim.walkPhase)

  switch (sim.activity) {
    case 'working': {
      hipY = HIP_SIT
      thighL = thighR = -1.48
      calfLV = calfRV = 1.42
      const bob = Math.sin(t * sim.typingSpeed + sim.walkPhase) * 0.06
      shoulderL = -0.95 + bob * 0.5
      shoulderR = -0.95 - bob * 0.5
      foreLV = 0.78 + bob
      foreRV = 0.78 - bob
      headPitch = 0.16 + Math.sin(t * 0.9) * 0.02
      headYaw = Math.sin(t * 0.4 + sim.walkPhase) * 0.12
      leanX = 0.06
      // peregangan santai tiap ~13 detik (lebih hidup)
      const sc = (t + sim.walkPhase * 3) % 13
      const stretch = sc < 1.4 ? Math.sin((sc / 1.4) * Math.PI) : 0
      if (stretch > 0.01) {
        shoulderL += (-1.75 - shoulderL) * stretch
        shoulderR += (-1.75 - shoulderR) * stretch
        foreLV += (0.2 - foreLV) * stretch
        foreRV += (0.2 - foreRV) * stretch
        headPitch += (-0.18 - headPitch) * stretch
      }
      break
    }
    case 'meeting': {
      hipY = HIP_SIT
      thighL = thighR = -1.5
      calfLV = calfRV = 1.44
      shoulderL = -0.5 + Math.sin(t * 1.1) * 0.06
      shoulderR = -0.5 + Math.sin(t * 1.1 + 2) * 0.06
      foreLV = 0.9
      foreRV = 0.9
      headPitch = Math.sin(t * 2.1 + sim.walkPhase) * 0.07
      headYaw = Math.sin(t * 0.55) * 0.18
      leanX = -0.02
      // sesekali mengangkat tangan (ikut aktif di rapat)
      const raise = ((t + sim.walkPhase * 2) % 11) < 1.6
      if (raise) {
        shoulderR += (-1.9 - shoulderR) * 0.85
        foreRV += (0.35 - foreRV) * 0.85
      }
      break
    }
    case 'presenting': {
      shoulderR = -1.5 + Math.sin(t * 2.4) * 0.14
      foreRV = 0.5
      shoulderL = 0.1 + sway * 0.05
      foreLV = 0.25
      headYaw = Math.sin(t * 0.7) * 0.3
      headPitch = -0.04
      break
    }
    case 'coffee': {
      // sesekali menyeruput kopi
      const sip = ((t + sim.walkPhase) % 5.5) < 0.9 ? Math.sin((((t + sim.walkPhase) % 5.5) / 0.9) * Math.PI) : 0
      shoulderL = -0.42
      shoulderR = -0.42 - sip * 0.55
      foreLV = 1.35 + Math.sin(t * 2.2) * 0.05
      foreRV = 1.35 - Math.sin(t * 2.2) * 0.05 + sip * 0.35
      headPitch = 0.05 + sip * 0.12
      headYaw = Math.sin(t * 0.6) * 0.15
      break
    }
    case 'gaming': {
      // duduk di beanbag, condong maju, tangan menekan controller
      hipY = 0.4
      thighL = thighR = -1.52
      calfLV = calfRV = 1.46
      leanX = -0.13 + Math.sin(t * 1.7 + sim.walkPhase) * 0.03
      const mash = Math.sin(t * sim.typingSpeed * 0.9 + sim.walkPhase) * 0.05
      shoulderL = -0.74 + mash * 0.4
      shoulderR = -0.74 - mash * 0.4
      foreLV = 1.02 + mash
      foreRV = 1.02 - mash
      armZL = 0.14
      armZR = -0.14
      headPitch = 0.09
      headYaw = Math.sin(t * 0.8 + sim.walkPhase) * 0.08
      // kalah: rebah sebentar sesekali
      const slump = ((t + sim.walkPhase * 5) % 17) < 1.2
      if (slump) {
        leanX = -0.3
        headPitch = 0.3
      }
      break
    }
    case 'watching': {
      // duduk di beanbag kedua, sesekali berdecak maju
      hipY = 0.4
      thighL = thighR = -1.5
      calfLV = calfRV = 1.44
      leanX = -0.06 + Math.sin(t * 0.9) * 0.04
      shoulderL = -0.55 + Math.sin(t * 1.3) * 0.07
      shoulderR = -0.55 + Math.sin(t * 1.3 + 1.5) * 0.07
      foreLV = 1.0
      foreRV = 1.0
      armZL = 0.1
      armZR = -0.1
      headYaw = Math.sin(t * 0.5) * 0.1
      headPitch = 0.08
      break
    }
    case 'petting': {
      // berjongkok, tangan mengelus pelan
      hipY = 0.3
      thighL = thighR = -1.9
      calfLV = calfRV = 2.0
      leanX = 0.5
      shoulderR = -0.95 + Math.sin(t * 3.4) * 0.12
      foreRV = 0.55
      shoulderL = -0.3
      foreLV = 0.6
      headPitch = 0.3
      headYaw = 0.05
      break
    }
    case 'window': {
      // tangan di belakang punggung, menatap jendela
      shoulderL = 0.52
      shoulderR = 0.52
      foreLV = 0.28
      foreRV = 0.28
      headPitch = -0.06
      headYaw = Math.sin(t * 0.4) * 0.08
      hipY = HIP_STAND - 0.01
      break
    }
    default: {
      shoulderL = 0.06
      shoulderR = 0.06
      break
    }
  }

  if (walking) {
    const ph = (sim.walkCycle ?? 0) + sim.walkPhase
    const amp = 0.55
    thighL = Math.sin(ph) * amp
    thighR = Math.sin(ph + Math.PI) * amp
    calfLV = Math.max(0, Math.sin(ph - 0.6)) * 0.7
    calfRV = Math.max(0, Math.sin(ph + Math.PI - 0.6)) * 0.7
    shoulderL = -Math.sin(ph) * 0.4
    shoulderR = Math.sin(ph) * 0.4
    foreLV = 0.25
    foreRV = 0.25
    hipY = HIP_STAND + Math.abs(Math.sin(ph)) * 0.04
    leanX = 0.08
    headPitch = 0.03
    armZL = 0.05
    armZR = -0.05
  }

  // ----- Terapkan dengan damping halus -----
  const damp = THREE.MathUtils.damp
  body.position.y = damp(body.position.y, hipY, 9, d)
  if (rig.torso.current) rig.torso.current.rotation.x = damp(rig.torso.current.rotation.x, leanX, 8, d)

  if (rig.legL.current) rig.legL.current.rotation.x = walking ? thighL : damp(rig.legL.current.rotation.x, thighL, LAMBDA, d)
  if (rig.legR.current) rig.legR.current.rotation.x = walking ? thighR : damp(rig.legR.current.rotation.x, thighR, LAMBDA, d)
  if (rig.calfL.current) rig.calfL.current.rotation.x = walking ? calfLV : damp(rig.calfL.current.rotation.x, calfLV, LAMBDA, d)
  if (rig.calfR.current) rig.calfR.current.rotation.x = walking ? calfRV : damp(rig.calfR.current.rotation.x, calfRV, LAMBDA, d)

  if (rig.armL.current) {
    rig.armL.current.rotation.x = damp(rig.armL.current.rotation.x, shoulderL, 8, d)
    rig.armL.current.rotation.z = damp(rig.armL.current.rotation.z, armZL + Math.abs(sway) * 0.02, 6, d)
  }
  if (rig.armR.current) {
    rig.armR.current.rotation.x = damp(rig.armR.current.rotation.x, shoulderR, 8, d)
    rig.armR.current.rotation.z = damp(rig.armR.current.rotation.z, armZR - Math.abs(sway) * 0.02, 6, d)
  }
  if (rig.foreL.current) rig.foreL.current.rotation.x = damp(rig.foreL.current.rotation.x, foreLV, 8, d)
  if (rig.foreR.current) rig.foreR.current.rotation.x = damp(rig.foreR.current.rotation.x, foreRV, 8, d)
  if (rig.head.current) {
    rig.head.current.rotation.x = damp(rig.head.current.rotation.x, headPitch, 8, d)
    rig.head.current.rotation.y = damp(rig.head.current.rotation.y, headYaw, 8, d)
  }

  // ----- Kedip mata -----
  const blinkCycle = (t + sim.blinkOffset) % 3.4
  const eyeScale = blinkCycle < 0.13 ? 0.12 : 1
  if (rig.eyeL.current) rig.eyeL.current.scale.y = eyeScale
  if (rig.eyeR.current) rig.eyeR.current.scale.y = eyeScale

  // ----- Mulut bicara saat bubble aktif -----
  const store = useOfficeStore.getState()
  const bubble = store.bubbles[sim.id]
  const talking = !!bubble && bubble.until > Date.now()
  if (rig.mouth.current) {
    const target = talking ? 0.6 + Math.abs(Math.sin(t * 11)) * 1.8 : 1
    rig.mouth.current.scale.y = damp(rig.mouth.current.scale.y, target, 14, d)
  }

  // ----- Speech bubble sprite: sinkron teks & visibilitas -----
  if (rig.bubbleSprite.current && rig.bubbleMat.current) {
    rig.bubbleSprite.current.visible = talking
    if (talking && bubble && bubble.text !== rig.lastBubbleText.current) {
      rig.lastBubbleText.current = bubble.text
      const { tex, lines } = makeBubbleTexture(bubble.text)
      rig.bubbleMat.current.map?.dispose()
      rig.bubbleMat.current.map = tex
      rig.bubbleMat.current.needsUpdate = true
      const sprite = rig.bubbleSprite.current
      sprite.scale.set(1.8, 0.36 + lines * 0.2, 1)
      sprite.position.y = 2.2 + (0.36 + lines * 0.2) / 2
    }
  }

  // ----- Cangkir kopi & controller PS5 -----
  if (rig.cup.current) {
    rig.cup.current.visible = sim.holdingCup || sim.activity === 'coffee'
  }
  if (rig.pad.current) {
    // controller HANYA saat benar-benar duduk main di beanbag
    rig.pad.current.visible = sim.activity === 'gaming' && sim.path.length === 0
  }
}

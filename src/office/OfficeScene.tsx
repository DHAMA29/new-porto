import * as THREE from 'three'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, PerformanceMonitor } from '@react-three/drei'
import { Room } from './Room'
import { Furniture } from './Furniture'
import { Character } from './Character'
import { Cat } from './Cat'
import { CleaningRobot } from './Robot'
import { Director } from './Director'
import { getOfficeSims, getRobotSim, getCatSim, type Sims } from './sim'
import { setLightMode, updateNight, getNight, lerpDayNight, type LightMode } from './night'
import { armClickGuard, isClick } from './click'
import { useOfficeStore } from './store'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'

const DAY_BG = new THREE.Color('#20242e')
const NIGHT_BG = new THREE.Color('#0a0c11')

// Holder modul agar rig kamera bisa mengakses OrbitControls
// tanpa melanggar aturan immutability hooks.
let controlsInstance: OrbitControlsImpl | null = null

// ------------------------------------------------------------
// Scene utama kantor AI — sudut pandang isometrik (gaya referensi)
// ------------------------------------------------------------
export default function OfficeScene() {
  const sims = useMemo(() => getOfficeSims(), [])

  return (
    <Canvas
      /* v47 PERF: shadows "percentage" (PCF) — tepi bayangan lebih TAJAM
         dan lebih murah dari PCFSoft; stencil+alpha dimatikan (kanvas
         tak butuh keduanya, hemat memori GPU). Nol blur. */
      shadows="percentage"
      dpr={[1, 2]}
      camera={{ position: [26, 26, 28], fov: 33, near: 0.1, far: 160 }}
      gl={{ antialias: true, powerPreference: 'high-performance', stencil: false, alpha: false }}
      className="touch-none"
      onPointerMissed={(e) => {
        if (!isClick(e as MouseEvent)) return
        useOfficeStore.getState().clearFocus()
      }}
    >
      <SceneContent sims={sims} />
    </Canvas>
  )
}

// ---------- DPR adaptif (bias SHARP) — GPU kuat dapat resolusi penuh
// retina (2.0); hanya GPU yang benar-benar keteteran yang diturunkan,
// dan tetap di level yang tajam (1.2) agar tidak kembali buram.
// Semua langkah RELATIF terhadap dpr perangkat: layar dpr=1 tidak
// pernah dinaikkan di atas native, layar retina turun proporsional.
// flipflops dinaikkan agar monitor tidak panik saat FPS bergetar kecil ----------
function AdaptivePerf() {
  const dpr = useThree((s) => s.viewport.dpr)
  const setDpr = useThree((s) => s.setDpr)
  // dpr native perangkat, dibatasi 2 (di atasnya tak terlihat bedanya)
  const nativeDpr = () => Math.min(typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1, 2)
  return (
    <PerformanceMonitor
      ms={250}
      iterations={10}
      flipflops={6}
      onDecline={() => setDpr(Math.max(1, dpr * 0.75))}
      onIncline={() => setDpr(nativeDpr())}
      onFallback={() => setDpr(Math.min(nativeDpr(), 1.2))}
    />
  )
}

function SceneContent({ sims }: { sims: Sims }) {
  return (
    <>
      <ModeSync />
      <ClickGuard />
      <CameraRig />
      <AdaptivePerf />
      <Lights />

      <Room />
      <Furniture />
      {sims.order.map((id) => (
        <Character key={id} sim={sims.map[id]} />
      ))}
      <Cat />
      <CleaningRobot />
      <Director />

      <CameraDirector />
      <OrbitControlsHost />
    </>
  )
}

// ---------- Guard klik vs drag ----------
function ClickGuard() {
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    armClickGuard(gl.domElement)
  }, [gl])
  return null
}

// ---------- Sinkronisasi mode lampu (auto/siang/malam) ----------
function ModeSync() {
  const lightMode = useOfficeStore((s) => s.lightMode)
  useEffect(() => {
    setLightMode(lightMode as LightMode)
  }, [lightMode])
  return null
}

function CameraRig() {
  const scene = useThree((s) => s.scene)
  useFrame((_, delta) => {
    updateNight(delta)
    const bg = scene.background as THREE.Color | null
    if (bg) {
      bg.copy(DAY_BG).lerp(NIGHT_BG, getNight())
    }
  })
  return null
}

// ---------- Pencahayaan: lampu NYALA hanya saat malam (waktu dunia nyata) ----------
function Lights() {
  const ambRef = useRef<THREE.AmbientLight>(null)
  const sunRef = useRef<THREE.DirectionalLight>(null)
  const warmRefs = useRef<(THREE.PointLight | null)[]>([])
  const fillRef = useRef<THREE.HemisphereLight>(null)

  const dayAmb = useMemo(() => new THREE.Color('#fff4e2'), [])
  const nightAmb = useMemo(() => new THREE.Color('#46506b'), [])

  // v8: lewati seluruh penulisan uniform bila nilai siang/malam sudah stabil
  // (nilai hanya berubah saat transisi — hemat CPU tiap frame)
  const lastN = useRef(-1)
  useFrame(() => {
    const n = getNight()
    if (Math.abs(n - lastN.current) < 0.0008) return
    lastN.current = n
    if (ambRef.current) {
      ambRef.current.intensity = lerpDayNight(0.62, 0.34)
      ambRef.current.color.lerpColors(dayAmb, nightAmb, n)
    }
    if (sunRef.current) {
      sunRef.current.intensity = lerpDayNight(1.5, 0.18)
    }
    warmRefs.current.forEach((l, i) => {
      if (!l) return
      l.intensity = lerpDayNight(0, [22, 14, 14, 13][i] ?? 12)
    })
    if (fillRef.current) {
      fillRef.current.intensity = lerpDayNight(0.45, 0.24)
    }
  })

  return (
    <>
      <ambientLight ref={ambRef} intensity={0.6} />
      <hemisphereLight ref={fillRef} intensity={0.4} groundColor="#5a4a3a" color="#ffffff" />
      {/* Matahari / cahaya utama lewat jendela */}
      <directionalLight
        ref={sunRef}
        position={[-9, 15, -13]}
        intensity={1.4}
        color="#ffe9c4"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
        shadow-camera-near={2}
        shadow-camera-far={50}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      {/* Lampu hangat ruangan — hanya menyala malam hari */}
      <pointLight ref={(el) => { warmRefs.current[0] = el }} position={[0, 3.1, 0.2]} intensity={0} color="#ffc37a" distance={20} decay={2} />
      <pointLight ref={(el) => { warmRefs.current[1] = el }} position={[-8.6, 3.0, 5.6]} intensity={0} color="#ffd9a0" distance={10} decay={2} />
      <pointLight ref={(el) => { warmRefs.current[2] = el }} position={[7.5, 3.0, -5.2]} intensity={0} color="#ffc9a0" distance={11} decay={2} />
      <pointLight ref={(el) => { warmRefs.current[3] = el }} position={[10.3, 3.0, 3.4]} intensity={0} color="#ffc9a0" distance={10} decay={2} />
    </>
  )
}

// ---------- Preset kamera (sudut isometrik seperti gambar referensi) ----------
const VIEWS: Record<string, { pos: [number, number, number]; tgt: [number, number, number] }> = {
  overview: { pos: [16.8, 15.4, 17.6], tgt: [0.4, 0.5, 0.2] },
  meeting: { pos: [11.6, 9.6, 4.8], tgt: [7.2, 0.6, -5.9] },
  ps5: { pos: [-1.0, 7.4, 2.4], tgt: [-5.5, 0.9, 8.6] },
  manager: { pos: [3.6, 6.6, 1.4], tgt: [10.4, 0.7, 6.8] },
  server: { pos: [-4.9, 6.9, -1.4], tgt: [-11.0, 0.6, -8.0] },
  top: { pos: [0, 27, 0.01], tgt: [0, 0, 0] },
}

// ------------------------------------------------------------
// Kamera — REVISI TOTAL v7.
//
// Aturan emas: pada SETIAP mode hanya ada SATU penulis kamera, dan
// input user SELALU menang. Tidak ada lagi damp per-frame yang
// berebut dengan drag OrbitControls (penyebab kamera "tidak bisa
// digeser" dan terasa patah-patah).
//
//  - tween  : animasi berbasis WAKTU (bukan per-frame) dengan easing
//             easeInOutQuint — akselerasi & deselerasi simetris,
//             berhenti TEPAT di pose tujuan tanpa ekor lambat.
//             Durasi menyesuaikan jarak tempuh.
//  - follow : delta-only — target & kamera bergeser SAMA RATA
//             mengikuti objek; sudut & jarak orbit pilihan user
//             dipertahankan 100%.
//  - free   : OrbitControls penuh (drag, zoom, pan, autoRotate,
//             inertia) — sistem TIDAK menulis kamera sama sekali.
//
// Dua penangkal bug lama:
//  1. Input user SELALU menang: sapuan/tekanan membatalkan tween & follow
//     seketika (kamera tidak pernah dilawan); scroll saat follow hanya
//     mengubah framing — kamera tetap mengikuti.
//  2. dampingFactor adaptif-FPS: three-stdlib menguraikan inersia
//     per-FRAME (mengabaikan deltaTime) — di 20fps drag terasa beku
//     lalu melompat. Kita kompensasi agar konstanta waktunya identik
//     di FPS berapa pun.
// ------------------------------------------------------------
type CamMode = 'tween' | 'follow' | 'free'

// easeInOutQuint: masuk & keluar perlahan, tengah penuh gas — terasa
// "sinematik" tanpa patah di awal/akhir seperti damp eksponensial.
const EASE = (t: number) => (t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2)

// Basis decay inersia pada 60fps (dihitung ulang tiap frame sesuai FPS nyata)
const DAMP_BASE = 0.09

// Scratch object (hindari alokasi di dalam effect/frame)
const _pos = new THREE.Vector3()
const _tgt = new THREE.Vector3()

// Jenis input terakhir — dipakai agar SCROLL saat follow tidak melepas
// ikuti (user hanya mengubah framing), sementara SAPUAN/TEKANAN canvas
// benar-benar mengambil alih kamera.
let lastInputKind: 'pointer' | 'wheel' = 'pointer'

function CameraDirector() {
  const view = useOfficeStore((s) => s.view)
  const viewKey = useOfficeStore((s) => s.viewKey)
  const resetKey = useOfficeStore((s) => s.resetKey)
  const focus = useOfficeStore((s) => s.focus)

  const sims = useMemo(() => getOfficeSims(), [])
  const robotSim = useMemo(() => getRobotSim(), [])
  const catSim = useMemo(() => getCatSim(), [])

  const mode = useRef<CamMode>('tween')
  const pendingFollow = useRef(false)
  const followKind = useRef<'char' | 'robot' | 'cat'>('char')
  const boundFor = useRef<OrbitControlsImpl | null>(null)

  const tween = useRef({
    t0: -1, // -1 → diisi pada frame pertama (intro sinematik)
    dur: 2.2, // intro sinematik: pose awal Canvas → overview
    fromPos: new THREE.Vector3(26, 26, 28),
    fromTgt: new THREE.Vector3(0.4, 0.5, 0.2),
    toPos: new THREE.Vector3(...VIEWS.overview.pos),
    toTgt: new THREE.Vector3(...VIEWS.overview.tgt),
  })

  // Mulai tween DARI pose kamera saat ini → pose tujuan.
  // Durasi skala dengan jarak: lompatan pendek cepat, pindah ruangan
  // santai. Rentang 1.0–2.0 detik.
  const startTween = (toPos: THREE.Vector3, toTgt: THREE.Vector3) => {
    const c = controlsInstance
    if (!c) return
    const tw = tween.current
    tw.fromPos.copy(c.object.position)
    tw.fromTgt.copy(c.target)
    tw.toPos.copy(toPos)
    tw.toTgt.copy(toTgt)
    const dist = tw.fromPos.distanceTo(tw.toPos) + tw.fromTgt.distanceTo(tw.toTgt) * 0.5
    tw.dur = THREE.MathUtils.clamp(0.8 + dist * 0.045, 1.0, 2.0)
    // Progress berbasis WALL-CLOCK: durasi tween selalu tepat meski FPS
    // rendah — tidak memanjang seperti akumulasi delta.
    tw.t0 = performance.now() / 1000
    mode.current = 'tween'
    pendingFollow.current = false
  }

  // Pose fokus: pertahankan ARAH pandang user, cukup mendekat ke objek.
  const focusPose = (kind: 'char' | 'robot' | 'cat', id: string | undefined) => {
    const c = controlsInstance
    if (!c) return false
    if (kind === 'robot') _tgt.set(robotSim.pos.x, 0.45, robotSim.pos.z)
    else if (kind === 'cat') _tgt.set(catSim.pos.x, 0.4, catSim.pos.z)
    else if (id && sims.map[id]) _tgt.set(sims.map[id].pos.x, 1.0, sims.map[id].pos.z)
    else return false
    _pos.subVectors(c.object.position, _tgt)
    _pos.y = 0
    if (_pos.lengthSq() < 0.01) _pos.set(1, 0, 1)
    _pos.normalize()
    const dist = kind === 'char' ? 6.8 : kind === 'robot' ? 5.4 : 4.4
    _pos.multiplyScalar(dist).add(_tgt)
    _pos.y = _tgt.y + dist * 0.58
    return true
  }

  // --- Input user SELALU menang: batalkan tween & follow ---
  // useCallback agar identitas stabil — addEventListener/removeEventListener
  // three bekerja per-referensi.
  const onUserStart = useCallback(() => {
    // Tween: input apa pun membatalkan. Follow: hanya POINTER yang
    // melepasnya — scroll (wheel) hanya mengubah framing dan tetap
    // mengikuti objek.
    if (mode.current === 'tween') {
      mode.current = 'free'
      pendingFollow.current = false
    } else if (mode.current === 'follow' && lastInputKind === 'pointer') {
      mode.current = 'free'
    }
    // Tekanan/sapuan pada canvas = user ambil alih kamera → lepas fokus
    // supaya label "Mengikuti …" tidak menyesatkan.
    if (lastInputKind === 'pointer') {
      const st = useOfficeStore.getState()
      if (st.focus) st.clearFocus()
    }
  }, [])

  // Tandai jenis input paling mutakhir (fase TANGKAP di document —
  // dijamin berjalan sebelum listener OrbitControls di canvas).
  useEffect(() => {
    const markPointer = () => {
      lastInputKind = 'pointer'
    }
    const markWheel = () => {
      lastInputKind = 'wheel'
    }
    document.addEventListener('pointerdown', markPointer, true)
    document.addEventListener('wheel', markWheel, { capture: true, passive: true })
    return () => {
      document.removeEventListener('pointerdown', markPointer, true)
      document.removeEventListener('wheel', markWheel, true)
    }
  }, [])

  // Preset dipilih → tween ke pose preset
  useEffect(() => {
    const v = VIEWS[view]
    if (!v) return // 'free' → kamera dibiarkan di posisi user
    _pos.set(...v.pos)
    _tgt.set(...v.tgt)
    startTween(_pos, _tgt)
     
  }, [viewKey])

  // Tombol reset → tween halus ke overview
  useEffect(() => {
    if (resetKey === 0) return
    _pos.set(...VIEWS.overview.pos)
    _tgt.set(...VIEWS.overview.tgt)
    startTween(_pos, _tgt)
     
  }, [resetKey])

  // Fokus → tween mendekat, lalu follow delta-only.
  // Skip pada mount pertama agar intro sinematik tidak dibatalkan.
  // v8-fix: focus→null (dari reset/ganti view) HANYA melepas mode follow —
  // TIDAK membatalkan tween yang baru dimulai effect view/reset. Dulu
  // onUserStart() di sini membatalkan tween sendiri (urutan effect:
  // view → focus) sehingga tombol preset/reset terasa "mati" setelah
  // mengikuti karakter.
  const prevFocus = useRef<typeof focus | undefined>(undefined)
  useEffect(() => {
    if (prevFocus.current === undefined) {
      prevFocus.current = focus
      return
    }
    prevFocus.current = focus
    if (!focus) {
      if (mode.current === 'follow') mode.current = 'free'
      pendingFollow.current = false
      return
    }
    if (focusPose(focus.kind, focus.id)) {
      startTween(_pos, _tgt)
      followKind.current = focus.kind
      pendingFollow.current = true
    }
     
  }, [focus])

  useFrame(({ camera }, delta) => {
    const c = controlsInstance
    if (!c) return

    // Rebind listener bila instance controls berganti (remount/HMR)
    if (boundFor.current !== c) {
      if (boundFor.current) boundFor.current.removeEventListener('start', onUserStart)
      boundFor.current = c
      c.addEventListener('start', onUserStart)
    }

    // Penangkal #2 — kompensasi FPS untuk inersia drag: three-stdlib
    // menguraikan delta per-FRAME (mengabaikan deltaTime), jadi faktor
    // decay dikoreksi di sini agar terasa sama di FPS berapa pun.
    const d = Math.min(delta, 0.1)
    c.dampingFactor = 1 - Math.pow(1 - DAMP_BASE, d * 60)

    // ---- TWEEN: satu-satunya penulis kamera; selesai tepat di tujuan ----
    if (mode.current === 'tween') {
      const tw = tween.current
      const now = performance.now() / 1000
      if (tw.t0 < 0) tw.t0 = now
      const k = EASE(Math.min(1, (now - tw.t0) / tw.dur))
      camera.position.lerpVectors(tw.fromPos, tw.toPos, k)
      c.target.lerpVectors(tw.fromTgt, tw.toTgt, k)
      camera.lookAt(c.target)
      if (k >= 1) {
        mode.current = pendingFollow.current && focus ? 'follow' : 'free'
        pendingFollow.current = false
      }
      return
    }

    // ---- FOLLOW: delta-only — sudut & jarak orbit user kekal ----
    if (mode.current === 'follow') {
      let fx = 0
      let fy = 0
      let fz = 0
      if (followKind.current === 'robot') {
        fx = robotSim.pos.x
        fy = 0.45
        fz = robotSim.pos.z
      } else if (followKind.current === 'cat') {
        fx = catSim.pos.x
        fy = 0.4
        fz = catSim.pos.z
      } else if (focus?.id && sims.map[focus.id]) {
        fx = sims.map[focus.id].pos.x
        fy = 1.0
        fz = sims.map[focus.id].pos.z
      } else {
        mode.current = 'free'
        return
      }
      const tx = c.target.x
      const ty = c.target.y
      const tz = c.target.z
      const nx = THREE.MathUtils.damp(tx, fx, 5.5, d)
      const ny = THREE.MathUtils.damp(ty, fy, 5.5, d)
      const nz = THREE.MathUtils.damp(tz, fz, 5.5, d)
      c.target.set(nx, ny, nz)
      // kamera digeser sebesar perpindahan target — offset orbit tetap
      camera.position.x += nx - tx
      camera.position.y += ny - ty
      camera.position.z += nz - tz
      camera.lookAt(c.target)
      return
    }

    // ---- FREE: OrbitControls penuh — sistem tidak menyentuh kamera ----
  })

  // Hook debug khusus development (memudahkan pengujian otomatis)
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return
    ;(window as unknown as { __officeCam?: () => unknown }).__officeCam = () => {
      const c = controlsInstance
      return c
        ? {
            pos: c.object.position.toArray().map((n) => +n.toFixed(2)),
            tgt: c.target.toArray().map((n) => +n.toFixed(2)),
            mode: mode.current,
            cat: [catSim.pos.x, catSim.pos.z],
            robot: [robotSim.pos.x, robotSim.pos.z],
          }
        : null
    }
    return () => {
      delete (window as unknown as { __officeCam?: unknown }).__officeCam
    }
  }, [])

  return null
}

// ---------- OrbitControls dengan inersia halus & responsif ----------
function OrbitControlsHost() {
  const controlsRef = useRef<OrbitControlsImpl>(null)
  const autoRotate = useOfficeStore((s) => s.autoRotate)

  return (
    <OrbitControls
      ref={(r) => {
        controlsRef.current = r
        controlsInstance = r
      }}
      makeDefault
      target={[0.4, 0.5, 0.2]}
      autoRotate={autoRotate}
      autoRotateSpeed={0.35}
      enableDamping
      dampingFactor={DAMP_BASE}
      rotateSpeed={0.85}
      zoomSpeed={0.9}
      panSpeed={0.85}
      enablePan={true}
      minDistance={5}
      maxDistance={46}
      maxPolarAngle={1.45}
      onStart={() => {
        const st = useOfficeStore.getState()
        if (st.autoRotate) st.setAutoRotate(false)
      }}
    />
  )
}

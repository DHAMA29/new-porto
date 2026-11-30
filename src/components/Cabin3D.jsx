import React, { useEffect, useRef } from 'react'

/* ==========================================================================
   CABIN 3D (v24) — hadiah terakhir di ujung peta: RUANGAN 3D persegi
   panjang berisi KAMAR — tempat tidur, meja + laptop, dan API UNGGUN.
   Seorang cowok hidup di dalamnya (loop tanpa akhir):
     duduk menatap/mengetik laptop → berdiri → jalan ke tempat tidur →
     tidur (Zzz melayang) → bangun → jalan ke api unggun →
     menghangatkan diri (tangan diulu ke api) → kembali ke meja.
   - Kamera orthographic isometrik; lampu api berkedip menerangi kamar.
   - Hanya me-render saat terlihat (IntersectionObserver) + dispose rapi.
   ========================================================================== */

const CW = 780  // kanvas logis (CSS menskalakan)
const CH = 560

/* titik-titik kehidupan sang cowok */
const CHAIR = { x: -62, z: -46 }
const CHAIR_APPROACH = { x: -62, z: -28 } /* berhenti sedikit di depan kursi, lalu duduk */
const SIT_Y = -1.3                        /* root saat duduk (pinggul = ketinggian kursi) */
const DESK_LOOK_YAW = Math.PI             /* duduk menghadap -z (ke meja di dinding) */
const BED_SIDE = { x: 50, z: -34 }        /* berdiri di sisi tempat tidur */
const BED_LIE = { x: 78, y: 23.2, z: -44 }
const FIRE_SPOT = { x: 27, z: 54 }        /* titik menghangatkan diri */
const FIRE_POS = { x: 0, z: 26 }
const WALK_SPEED = 62                     /* unit / detik */

const ST = { SIT: 0, UP: 1, GO_BED: 2, LIE: 3, SLEEP: 4, WAKE: 5, GO_FIRE: 6, WARM: 7, GO_DESK: 8 }
const DUR = { SIT: 7.5, UP: 0.65, LIE: 0.95, SLEEP: 6.5, WAKE: 0.8, WARM: 7.5 }

const lerp = (a, b, t) => a + (b - a) * t
const lerpAngle = (a, b, t) => {
  let d = b - a
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return a + d * t
}
const damp = (cur, tgt, rate, dt) => cur + (tgt - cur) * (1 - Math.exp(-dt * rate))

export default function Cabin3D() {
  const hostRef = useRef(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return
    const host = hostRef.current
    if (!host) return

    let disposed = false
    let raf = null
    let active = true
    let lastT = 0
    const st = {
      THREE: null, renderer: null, scene: null, camera: null,
      guy: null, parts: null,
      flames: [], sparks: [], zzz: [],
      fireLight: null, laptopGlow: null,
      state: ST.SIT, tState: 0,
      pos: { x: CHAIR.x, z: CHAIR.z, y: SIT_Y },
      yaw: DESK_LOOK_YAW,
      rootRotX: 0,
      walkPhase: 0,
      from: { x: CHAIR.x, z: CHAIR.z },
      to: { x: CHAIR.x, z: CHAIR.z }
    }

    const init = async () => {
      try {
        const THREE = await import('three')
        if (disposed) return
        st.THREE = THREE

        const renderer = new THREE.WebGLRenderer({
          canvas: canvasRef.current, alpha: true, antialias: true,
          powerPreference: 'high-performance'
        })
        renderer.setClearColor(0x000000, 0)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
        renderer.setSize(CW, CH)

        const scene = new THREE.Scene()
        /* v24: frustum dipetikkan agar ruangan memenuhi kanvas */
        const HW = 306
        const HH = 220
        const camera = new THREE.OrthographicCamera(-HW, HW, HH, -HH, 1, 2400)
        camera.position.set(268, 218, 306)
        camera.lookAt(-4, 30, -8)
        camera.updateMatrixWorld(true)

        /* ---- cahaya: malam + bulan dari jendela + api hangat ---- */
        scene.add(new THREE.HemisphereLight(0xfff1dd, 0x40395c, 0.72))
        const moon = new THREE.DirectionalLight(0x9db8ff, 0.55)
        moon.position.set(-150, 190, -220)
        scene.add(moon)
        const fireLight = new THREE.PointLight(0xff9a3d, 1.7, 340, 2)
        fireLight.position.set(FIRE_POS.x, 16, FIRE_POS.z)
        scene.add(fireLight)
        const laptopGlow = new THREE.PointLight(0xa8d8ff, 0.75, 120, 2)
        laptopGlow.position.set(-62, 40, -60)
        scene.add(laptopGlow)

        const mat = (c, r = 0.92) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 })
        const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
        const capsule = (r, h, m) => new THREE.Mesh(new THREE.CapsuleGeometry(r, h, 5, 12), m)
        const sph = (r, m, w = 12, h = 10) => new THREE.Mesh(new THREE.SphereGeometry(r, w, h), m)

        /* ---- ruangan: lantai kayu + dua dinding + jendela bulan ---- */
        const floor = box(280, 5, 200, mat(0xa97c50, 0.85))
        floor.position.set(0, -2.5, -4)
        scene.add(floor)

        const wallMat = mat(0x3a3550, 0.96)
        const wallB = box(280, 110, 6, wallMat)
        wallB.position.set(0, 55, -98)
        scene.add(wallB)
        const wallL = box(6, 110, 200, wallMat)
        wallL.position.set(-140, 55, -4)
        scene.add(wallL)
        /* papan lantai — garis tipis */
        for (let i = 0; i < 7; i++) {
          const plank = box(280, 0.6, 1.4, mat(0x8d6540, 0.9))
          plank.position.set(0, 0.1, 78 - i * 26)
          scene.add(plank)
        }

        /* jendela + cahaya bulan */
        const winFrame = box(52, 40, 4, mat(0x22222c, 0.8))
        winFrame.position.set(-58, 62, -95.5)
        scene.add(winFrame)
        const winGlass = box(46, 34, 2, new THREE.MeshBasicMaterial({ color: 0xe4f0ff }))
        winGlass.position.set(-58, 62, -92.9)
        scene.add(winGlass)
        const winBar1 = box(46, 2.4, 2.6, mat(0x22222c, 0.8))
        winBar1.position.set(-58, 62, -92.4)
        scene.add(winBar1)
        const winBar2 = box(2.4, 34, 2.6, mat(0x22222c, 0.8))
        winBar2.position.set(-58, 62, -92.4)
        scene.add(winBar2)

        /* poster + rak buku kecil di dinding */
        const poster = box(30, 40, 2, mat(0xffd400, 0.8))
        poster.position.set(34, 66, -94.6)
        scene.add(poster)
        const posterIn = box(22, 30, 2.2, mat(0x1e45fc, 0.8))
        posterIn.position.set(34, 66, -94.5)
        scene.add(posterIn)
        const shelf = box(36, 3.4, 11, mat(0x8d6540, 0.85))
        shelf.position.set(-96, 70, -92)
        scene.add(shelf)
        const bookCols = [0xdb2777, 0x0f7b6c, 0xf97316, 0x7c3aed]
        bookCols.forEach((c, i) => {
          const bk = box(5, 13, 9, mat(c, 0.8))
          bk.position.set(-108 + i * 7.5, 78.4, -92)
          bk.rotation.z = i === 3 ? 0.28 : 0
          scene.add(bk)
        })

        /* ---- tempat tidur ---- */
        const bedFrame = box(48, 9, 74, mat(0x7a4f2d, 0.85))
        bedFrame.position.set(78, 4.5, -46)
        scene.add(bedFrame)
        const mattress = box(43, 8, 69, mat(0xece7db, 0.95))
        mattress.position.set(78, 12, -46)
        scene.add(mattress)
        const blanket = box(45, 5.4, 42, mat(0x1e45fc, 0.95))
        blanket.position.set(78, 16.2, -30)
        scene.add(blanket)
        const pillow = box(24, 6.4, 15, mat(0xffffff, 0.95))
        pillow.position.set(78, 18.4, -72)
        scene.add(pillow)
        const headboard = box(48, 24, 5, mat(0x7a4f2d, 0.85))
        headboard.position.set(78, 18, -84.5)
        scene.add(headboard)

        /* ---- meja + kursi + laptop ---- */
        const deskTop = box(58, 4, 26, mat(0x8d6540, 0.8))
        deskTop.position.set(-62, 32, -72)
        scene.add(deskTop)
        ;[[-86, -82], [-38, -82], [-86, -62], [-38, -62]].forEach(([lx, lz]) => {
          const leg = box(3.6, 30, 3.6, mat(0x6f4a29, 0.85))
          leg.position.set(lx, 15, lz)
          scene.add(leg)
        })
        /* mug kecil di meja */
        const mug = new THREE.Mesh(new THREE.CylinderGeometry(3, 2.6, 5, 10), mat(0xdb2777, 0.85))
        mug.position.set(-46, 36.5, -70)
        scene.add(mug)

        const laptopBase = box(24, 1.6, 16, mat(0x2b2e3a, 0.6))
        laptopBase.position.set(-64, 34.8, -70)
        scene.add(laptopBase)
        const laptopLid = new THREE.Group()
        const lidPlate = box(24, 15.5, 1.4, mat(0x2b2e3a, 0.6))
        lidPlate.position.set(0, 7.75, 0)
        const screenFace = new THREE.Mesh(new THREE.PlaneGeometry(20.5, 13), new THREE.MeshBasicMaterial({ color: 0x9fd4ff }))
        screenFace.position.set(0, 7.75, 0.78)
        laptopLid.add(lidPlate, screenFace)
        laptopLid.position.set(-64, 35.6, -63)
        laptopLid.rotation.x = -1.82   /* layar terbuka menghadap kursi */
        scene.add(laptopLid)

        const chair = new THREE.Group()
        const seat = box(21, 3.4, 21, mat(0x4a4658, 0.85))
        seat.position.y = 20
        const backrest = box(21, 24, 3.4, mat(0x4a4658, 0.85))
        backrest.position.set(0, 32, 10.5)
        chair.add(seat, backrest)
        ;[[-8, -8], [8, -8], [-8, 8], [8, 8]].forEach(([lx, lz]) => {
          const leg = box(2.8, 18.5, 2.8, mat(0x35323f, 0.85))
          leg.position.set(lx, 9, lz)
          chair.add(leg)
        })
        chair.position.set(CHAIR.x, 0, CHAIR.z)
        scene.add(chair)

        /* ---- karpet + api unggun ---- */
        const rug = new THREE.Mesh(new THREE.CircleGeometry(50, 30), mat(0x7c2d3e, 0.97))
        rug.rotation.x = -Math.PI / 2
        rug.position.set(FIRE_POS.x, 0.35, FIRE_POS.z + 4)
        scene.add(rug)

        const stoneMat = mat(0x5a5560, 0.9)
        for (let i = 0; i < 9; i++) {
          const ang = (i / 9) * Math.PI * 2
          const stone = sph(2.6 + (i % 3) * 0.5, stoneMat, 8, 6)
          stone.position.set(FIRE_POS.x + Math.cos(ang) * 15, 1.6, FIRE_POS.z + Math.sin(ang) * 15)
          stone.scale.y = 0.62
          scene.add(stone)
        }
        const logMat = mat(0x5b3a1e, 0.9)
        ;[0.4, -0.55, 1.35].forEach((rz, i) => {
          const log = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 21, 8), logMat)
          log.rotation.z = Math.PI / 2 - 0.12
          log.rotation.y = rz
          log.position.set(FIRE_POS.x, 2.6 + i * 1.15, FIRE_POS.z)
          scene.add(log)
        })
        /* lidah api — cone yang berkedip */
        const flameCols = [0xff6b1a, 0xffb020, 0xffe066]
        const flameGeo = [new THREE.ConeGeometry(6.4, 19, 10), new THREE.ConeGeometry(4.6, 14, 9), new THREE.ConeGeometry(3.2, 10, 8)]
        flameGeo.forEach((geo, i) => {
          const fl = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: flameCols[i], transparent: true, opacity: 0.92 }))
          fl.position.set(FIRE_POS.x + (i - 1) * 1.7, 9 + i * 3.4, FIRE_POS.z + (i - 1) * 0.8)
          scene.add(fl)
          st.flames.push(fl)
        })
        /* percikan api naik */
        const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffc24d, transparent: true })
        for (let i = 0; i < 6; i++) {
          const sp = sph(0.9, sparkMat.clone(), 6, 5)
          sp.position.set(FIRE_POS.x, 12, FIRE_POS.z)
          sp.userData = { off: i / 6, sway: (i % 3) - 1 }
          scene.add(sp)
          st.sparks.push(sp)
        }

        /* ---- sang cowok (~52 unit) ---- */
        const skin = mat(0xf3c08b, 0.85)
        const shirt = mat(0xff3b30, 0.92)
        const shirtDark = mat(0xd92c22, 0.92)
        const pants = mat(0x2b2e3a, 0.92)
        const hair = mat(0x23201c, 0.9)
        const shoe = mat(0xf2f0e9, 0.9)
        const ink = mat(0x1c1917, 0.7)

        const guy = new THREE.Group()

        const mkLeg = (side) => {
          const hip = new THREE.Group()
          hip.position.set(4.6 * side, 23, 0)
          const thigh = capsule(3.1, 10.5, pants)
          thigh.position.y = -6.8
          const knee = new THREE.Group()
          knee.position.y = -13.6
          const shin = capsule(2.6, 9.5, pants)
          shin.position.y = -6.4
          const foot = sph(2.9, shoe, 10, 8)
          foot.scale.set(1, 0.72, 1.5)
          foot.position.set(0, -12.4, 1.6)
          knee.add(shin, foot)
          hip.add(thigh, knee)
          return { hip, knee }
        }
        const legL = mkLeg(1)
        const legR = mkLeg(-1)

        const body = new THREE.Group()
        body.position.y = 23
        const torso = capsule(7.2, 11, shirt)
        torso.position.y = 11.4
        const hem = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 7.9, 3, 14), shirtDark)
        hem.position.y = 5
        body.add(torso, hem)

        const mkArm = (side) => {
          const shoulder = new THREE.Group()
          shoulder.position.set(8.4 * side, 17.4, 0)
          const upper = capsule(2.3, 7, shirt)
          upper.position.y = -4.8
          const elbow = new THREE.Group()
          elbow.position.y = -9.2
          const fore = capsule(2, 6, skin)
          fore.position.y = -4.2
          const hand = sph(2.2, skin, 9, 7)
          hand.position.y = -8.2
          elbow.add(fore, hand)
          shoulder.add(upper, elbow)
          return { shoulder, elbow }
        }
        const armL = mkArm(1)
        const armR = mkArm(-1)
        body.add(armL.shoulder, armR.shoulder)

        const head = new THREE.Group()
        head.position.y = 26.5
        const skull = sph(7.4, skin, 16, 12)
        skull.scale.set(1, 1.06, 0.98)
        skull.position.y = 5.6
        const hairCap = sph(7.6, hair, 14, 10)
        hairCap.scale.set(1.02, 0.9, 1.02)
        hairCap.position.y = 6.8
        const hairBack = sph(6.8, hair, 12, 9)
        hairBack.scale.set(1, 1.1, 0.6)
        hairBack.position.set(0, 4.6, -2.4)
        const eyeL = sph(0.95, ink, 7, 5)
        eyeL.position.set(2.8, 6.4, 6.6)
        const eyeR = eyeL.clone()
        eyeR.position.x = -2.8
        const mouth = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.34, 6, 10, Math.PI), ink)
        mouth.rotation.z = Math.PI
        mouth.position.set(0, 3, 6.9)
        head.add(skull, hairCap, hairBack, eyeL, eyeR, mouth)
        body.add(head)

        guy.add(legL.hip, legR.hip, body)
        guy.rotation.order = 'YXZ' /* yaw dulu, lalu tip untuk berbaring */
        scene.add(guy)

        /* bayangan lembut mengikuti cowok */
        const shadow = new THREE.Mesh(
          new THREE.CircleGeometry(13, 22),
          new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 })
        )
        shadow.rotation.x = -Math.PI / 2
        shadow.position.y = 0.4
        scene.add(shadow)

        /* Zzz — sprite "z" melayang saat tidur */
        const zc = document.createElement('canvas')
        zc.width = zc.height = 64
        const zg = zc.getContext('2d')
        zg.font = 'bold 46px monospace'
        zg.fillStyle = '#e8ecff'
        zg.textAlign = 'center'
        zg.textBaseline = 'middle'
        zg.fillText('z', 32, 34)
        const zTex = new THREE.CanvasTexture(zc)
        for (let i = 0; i < 3; i++) {
          const sm = new THREE.SpriteMaterial({ map: zTex, transparent: true, opacity: 0 })
          const sp = new THREE.Sprite(sm)
          sp.scale.set(9, 9, 1)
          sp.userData.off = i / 3
          scene.add(sp)
          st.zzz.push(sp)
        }

        st.renderer = renderer
        st.scene = scene
        st.camera = camera
        st.guy = guy
        st.parts = { legL, legR, armL, armR, body, head, shadow }
        st.fireLight = fireLight
        st.laptopGlow = laptopGlow
      } catch (e) {
        /* WebGL gagal — host dibiarkan kosong, halaman tetap berfungsi */
        if (hostRef.current) hostRef.current.classList.add('is-hide')
      }
    }

    /* ---------- pose targets per state ---------- */
    const pose = {
      /* nilai target: posisi root, rotasi X root, yaw, dan sudut sendi */
      hipL: 0, hipR: 0, kneeL: 0, kneeR: 0,
      shLx: 0, shRx: 0, shLz: 0.12, shRz: -0.12,
      elL: -0.25, elR: -0.25,
      bodyX: 0, bodyY: 23, headX: 0
    }
    const setPose = (o) => Object.assign(pose, o)

    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      if (!active || !st.guy) return
      const dt = Math.min((now - lastT) / 1000 || 0.016, 0.05)
      lastT = now
      const t = now / 1000
      st.tState += dt

      /* ===== mesin status kehidupan ===== */
      if (st.state === ST.SIT) {
        setPose({
          hipL: -1.5, hipR: -1.5, kneeL: 1.52, kneeR: 1.52,
          shLx: -0.9, shRx: -0.9, shLz: 0.14, shRz: -0.14,
          elL: -0.7 + Math.sin(t * 9) * 0.14, elR: -0.7 + Math.sin(t * 9 + 1.4) * 0.14,
          bodyX: 0.14, bodyY: 23, headX: 0.34 + Math.sin(t * 2.2) * 0.03
        })
        st.pos.x = damp(st.pos.x, CHAIR.x, 8, dt)
        st.pos.z = damp(st.pos.z, CHAIR.z, 8, dt)
        st.pos.y = damp(st.pos.y, SIT_Y, 9, dt)
        st.rootRotX = 0
        st.yaw = lerpAngle(st.yaw, DESK_LOOK_YAW, 1 - Math.exp(-dt * 8))
        if (st.tState > DUR.SIT) next(ST.UP)
      } else if (st.state === ST.UP) {
        setPose({
          hipL: 0, hipR: 0, kneeL: 0.15, kneeR: 0.15,
          shLx: 0, shRx: 0, elL: -0.3, elR: -0.3,
          bodyX: 0.05, bodyY: 23, headX: 0
        })
        st.pos.y = damp(st.pos.y, 0, 9, dt)
        if (st.tState > DUR.UP) { st.from = { ...st.pos }; st.to = BED_SIDE; next(ST.GO_BED) }
      } else if (st.state === ST.GO_BED || st.state === ST.GO_FIRE || st.state === ST.GO_DESK) {
        walkToward(dt)
        if (st.tState > 0.4 && arrivi()) {
          if (st.state === ST.GO_BED) next(ST.LIE)
          else if (st.state === ST.GO_FIRE) next(ST.WARM)
          else next(ST.SIT)
        }
      } else if (st.state === ST.LIE) {
        const k = Math.min(1, st.tState / DUR.LIE)
        const e = 1 - Math.pow(1 - k, 3)
        st.pos.x = lerp(BED_SIDE.x, BED_LIE.x, e)
        st.pos.z = lerp(BED_SIDE.z, BED_LIE.z, e)
        st.pos.y = lerp(0, BED_LIE.y, e)
        st.rootRotX = -Math.PI / 2 * e
        setPose({
          hipL: 0.06, hipR: 0.06, kneeL: 0.12, kneeR: 0.12,
          shLx: 0.05, shRx: 0.05, shLz: 0.3, shRz: -0.3,
          elL: -0.15, elR: -0.15, bodyX: 0, bodyY: 23, headX: 0.1
        })
        st.yaw = lerpAngle(st.yaw, 0, 1 - Math.exp(-dt * 6))
        if (st.tState > DUR.LIE + 0.12) next(ST.SLEEP)
      } else if (st.state === ST.SLEEP) {
        const br = Math.sin(t * 1.6) * 0.5
        setPose({
          shLz: 0.3 + br * 0.04, shRz: -0.3 - br * 0.04,
          elL: -0.15 + br * 0.05, elR: -0.15 - br * 0.05,
          headX: 0.1 + br * 0.03
        })
        if (st.tState > DUR.SLEEP) next(ST.WAKE)
      } else if (st.state === ST.WAKE) {
        const k = Math.min(1, st.tState / DUR.WAKE)
        st.rootRotX = -Math.PI / 2 * (1 - k)
        st.pos.x = lerp(BED_LIE.x, BED_SIDE.x, k)
        st.pos.z = lerp(BED_LIE.z, BED_SIDE.z, k)
        st.pos.y = lerp(BED_LIE.y, 0, k)
        setPose({
          hipL: 0, hipR: 0, kneeL: 0.15, kneeR: 0.15,
          shLx: 0, shRx: 0, elL: -0.3, elR: -0.3, bodyX: 0.05, bodyY: 23, headX: 0
        })
        if (st.tState > DUR.WAKE) { st.from = { ...st.pos }; st.to = FIRE_SPOT; next(ST.GO_FIRE) }
      } else if (st.state === ST.WARM) {
        const rub = Math.sin(t * 3.1) * 0.09
        setPose({
          shLx: -1.18 + rub, shRx: -1.18 - rub, shLz: 0.3, shRz: -0.3,
          elL: -0.5 + rub * 0.7, elR: -0.5 - rub * 0.7,
          bodyX: 0.1, bodyY: 23 + Math.abs(Math.cos(t * 3.1)) * 0.5,
          headX: 0.12
        })
        st.yaw = lerpAngle(st.yaw, Math.atan2(FIRE_POS.x - st.pos.x, FIRE_POS.z - st.pos.z), 1 - Math.exp(-dt * 5))
        if (st.tState > DUR.WARM) { st.from = { ...st.pos }; st.to = CHAIR_APPROACH; next(ST.GO_DESK) }
      }

      /* ===== terapkan pose (dihaluskan — transisi antar status bebas jerk) ===== */
      const P = st.parts
      const G = st.guy
      const r = 1 - Math.exp(-dt * 10)
      P.legL.hip.rotation.x = damp(P.legL.hip.rotation.x, pose.hipL, 12, dt)
      P.legR.hip.rotation.x = damp(P.legR.hip.rotation.x, pose.hipR, 12, dt)
      P.legL.knee.rotation.x = damp(P.legL.knee.rotation.x, pose.kneeL, 12, dt)
      P.legR.knee.rotation.x = damp(P.legR.knee.rotation.x, pose.kneeR, 12, dt)
      P.armL.shoulder.rotation.x = damp(P.armL.shoulder.rotation.x, pose.shLx, 10, dt)
      P.armR.shoulder.rotation.x = damp(P.armR.shoulder.rotation.x, pose.shRx, 10, dt)
      P.armL.shoulder.rotation.z = damp(P.armL.shoulder.rotation.z, pose.shLz, 10, dt)
      P.armR.shoulder.rotation.z = damp(P.armR.shoulder.rotation.z, pose.shRz, 10, dt)
      P.armL.elbow.rotation.x = damp(P.armL.elbow.rotation.x, pose.elL, 10, dt)
      P.armR.elbow.rotation.x = damp(P.armR.elbow.rotation.x, pose.elR, 10, dt)
      P.body.rotation.x = damp(P.body.rotation.x, pose.bodyX, 8, dt)
      P.body.position.y = damp(P.body.position.y, pose.bodyY, 8, dt)
      P.head.rotation.x = damp(P.head.rotation.x, pose.headX, 8, dt)

      G.position.set(st.pos.x, st.pos.y, st.pos.z)
      G.rotation.y = st.yaw
      G.rotation.x = damp(G.rotation.x, st.rootRotX, 7, dt)

      /* bayangan */
      P.shadow.position.set(st.pos.x, 0.45, st.pos.z)
      const shScale = st.rootRotX < -0.4 ? 1.7 : 1
      P.shadow.scale.set(shScale, shScale, 1)
      P.shadow.material.opacity = st.rootRotX < -0.4 ? 0.12 : 0.28

      /* ===== api: lidah berkedip + percikan + cahaya ===== */
      st.flames.forEach((fl, i) => {
        const w = Math.sin(t * (11 + i * 2.7) + i * 2) * 0.16
        fl.scale.set(1 + w * 0.5, 1 + w, 1 + w * 0.5)
        fl.rotation.y = t * (0.8 + i * 0.4)
      })
      st.sparks.forEach((sp) => {
        const p = ((t * 0.5 + sp.userData.off) % 1)
        sp.position.set(
          FIRE_POS.x + Math.sin(t * 3 + sp.userData.off * 9) * 3 * sp.userData.sway,
          13 + p * 30,
          FIRE_POS.z + Math.cos(t * 2.6 + sp.userData.off * 7) * 3
        )
        sp.material.opacity = 0.85 * (1 - p)
      })
      st.fireLight.intensity = 1.55 + Math.sin(t * 11) * 0.3 + Math.sin(t * 23.7) * 0.16
      st.laptopGlow.intensity = 0.65 + Math.sin(t * 7.3) * 0.1

      /* ===== Zzz saat tidur ===== */
      st.zzz.forEach((sp) => {
        const on = st.state === ST.SLEEP
        const p = ((t * 0.36 + sp.userData.off) % 1)
        sp.material.opacity = on ? Math.sin(p * Math.PI) * 0.95 : Math.max(0, sp.material.opacity - dt * 3)
        if (on) {
          sp.position.set(BED_LIE.x - 4, BED_LIE.y + 16 + p * 22, BED_LIE.z - 12 - p * 4)
          const sc = 7 + p * 6
          sp.scale.set(sc, sc, 1)
        }
      })

      st.renderer.render(st.scene, st.camera)
    }

    const next = (s) => { st.state = s; st.tState = 0 }

    const arrivi = () => Math.hypot(st.to.x - st.pos.x, st.to.z - st.pos.z) < 2.4

    const walkToward = (dt) => {
      const dx = st.to.x - st.pos.x
      const dz = st.to.z - st.pos.z
      const d = Math.hypot(dx, dz)
      if (d > 1.6) {
        const step = Math.min(WALK_SPEED * dt, d)
        st.pos.x += (dx / d) * step
        st.pos.z += (dz / d) * step
        st.walkPhase += step * 0.11
        const sw = Math.sin(st.walkPhase)
        const cw = Math.cos(st.walkPhase)
        setPose({
          hipL: sw * 0.55, hipR: -sw * 0.55,
          kneeL: Math.max(0, Math.sin(st.walkPhase - 0.9)) * 1.0,
          kneeR: Math.max(0, Math.sin(st.walkPhase - 0.9 + Math.PI)) * 1.0,
          shLx: -sw * 0.4, shRx: sw * 0.4, shLz: 0.12, shRz: -0.12,
          elL: -0.35, elR: -0.35,
          bodyX: 0.06, bodyY: 23 + Math.abs(cw) * 1.1, headX: 0.02
        })
        st.yaw = lerpAngle(st.yaw, Math.atan2(dx, dz), 1 - Math.exp(-dt * 8))
      }
    }

    const io = new IntersectionObserver((en) => {
      active = en[0].isIntersecting
      if (active) lastT = performance.now()
    }, { rootMargin: '120px 0px' })
    io.observe(host)

    init()
    raf = requestAnimationFrame((n) => { lastT = n; loop(n) })

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      io.disconnect()
      if (st.renderer) {
        st.renderer.dispose()
        st.scene.traverse((o) => {
          if (o.geometry) o.geometry.dispose()
          if (o.material) {
            if (o.material.map) o.material.map.dispose()
            o.material.dispose()
          }
        })
      }
    }
  }, [])

  return (
    <div className="cabin3d" ref={hostRef} aria-hidden="true">
      <canvas ref={canvasRef} className="cabin-canvas" width={CW} height={CH} />
    </div>
  )
}

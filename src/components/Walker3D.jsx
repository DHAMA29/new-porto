import React, { useEffect, useRef } from 'react'

/* ==========================================================================
   WALKER 3D (v24) — mahasiswa 3D REALISTIS, ANTI MUNDUR & ANTI TERTINGGAL:
   - v24 FIX "jalan mundur":
     · arah hadap diambil dari ARAH GERAK sebenarnya (maju = mundur di jalan
       tetap menghadap arah jalan itu), dan
     · langkah dikunci ke JARAK (stride penuh, tanpa intensitas mengecil):
       kaki menapak per jarak tempuh — badan tidak lagi “meluncur/moonwalk”
       saat scroll pelan.
   - v24 LOMPAT MERAYAKAN: begitu melewati garis finish (prog ≥ 0.982)
     mahasiswa melompat 2× dengan tangan ke atas, lalu berdiri senang.
   - v24 TENGAH LAYAR: target progres dibalik dari posisi layar oleh Journey
     (ujung jalan selalu ~54% tinggi viewport) — walker tidak mungkin
     tertinggal di luar layar.
   - Material MeshStandard + rim hangat + counter-rotation pinggul/bahu +
     phase-lag tangan + antisipasi kepala + napas idle tetap.
   - fallback: badge toga 2D bila WebGL gagal.
   ========================================================================== */

const CW = 320  // lebar kanvas (px CSS)
const CH = 380  // tinggi kanvas
const SAMPLE = 10 // jarak sampel arah hadap (px path)

export default function Walker3D({ trackRef, roadRef, progRef }) {
  const hostRef = useRef(null)   // div kecil penampung canvas (diposisikan)
  const canvasRef = useRef(null)
  const badgeRef = useRef(null)  // fallback 2D

  /* v22: walker TIDAK lagi punya useScroll sendiri — useScroll dengan
     target ref ternyata fall-back ke window (memetakan seluruh halaman,
     bukan trek) → walker selalu tertinggal jauh dari ujung jalan (bug lama
     "mahasiswa ketinggalan saat scroll"). Kini walker membaca PROGRES JALAN
     langsung dari Journey (progRef) — selalu persis di ujung yang menyala. */

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || !trackRef.current) return

    let disposed = false
    let raf = null
    let active = false
    let inited = false
    const st = {
      pathLen: 0,
      lastLen: -1,
      prog: 0,        // nilai yang mengikuti target (rate tinggi — anti telat)
      target: 0,      // target mentah dari progres jalan (dibalik dari layar)
      walkPhase: 0,
      yaw: 0,
      yawT: 0,
      lastYaw: 0,
      frames: 0,
      gait: 0,        // v24: 0 diam (napas) → 1 berjalan stride penuh
      celebrating: false,
      celebT: 0,
      armed: true,    // v24: siap memicu lompatan finish (reset saat < 0.9)
      ground: { x: CW / 2, y: CH * 0.7 }, // proyeksi titik tanah → px kanvas
      THREE: null,
      renderer: null,
      scene: null,
      camera: null,
      student: null,
      parts: null
    }

    /* v22: target dibaca langsung dari progres jalan (progRef) di tiap frame */
    const posAt = (len, out) => {
      const path = roadRef.current
      if (!path || st.pathLen < 10) return null
      const p = path.getPointAtLength(Math.max(0, Math.min(st.pathLen, len)))
      out.x = p.x
      out.y = p.y
      return out
    }

    /* ---------- bangun karakter: MEMBULAT & proporsional ---------- */
    const buildStudent = (THREE) => {
      /* v22: MeshStandard — respons cahaya lebih lembut/realistis */
      const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, metalness: 0 })
      const M = {
        hoodie: mat(0x1e45fc),
        hoodieDark: mat(0x1638c9),
        pants: mat(0x2b2e3a),
        skin: mat(0xf3c08b),
        hair: mat(0x23201c),
        pack: mat(0xf97316),
        packDark: mat(0xd85f07),
        cap: mat(0x17171b),
        gold: mat(0xffd400),
        shoe: mat(0xf2f0e9),
        ink: mat(0x1c1917)
      }
      const sph = (r, m, w = 14, h = 12) => new THREE.Mesh(new THREE.SphereGeometry(r, w, h), m)
      const cyl = (rt, rb, h, m, seg = 12) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m)
      const capsule = (r, h, m) => new THREE.Mesh(new THREE.CapsuleGeometry(r, h, 6, 14), m)

      const student = new THREE.Group()

      /* ---- kaki 2 ruas: pinggul → paha → lutut → betis → sepatu ---- */
      const mkLeg = (side) => {
        const hip = new THREE.Group()
        hip.position.set(5.2 * side, 30.5, 0)
        const thigh = capsule(3.5, 13, M.pants)
        thigh.position.y = -7.6
        const knee = new THREE.Group()
        knee.position.y = -15.2
        const shin = capsule(3.0, 11.5, M.pants)
        shin.position.y = -7.4
        const shoe = new THREE.Group()
        shoe.position.y = -14.6
        const shoeBody = sph(3.6, M.shoe, 12, 10)
        shoeBody.scale.set(1, 0.78, 1.5)
        shoeBody.position.z = 1.1
        const toe = sph(2.4, M.shoe, 10, 8)
        toe.scale.set(1, 0.6, 1.3)
        toe.position.set(0, -0.7, 4.2)
        shoe.add(shoeBody, toe)
        knee.add(shin, shoe)
        hip.add(thigh, knee)
        return { hip, knee, shoe }
      }
      const legL = mkLeg(1)
      const legR = mkLeg(-1)

      /* ---- badan: torso kapsul hoodie + hood + ransel ---- */
      const body = new THREE.Group()
      body.position.y = 30.5
      const torso = capsule(9.6, 14.5, M.hoodie)
      torso.position.y = 13.2
      const hem = cyl(9.9, 10.4, 3.4, M.hoodieDark, 16)
      hem.position.y = 5.4
      /* hood terlipat di belakang leher */
      const hood = sph(6.4, M.hoodieDark, 12, 10)
      hood.scale.set(1.25, 0.72, 0.9)
      hood.position.set(0, 21.6, -5.2)
      /* kantong depan */
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(9, 4.6, 1.6), M.hoodieDark)
      pocket.position.set(0, 9.6, 9.4)
      /* ransel oranye — rounded */
      const pack = sph(8.2, M.pack, 14, 12)
      pack.scale.set(1, 1.28, 0.62)
      pack.position.set(0, 15.4, -10.6)
      const packFlap = sph(7.6, M.packDark, 12, 10)
      packFlap.scale.set(0.94, 0.5, 0.5)
      packFlap.position.set(0, 22.2, -10.2)
      /* tali ransel di dada */
      const strapL = cyl(0.9, 0.9, 14, M.packDark, 8)
      strapL.position.set(6.4, 14, 5.6)
      strapL.rotation.z = 0.2
      const strapR = cyl(0.9, 0.9, 14, M.packDark, 8)
      strapR.position.set(-6.4, 14, 5.6)
      strapR.rotation.z = -0.2
      body.add(torso, hem, hood, pocket, pack, packFlap, strapL, strapR)

      /* ---- lengan 2 ruas: bahu → lengan atas → siku → forear → tangan ---- */
      const mkArm = (side) => {
        const shoulder = new THREE.Group()
        shoulder.position.set(10.2 * side, 20.6, 0)
        const upper = capsule(2.9, 9.5, M.hoodie)
        upper.position.y = -6.2
        const elbow = new THREE.Group()
        elbow.position.y = -11.6
        const fore = capsule(2.5, 8, M.hoodie)
        fore.position.y = -5.4
        const hand = sph(2.8, M.skin, 10, 8)
        hand.position.y = -10.4
        elbow.add(fore, hand)
        shoulder.add(upper, elbow)
        return { shoulder, elbow }
      }
      const armL = mkArm(1)
      const armR = mkArm(-1)

      /* ---- kepala: sphere + rambut + wajah + topi wisuda ---- */
      const head = new THREE.Group()
      head.position.y = 34.4
      const skull = sph(10.2, M.skin, 18, 14)
      skull.scale.set(1, 1.06, 0.98)
      skull.position.y = 8.6
      /* rambut: kubah + poni + belakang */
      const hairCap = sph(10.5, M.hair, 16, 12)
      hairCap.scale.set(1.02, 0.86, 1.02)
      hairCap.position.y = 10.4
      const hairBack = sph(9.4, M.hair, 14, 10)
      hairBack.scale.set(1, 1.15, 0.62)
      hairBack.position.set(0, 7.8, -3.4)
      const bang = sph(6.8, M.hair, 12, 8)
      bang.scale.set(1.35, 0.5, 0.55)
      bang.position.set(0, 13.6, 5.8)
      /* telinga */
      const earL = sph(1.9, M.skin, 8, 6)
      earL.position.set(9.9, 8.2, 0.4)
      earL.scale.set(0.6, 1, 0.8)
      const earR = earL.clone()
      earR.position.x = -9.9
      /* wajah: mata + alis + mulit senyum halus */
      const eyeL = sph(1.25, M.ink, 8, 6)
      eyeL.position.set(3.7, 9.6, 9.2)
      const eyeR = sph(1.25, M.ink, 8, 6)
      eyeR.position.set(-3.7, 9.6, 9.2)
      const glintL = sph(0.42, M.shoe, 6, 4)
      glintL.position.set(4.15, 10.1, 10.05)
      const glintR = sph(0.42, M.shoe, 6, 4)
      glintR.position.set(-3.25, 10.1, 10.05)
      const browL = cyl(0.42, 0.42, 3.6, M.hair, 6)
      browL.rotation.z = Math.PI / 2 - 0.12
      browL.position.set(3.7, 12.2, 9.7)
      const browR = browL.clone()
      browR.rotation.z = Math.PI / 2 + 0.12
      browR.position.x = -3.7
      const mouth = new THREE.Mesh(
        new THREE.TorusGeometry(1.7, 0.42, 6, 12, Math.PI),
        M.ink
      )
      mouth.rotation.z = Math.PI
      mouth.position.set(0, 5.6, 9.6)
      /* topi wisuda */
      const capCrown = cyl(6.6, 7.4, 4.6, M.cap, 16)
      capCrown.position.y = 18.4
      const board = new THREE.Mesh(new THREE.BoxGeometry(22.5, 1.5, 22.5), M.cap)
      board.position.y = 21.4
      board.rotation.y = Math.PI / 4
      const btn = sph(1.15, M.gold, 8, 6)
      btn.position.y = 22.6
      /* tali topi — berayun seperti pendulum */
      const tassel = new THREE.Group()
      tassel.position.set(7.4, 21.2, 7.4)
      const cord = cyl(0.4, 0.4, 9, M.gold, 6)
      cord.position.y = -4.5
      const tuft = sph(1.5, M.gold, 8, 6)
      tuft.scale.set(1, 1.7, 1)
      tuft.position.y = -9.6
      tassel.add(cord, tuft)
      head.add(skull, hairCap, hairBack, bang, earL, earR, eyeL, eyeR, glintL, glintR, browL, browR, mouth, capCrown, board, btn, tassel)

      body.add(armL.shoulder, armR.shoulder)
      student.add(legL.hip, legR.hip, body)
      body.add(head)

      /* bayangan lembut di kaki */
      const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(15, 26),
        new THREE.MeshBasicMaterial({ color: 0x121212, transparent: true, opacity: 0.16 })
      )
      shadow.rotation.x = -Math.PI / 2
      shadow.position.y = 0.25

      return { student, shadow, legL, legR, armL, armR, body, head, tassel }
    }

    /* ---------- init three (dipanggil sekali, lazy) ---------- */
    const init = async () => {
      if (inited || disposed) return
      inited = true
      try {
        const THREE = await import('three')
        if (disposed) return
        st.THREE = THREE

        const renderer = new THREE.WebGLRenderer({
          canvas: canvasRef.current,
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance'
        })
        renderer.setClearColor(0x000000, 0)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
        renderer.setSize(CW, CH)

        const scene = new THREE.Scene()
        const camera = new THREE.OrthographicCamera(-CW / 2, CW / 2, CH / 2, -CH / 2, 1, 1400)
        camera.position.set(0, 320, 300)
        camera.lookAt(0, 42, 0)

        scene.add(new THREE.HemisphereLight(0xffffff, 0xcfd4e0, 1.0))
        const sun = new THREE.DirectionalLight(0xffffff, 0.85)
        sun.position.set(80, 150, 70)
        scene.add(sun)
        const fill = new THREE.DirectionalLight(0xdfe8ff, 0.3)
        fill.position.set(-90, 60, -40)
        scene.add(fill)
        /* v22: rim hangat dari belakang — memisahkan karakter dari latar */
        const rim = new THREE.DirectionalLight(0xffe7c4, 0.55)
        rim.position.set(-40, 120, -160)
        scene.add(rim)

        const built = buildStudent(THREE)
        scene.add(built.student, built.shadow)
        st.renderer = renderer
        st.scene = scene
        st.camera = camera
        st.student = built.student
        st.parts = built

        /* proyeksikan titik tanah (0,0,0) → px kanvas, supaya kaki
           karakter TEPAT menempel pada garis jalan (bukan mendekati).
           v23 FIX: panggil updateMatrixWorld dulu — tanpa ini
           matrixWorldInverse belum memuat rotasi lookAt, proyeksi
           melenceng ~290px (bug "mahasiswa tidak terlihat / melayang
           di samping jalan"). */
        camera.updateMatrixWorld(true)
        const gp = new THREE.Vector3(0, 0, 0).project(camera)
        st.ground.x = (gp.x * 0.5 + 0.5) * CW
        st.ground.y = (-gp.y * 0.5 + 0.5) * CH
      } catch (e) {
        /* WebGL tidak tersedia → fallback 2D */
        if (hostRef.current) hostRef.current.classList.add('is-fallback')
      }
    }

    const refreshLen = () => {
      if (roadRef.current) st.pathLen = roadRef.current.getTotalLength() || 0
    }

    /* ---------- loop ---------- */
    const a = { x: 0, y: 0 }
    const b = { x: 0, y: 0 }
    let lastT = 0

    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      if (!active) return
      const dt = Math.min((now - lastT) / 1000 || 0.016, 0.05)
      lastT = now
      st.frames++

      if (st.frames % 120 === 0) refreshLen()
      if (!roadRef.current || st.pathLen < 10) return

      /* target = progres jalan (dibalik dari posisi layar oleh Journey) */
      if (progRef && progRef.current !== undefined) st.target = progRef.current

      /* --- follow RATE TINGGI: progres jalan SUDAH dihaluskan oleh Journey.
         Smoothing kedua justru membuat walker tertinggal dari ujung jalan
         (bug lama). Cukup lerp cepat untuk menghaluskan sisi diskontinu. --- */
      const err = st.target - st.prog
      st.prog += err * (1 - Math.exp(-dt * 16))
      const v = st.prog
      const len = v * st.pathLen

      /* jarak tempuh BERTANDA — dasar arah hadap & penguncian langkah */
      const moved = st.lastLen < 0 ? 0 : len - st.lastLen
      st.lastLen = len

      if (!posAt(len, a)) return
      /* arah hadap = ARAH GERAK (v24): maju → sampel di depan; mundur (scroll
         balik) → sampel di belakang. Karakter selalu menghadap jalan yang
         ditempuh, tidak pernah “jalan mundur”. */
      const dirSgn = moved < -0.001 ? -1 : 1
      let dx
      let dy
      const sampLen = len + dirSgn * SAMPLE
      if (sampLen >= 0 && sampLen <= st.pathLen) {
        posAt(sampLen, b)
        dx = b.x - a.x
        dy = b.y - a.y
      } else {
        posAt(len - dirSgn * SAMPLE, b)
        dx = a.x - b.x
        dy = a.y - b.y
      }
      const dl = Math.hypot(dx, dy) || 1
      dx /= dl
      dy /= dl

      /* posisikan kanvas: titik jalan = proyeksi titik tanah karakter.
         v23: tampil begitu jalan dibangun — mahasiswa berdiri diam di START
         sejak awal (tidak pernah "hilang"). */
      const tx = a.x - st.ground.x
      const ty = a.y - st.ground.y
      if (hostRef.current) {
        hostRef.current.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`
        hostRef.current.style.opacity = st.pathLen > 10 ? '1' : '0'
      }

      /* langkah dikunci ke JARAK (v24): fase maju per jarak tempuh, mundur
         saat jalan digulir balik — kaki selalu menapak, tidak meluncur.
         0.085 rad/px ≈ panjang langkah alami untuk skala karakter ini. */
      st.walkPhase += moved * 0.085

      /* intensitas gait: penuh saat benar-benar bergerak, napas saat diam.
         TIDAK lagi diskalakan kecepatan (sumber “moonwalk” versi lama). */
      const spd = Math.abs(moved) / Math.max(dt, 0.001)
      st.gait += ((spd > 6 ? 1 : 0) - st.gait) * (1 - Math.exp(-dt * 7))

      /* arah hadap (yaw) dihaluskan — model menghadap +z;
         v22: rate adaptif — kecil = mantap, besar = cepat mengejar */
      st.yawT = Math.atan2(dx, dy)
      let dYaw = st.yawT - st.yaw
      while (dYaw > Math.PI) dYaw -= Math.PI * 2
      while (dYaw < -Math.PI) dYaw += Math.PI * 2
      st.yaw += dYaw * (1 - Math.exp(-dt * (4.5 + Math.min(Math.abs(dYaw) * 8, 12))))

      const walk = st.gait // 0 diam → 1 berjalan (stride penuh)

      /* v26: LOMPAT MERAYAKAN — hanya saat UJUNG JALAN BENAR-BENAR di garis
         finish (v lama 0.982 memicu lompatan saat mahasiswa masih ~130px
         DI DEPAN gerbang = bug "auto jump ketika mendekati garis finish") */
      if (!st.celebrating && st.armed && v > 0.998) {
        st.celebrating = true
        st.celebT = 0
        st.armed = false
      }
      if (v < 0.9) st.armed = true
      if (st.celebrating) {
        st.celebT += dt
        /* v25: sedikit lebih lama supaya jelas terlihat saat hold zone */
        if (st.celebT > 3.1) {
          st.celebrating = false
        }
      }

      if (st.student) {
        const P = st.parts
        st.student.rotation.y = st.yaw

        if (st.celebrating) {
          /* ---- v24: pose MERAYAKAN — dua lompatan, tangan ke atas ---- */
          const ct = st.celebT
          const hop = ct < 1.7 ? Math.abs(Math.sin((ct / 0.85) * Math.PI)) * 13 : 0
          st.student.position.y = hop
          const air = hop / 13
          const up = Math.min(1, ct * 3.2)
          P.armL.shoulder.rotation.x = 0
          P.armR.shoulder.rotation.x = 0
          P.armL.shoulder.rotation.z = 0.1 + 2.35 * up
          P.armR.shoulder.rotation.z = -0.1 - 2.35 * up
          P.armL.elbow.rotation.x = -0.25
          P.armR.elbow.rotation.x = -0.25
          P.legL.hip.rotation.x = -0.5 * air
          P.legR.hip.rotation.x = -0.5 * air
          P.legL.knee.rotation.x = 1.15 * air
          P.legR.knee.rotation.x = 1.15 * air
          P.legL.shoe.rotation.x = 0.3 * air
          P.legR.shoe.rotation.x = 0.3 * air
          P.body.position.y = 30.5
          P.body.rotation.x = -0.06 * up
          P.body.rotation.z = Math.sin(ct * 9) * 0.07 * air
          P.body.rotation.y = 0
          P.head.rotation.y = 0
          P.head.rotation.z = Math.sin(ct * 9 + 1) * 0.05 * air
          P.head.rotation.x = -0.1 * up
          P.tassel.rotation.x = 0.9
          P.tassel.rotation.z = Math.sin(ct * 9) * 0.4
          P.tassel.rotation.y = 0
          st.student.rotation.z = Math.sin(ct * 4.5) * 0.05
          const sh = 1 - air * 0.1
          P.shadow.scale.set(sh, sh, 1)
          st.renderer.render(st.scene, st.camera)
        } else {
        st.student.position.y = 0
        st.student.rotation.z = 0
        /* v23: MIRING ke arah belokan (banking) — mengikuti laju putaran yaw
           yang dihaluskan; badan terasa berat berbelok seperti orang asli */
        const yawRate = (st.yaw - st.lastYaw) / Math.max(dt, 0.001)
        st.lastYaw = st.yaw
        const bank = Math.max(-0.16, Math.min(0.16, yawRate * 0.055))
        st.student.rotation.z += (bank - st.student.rotation.z) * (1 - Math.exp(-dt * 6))
        const ph = st.walkPhase

        /* kaki: pinggul berayun + pelvis berputar (v22 counter-rotation),
           lutut menekuk saat kaki diangkat — amplitudo dari gait (v24) */
        const hipL = Math.sin(ph) * 0.58 * walk
        const hipR = Math.sin(ph + Math.PI) * 0.58 * walk
        P.legL.hip.rotation.x = hipL
        P.legR.hip.rotation.x = hipR
        P.legL.hip.rotation.y = Math.sin(ph) * 0.07 * walk
        P.legR.hip.rotation.y = Math.sin(ph + Math.PI) * 0.07 * walk
        P.legL.knee.rotation.x = Math.max(0, Math.sin(ph - 0.9)) * 1.12 * walk
        P.legR.knee.rotation.x = Math.max(0, Math.sin(ph - 0.9 + Math.PI)) * 1.12 * walk
        /* pergelangan kaki — kaki mengikuti ayunan paha dengan sedikit
           jeda (toe-off / heel-strike sederhana) */
        P.legL.shoe.rotation.x = Math.max(-0.45, Math.min(0.4, -hipL * 0.55 + Math.max(0, Math.sin(ph - 1.5)) * 0.3))
        P.legR.shoe.rotation.x = Math.max(-0.45, Math.min(0.4, -hipR * 0.55 + Math.max(0, Math.sin(ph - 1.5 + Math.PI)) * 0.3))

        /* tangan berlawanan kaki dengan PHASE LAG (v22: tertinggal natural),
           siku menekuk lebih dalam saat lengan maju */
        P.armL.shoulder.rotation.x = -Math.sin(ph + 0.24) * 0.52 * walk
        P.armR.shoulder.rotation.x = Math.sin(ph + 0.24) * 0.52 * walk
        P.armL.shoulder.rotation.z = 0.1
        P.armR.shoulder.rotation.z = -0.1
        P.armL.elbow.rotation.x = -0.3 - Math.max(0, Math.sin(ph + 0.24)) * 0.5 * walk
        P.armR.elbow.rotation.x = -0.3 - Math.max(0, Math.sin(ph + 0.24 + Math.PI)) * 0.5 * walk

        /* badan: bob + condong maju + goyang pinggul; torso kontra pinggul;
           saat diam: NAPAS halus (v22 idle breathing) */
        const bob = Math.abs(Math.cos(ph)) * 2.0 * walk
        const breath = Math.sin(now / 850) * 0.6 * (1 - walk)
        P.body.position.y = 30.5 + bob + breath
        P.body.rotation.x = 0.05 + Math.min(spd * 0.00042, 0.1) * walk
        P.body.rotation.z = Math.sin(ph) * 0.055 * walk
        P.body.rotation.y = -Math.sin(ph) * 0.075 * walk

        /* kepala: menyanggah stabil + MENGINTIP ke arah belokan sebelum
           badan selesai berputar (v22 antisipasi) */
        let lead = st.yawT - st.yaw
        while (lead > Math.PI) lead -= Math.PI * 2
        while (lead < -Math.PI) lead += Math.PI * 2
        const headLead = Math.max(-0.55, Math.min(0.55, lead * 1.6))
        P.head.rotation.y = headLead * 0.8
        P.head.rotation.z = -Math.sin(ph) * 0.03 * walk
        P.head.rotation.x = -0.04 - Math.min(spd * 0.0002, 0.05) + breath * 0.02

        /* tali topi: pendulum + ikut belokan (v22) */
        const swing = Math.sin(now / 260) * 0.28 * walk + Math.sin(ph) * 0.16
        P.tassel.rotation.x = 0.5 + swing * 0.5
        P.tassel.rotation.z = swing
        P.tassel.rotation.y = -headLead * 0.6

        /* bayangan mengecil saat badan naik */
        const sh = 1 - (bob + Math.max(0, breath)) * 0.014
        P.shadow.scale.set(sh, sh, 1)
        st.renderer.render(st.scene, st.camera)
        }
      } else if (badgeRef.current) {
        badgeRef.current.style.transform = `translate(${(CW / 2).toFixed(0)}px, ${(CH * 0.66).toFixed(0)}px) translate(-50%, -100%)`
      }
    }

    refreshLen()
    window.addEventListener('load', refreshLen)
    const onRoad = () => { refreshLen(); st.lastLen = -1 }
    const track = trackRef.current
    track.addEventListener('road:rebuilt', onRoad)

    const io = new IntersectionObserver(
      (en) => {
        active = en[0].isIntersecting
        if (active) lastT = performance.now()
      },
      { rootMargin: '700px 0px' }
    )
    io.observe(track)

    /* v23: init SEJAK MOUNT — model 3D siap sebelum pengguna tiba;
       render tetap hanya berjalan saat trek terlihat (active). */
    init()

    raf = requestAnimationFrame(loop)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      io.disconnect()
      track.removeEventListener('road:rebuilt', onRoad)
      window.removeEventListener('load', refreshLen)
      if (st.renderer) {
        st.renderer.dispose()
        st.scene.traverse((o) => {
          if (o.geometry) o.geometry.dispose()
          if (o.material) o.material.dispose()
        })
      }
    }
  }, [roadRef, trackRef, progRef])

  return (
    <div className="walker3d" ref={hostRef} aria-hidden="true">
      <canvas ref={canvasRef} className="wk-canvas" width={CW} height={CH} />
      {/* fallback 2D bila WebGL tidak tersedia */}
      <span ref={badgeRef} className="wk-badge">
        <svg viewBox="0 0 48 48" fill="none">
          <circle cx="24" cy="28" r="13" fill="#F3C08B" />
          <path d="M11 26 L24 19 L37 26 L24 33 Z" fill="#17171B" />
          <path d="M23 33 v6" stroke="#17171B" strokeWidth="2" />
          <circle cx="24" cy="41" r="2" fill="#FFD400" />
          <path d="M34 27 v8" stroke="#FFD400" strokeWidth="2" />
        </svg>
      </span>
    </div>
  )
}

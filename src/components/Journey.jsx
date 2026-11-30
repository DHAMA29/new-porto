import React, { useEffect, useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import { JOURNEY } from '../data/content.js'
import { TitleMask, Doodle, FloatDoodle } from './Doodles.jsx'
import WaveDivider from './WaveDivider.jsx'

/* v41 PERF: Walker3D (satu-satunya pemakai three.js — ±150KB gzipped)
   di-CODE-SPLIT. Chunk three.js baru diunduh saat peta perjalanan
   mendekati viewport (margin 1600px, sekali saja) — muat awal situs
   jadi jauh lebih ringan. Elemen & animasi walker TIDAK berubah. */
const Walker3D = React.lazy(() => import('./Walker3D.jsx'))

/* ==========================================================================
   JOURNEY v24 — "PETA PERJALANAN" — halaman SANGAT PANJANG bergaya peta.
   - v24 MAHASISWA 3D SELALU DI TENGAH LAYAR: progres jalan tidak lagi
     dipetakan dari rasio scroll, melainkan DIBALIK dari posisi layar —
     tiap frame dicari panjang jalan yang titiknya berada di ~54% tinggi
     viewport (tabel lookup panjang→Y). Ujung jalan + mahasiswa selalu
     tepat di tengah layar saat menggulir; mustahil tertinggal/terlewat.
   - v24 GARIS FINISH LEBIH JAUH: ekor jalan dipanjangkan ±560px DI BAWAH
     pemberhentian terakhir + bantalan bawah trek diperbesar — gerbang
     FINISH tidak lagi menutupi teks stop 06 "You Are Here".
   - Latar bergaya PETA: kisi koordinat, kompas, stempel, label derajat.
   - Jalan mulai TERISI hanya setelah trek masuk area tengah viewport —
     garis tidak pernah terlihat menggambar di balik tirai transisi.
   - Cerita tiap pemberhentian MUNCUL OTOMATIS saat dilewati.
   ========================================================================== */

function Stop({ s, i, nodeRef, hostRef }) {
  const left = i % 2 === 0

  return (
    <motion.article
      className={'stop stop--' + (left ? 'left' : 'right')}
      ref={hostRef}
      style={{ '--acc': s.accent }}
      initial={{ opacity: 0, y: 34 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-26%' }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.span
        className="stop-node"
        ref={nodeRef}
        initial={{ scale: 0 }}
        whileInView={{ scale: 1 }}
        viewport={{ once: true, margin: '-26%' }}
        transition={{ type: 'spring', mass: 0.6, stiffness: 220, damping: 14, delay: 0.15 }}
      />
      <div className="stop-body">
        <div className="stop-head">
          <span className="stop-step">[{s.step}]</span>
          <span className="stop-ico" aria-hidden="true">
            <Doodle kind={s.icon || 'star'} color={s.accent} size={22} strokeWidth={2} />
          </span>
          {s.flag && <span className="stop-flag">{s.flag}</span>}
        </div>
        {/* judul + tag — muncul saat masuk layar */}
        <motion.h3
          className="stop-title"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-26%' }}
          transition={{ delay: 0.2, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          {s.title}
        </motion.h3>
        <motion.span
          className="stop-tag"
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-26%' }}
          transition={{ delay: 0.32, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          {s.tag}
        </motion.span>
        {/* cerita — muncul OTOMATIS ketika dilewati mahasiswa 3D
            (ruang sudah dipesan → jalan tidak bergeser) */}
        <div className="stop-story">
          <span className="stop-story-tail" aria-hidden="true" />
          <p className="stop-desc">{s.desc}</p>
          <span className="stop-story-cta">
            <i className="stop-story-dot" />
            passed · {s.step}
          </span>
        </div>
      </div>
    </motion.article>
  )
}

export default function Journey() {
  const trackRef = useRef(null)
  const svgRef = useRef(null)
  const casingRef = useRef(null)
  const roadRef = useRef(null)
  const maskRef = useRef(null)
  const dashRef = useRef(null)
  const nodeRefs = useRef([])
  const stopRefs = useRef([])
  const startFlagRef = useRef(null)
  const finGateRef = useRef(null)
  const st = useRef({ len: 0, prog: 0, target: 0, visible: false, built: false, stopLens: [], yTable: [], trackPageTop: null, frames: 0, holding: false })
  /* v22: progres jalan dibagikan ke Walker3D — walker mengikuti UJUNG JALAN
     yang menyala (v24: ujung jalan SELALU di tengah layar). */
  const progRef = useRef(0)
  /* v41 PERF: gerbang muat-malas Walker3D — true begitu peta mendekati
     viewport (1600px, sekali saja) → chunk three.js baru diunduh */
  const roadNear = useInView(svgRef, { once: true, margin: '1600px' })

  /* v24: panjang jalan pada suatu koordinat-Y (track) — dari tabel lookup.
     Y jalan monoton naik (berkelok kiri-kanan saja), jadi cukup cari biner
     + interpolasi linier antar dua sampel terdekat. */
  const lenAtY = (y) => {
    const tbl = st.current.yTable
    if (!tbl.length) return 0
    if (y <= tbl[0].y) return tbl[0].l
    const last = tbl[tbl.length - 1]
    if (y >= last.y) return last.l
    let lo = 0
    let hi = tbl.length - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (tbl[mid].y < y) lo = mid
      else hi = mid
    }
    const a = tbl[lo]
    const b = tbl[hi]
    const t = (y - a.y) / Math.max(1e-6, b.y - a.y)
    return a.l + t * (b.l - a.l)
  }

  /* ---------- ukur node → bangun path jalan berkelok ---------- */
  useEffect(() => {
    const track = trackRef.current
    if (!track) return

    const measure = () => {
      const svg = svgRef.current
      const road = roadRef.current
      if (!svg || !road || track.offsetWidth < 10) return

      /* pakai offset* (layout) — tidak terpengaruh transform animasi masuk */
      const pts = []
      nodeRefs.current.forEach((n) => {
        if (!n) return
        const host = n.offsetParent // article.stop
        const hx = host ? host.offsetLeft : 0
        const hy = host ? host.offsetTop : 0
        pts.push({
          x: hx + n.offsetLeft + n.offsetWidth / 2,
          y: hy + n.offsetTop + n.offsetHeight / 2
        })
      })
      if (pts.length < 2) return

      const first = pts[0]
      const last = pts[pts.length - 1]

      /* jalan BERKELOK: sisipkan titik belok di tengah tiap segmen,
         bergantian kiri-kanan dari poros tengah — seperti jalan berliku */
      const cx = first.x
      const tw = track.offsetWidth
      const sway = tw < 620 ? 13 : tw * 0.062
      const all = [{ x: cx + sway * 0.7, y: first.y - 150 }]
      for (let i = 0; i < pts.length; i++) {
        all.push(pts[i])
        if (i < pts.length - 1) {
          const dir = i % 2 === 0 ? -1 : 1
          all.push({
            x: cx + dir * sway,
            y: (pts[i].y + pts[i + 1].y) / 2 + 6
          })
        }
      }
      /* v24: ekor jalan DIPANJANGKAN LEBIH JAUH lagi (±560px di bawah node
         terakhir + bantalan bawah trek besar) — gerbang FINISH berdiri
         PASTI LEBIH BAWAH dari teks stop 06, tidak menutupinya. */
      all.push({ x: last.x + sway * 0.6, y: Math.min(last.y + 560, track.offsetHeight - 26) })

      /* catmull-rom → bezier: jalan melengkung halus antar pemberhentian */
      let d = `M ${all[0].x.toFixed(1)} ${all[0].y.toFixed(1)}`
      for (let i = 0; i < all.length - 1; i++) {
        const p0 = all[Math.max(0, i - 1)]
        const p1 = all[i]
        const p2 = all[i + 1]
        const p3 = all[Math.min(all.length - 1, i + 2)]
        const c1x = p1.x + (p2.x - p0.x) / 6
        const c1y = p1.y + (p2.y - p0.y) / 6
        const c2x = p2.x - (p3.x - p1.x) / 6
        const c2y = p2.y - (p3.y - p1.y) / 6
        d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
      }

      svg.setAttribute('viewBox', `0 0 ${Math.round(track.offsetWidth)} ${Math.round(track.offsetHeight)}`)
      ;[casingRef, roadRef, maskRef, dashRef].forEach((r) => {
        if (r.current) r.current.setAttribute('d', d)
      })
      st.current.len = road.getTotalLength()

      /* v25 HOLD ZONE: sticky-top dihitung JS (tinggi layar - tinggi trek)
         supaya ujung bawah trek MENEMPEL di dasar viewport selama ruang
         gulir ekstra di journey-hold — scroll terasa tertahan sedikit
         setelah finish, mahasiswa 3D terlihat merayakan. */
      track.style.top = window.innerHeight - track.offsetHeight + 'px'

      /* panjang path di tiap pemberhentian → untuk deteksi "sudah dilewati"
         (cari sampel terdekat dengan titik node) */
      const L = st.current.len
      const NS = 260
      const stopLens = []
      for (let k = 0; k < pts.length; k++) {
        let bestLen = 0
        let bestD = Infinity
        for (let s = 0; s <= NS; s++) {
          const l = (s / NS) * L
          const sp = road.getPointAtLength(l)
          const dd = (sp.x - pts[k].x) ** 2 + (sp.y - pts[k].y) ** 2
          if (dd < bestD) {
            bestD = dd
            bestLen = l
          }
        }
        stopLens.push(bestLen)
      }
      st.current.stopLens = stopLens

      /* v24: tabel lookup panjang→Y (untuk pembalikan posisi layar) +
         posisi atas trek di koordinat halaman (stabil terhadap scroll) */
      const MT = 240
      const yTable = []
      for (let k = 0; k <= MT; k++) {
        const l = (k / MT) * L
        yTable.push({ l, y: road.getPointAtLength(l).y })
      }
      st.current.yTable = yTable
      st.current.trackPageTop = track.getBoundingClientRect().top + window.scrollY

      st.current.built = true
      track.classList.add('in')
      /* beri tahu walker 3D bahwa jalan berubah */
      track.dispatchEvent(new CustomEvent('road:rebuilt'))

      if (startFlagRef.current) {
        const fx = Math.max(6, Math.min(tw - 46, first.x + 54))
        startFlagRef.current.style.transform = `translate(${fx.toFixed(0)}px, ${(first.y - 66).toFixed(0)}px)`
      }
      /* v23: GARIS FINISH 3D — gerbang berdiri tepat di ujung jalan */
      if (finGateRef.current) {
        const endP = all[all.length - 1]
        const gw = Math.min(250, tw - 32)
        const fx = Math.max(8, Math.min(tw - gw - 8, endP.x - gw / 2))
        const fy = Math.max(-40, endP.y - 168)
        finGateRef.current.style.width = gw + 'px'
        finGateRef.current.style.transform = `translate(${fx.toFixed(0)}px, ${fy.toFixed(0)}px)`
      }
    }

    measure()
    const ro = new ResizeObserver(() => requestAnimationFrame(measure))
    ro.observe(track)
    const t = setTimeout(measure, 400)
    const t2 = setTimeout(measure, 1200)
    window.addEventListener('load', measure)
    const onResize = () => {
      /* tinggi viewport berubah (mobile URL bar) — hitung ulang sticky top */
      const tr = trackRef.current
      if (tr) tr.style.top = window.innerHeight - tr.offsetHeight + 'px'
    }
    window.addEventListener('resize', onResize)
    return () => {
      ro.disconnect()
      clearTimeout(t)
      clearTimeout(t2)
      window.removeEventListener('load', measure)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  /* ---------- animasi: marka + pemberhentian yang sudah dilewati ---------- */
  useEffect(() => {
    const io = new IntersectionObserver((e) => { st.current.visible = e[0].isIntersecting }, { threshold: 0.02 })
    if (trackRef.current) io.observe(trackRef.current)

    let raf
    let lastT = 0
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min((now - lastT) / 1000 || 0.016, 0.05)
      lastT = now
      if (!st.current.visible || !st.current.built) return

      const s = st.current
      s.frames++

      /* v24: TARGET DARI LAYAR, bukan dari rasio scroll — cari panjang jalan
         yang titiknya berada di ~54% tinggi viewport. Dengan begitu ujung
         jalan (dan mahasiswa 3D) SELALU tepat di tengah layar saat
         menggulir — tidak ada lagi mahasiswa tertinggal/terlewat. */
      if (s.frames % 30 === 1 || s.trackPageTop == null) {
        const tr = trackRef.current
        s.trackPageTop = tr.getBoundingClientRect().top + window.scrollY
        /* v26: rentang PIN trek (sticky di dasar layar) — dari rect parent
           (stabil, tidak terpengaruh transform sticky) */
        const pr = tr.parentElement.getBoundingClientRect()
        s.pinStart = pr.top + window.scrollY + tr.offsetHeight - window.innerHeight
        s.pinEnd = pr.bottom + window.scrollY - window.innerHeight
      }
      const yTarget = window.scrollY + window.innerHeight * 0.54
      let targetLen = lenAtY(yTarget - s.trackPageTop)

      /* v26 HOLD ZONE FIX (bug "auto jump ketika mendekati garis finish"):
         saat trek PIN di dasar layar, garis-54% BEKU di koordinat trek —
         v25 memaksa jalan PENUH sejak pin mulai (±93% jalan) sehingga
         mahasiswa menerjang gerbang & melompat padahal BARU MENDEKATI.
         Kini: progres di-SNAPSHOT saat pin mulai, lalu di-BLEND perlahan
         ke penuh sepanjang 72% ruang gulir pin — mahasiswa BERJALAN
         natural sampai garis finish, baru LOMPAT MERAYAKAN; sisa ruang
         gulir dipakai menonton perayaannya. */
      const sy = window.scrollY
      if (s.pinStart != null && sy > s.pinStart - 2) {
        if (s.holdFrom == null) s.holdFrom = targetLen
        const span = Math.max(1, (s.pinEnd ?? (s.pinStart + window.innerHeight)) - s.pinStart)
        const T = Math.min(1, Math.max(0, (sy - s.pinStart) / (span * 0.72)))
        const blended = s.holdFrom + (s.len - s.holdFrom) * T
        if (blended > targetLen) targetLen = blended
      } else if (s.holdFrom != null) {
        s.holdFrom = null
      }
      /* gelembung "hore" — tampil hanya saat mahasiswa BENAR-BENAR di gerbang */
      const cheerOn = s.prog > 0.99
      if (cheerOn !== s.holding) {
        s.holding = cheerOn
        trackRef.current.classList.toggle('is-hold', cheerOn)
      }
      const target = Math.max(0, Math.min(1, targetLen / Math.max(1, s.len)))
      s.target = target

      /* follow adaptif: berat saat dekat, mengejar saat tertinggal */
      const err = s.target - s.prog
      s.prog += err * (1 - Math.exp(-dt * (2.2 + Math.min(Math.abs(err) * s.len * 0.05, 13.8))))
      const v = s.prog
      progRef.current = v
      const off = String(1 - v)
      if (casingRef.current) casingRef.current.style.strokeDashoffset = off
      if (roadRef.current) roadRef.current.style.strokeDashoffset = off
      if (maskRef.current) maskRef.current.style.strokeDashoffset = off

      /* tandai pemberhentian yang SUDAH DILEWATI ujung jalan */
      const headL = v * s.len
      const lens = s.stopLens
      for (let i = 0; i < stopRefs.current.length; i++) {
        const el = stopRefs.current[i]
        if (!el || lens[i] === undefined) continue
        const passed = headL >= lens[i] - 4
        if (passed !== el.classList.contains('is-passed')) {
          el.classList.toggle('is-passed', passed)
        }
      }

      /* v23: gerbang FINISH menyala ketika mahasiswa mendekati ujung jalan */
      if (finGateRef.current) {
        finGateRef.current.classList.toggle('is-on', v > 0.925)
      }
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
    }
  }, [])

  return (
    <section className="journey sec--light" id="journey">
      {/* garis ular pembatas — di dalam section, tertutup tirai split */}
      <WaveDivider theme="light" accent="#1E45FC" />

      <div className="sec-head">
        <h2 className="sec-title">
          <TitleMask late>follow the <em>road.</em></TitleMask>
        </h2>
      </div>

      <div className="journey-hold">
        <div className="journey-track" ref={trackRef}>
          {/* dekorasi peta: kisi koordinat + kompas + stempel + label derajat */}
        <div className="jmap" aria-hidden="true">
          <span className="jmap-grid" />
          <span className="jmap-compass">
            <svg viewBox="0 0 100 100" fill="none">
              <circle cx="50" cy="50" r="46" stroke="currentColor" strokeWidth="2.5" opacity="0.7" />
              <circle cx="50" cy="50" r="36" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 6" opacity="0.5" />
              <path d="M50 10 L57 44 L50 50 L43 44 Z" fill="#FF3B30" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
              <path d="M50 90 L57 56 L50 50 L43 56 Z" fill="currentColor" opacity="0.55" />
              <path d="M10 50 L44 43 L50 50 L44 57 Z" fill="currentColor" opacity="0.55" />
              <path d="M90 50 L56 43 L50 50 L56 57 Z" fill="currentColor" opacity="0.55" />
              <circle cx="50" cy="50" r="4.5" fill="currentColor" />
              <text x="50" y="8" textAnchor="middle" className="jmap-n">N</text>
            </svg>
          </span>
          <span className="jmap-coord jmap-coord--tl">7.7°S · 110.2°E — yogyakarta</span>
          <span className="jmap-coord jmap-coord--br">skala 1 : ∞</span>
          <span className="jmap-stamp">peta perjalanan · vol. 2026</span>
        </div>

        {/* jalan berkelok — dibangun dinamis dari posisi node */}
        <svg className="road-svg" ref={svgRef} aria-hidden="true">
          <defs>
            <mask id="roadMask">
              <path
                ref={maskRef}
                fill="none"
                stroke="#ffffff"
                strokeWidth="16"
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray="1"
                style={{ strokeDashoffset: 1 }}
              />
            </mask>
          </defs>
          {/* bahu jalan */}
          <path ref={casingRef} className="road-casing" fill="none" pathLength={1} strokeDasharray="1" style={{ strokeDashoffset: 1 }} />
          {/* aspal */}
          <path ref={roadRef} className="road-asphalt" fill="none" pathLength={1} strokeDasharray="1" style={{ strokeDashoffset: 1 }} />
          {/* marka putih putus-putus — tersingkap via mask */}
          <path ref={dashRef} className="road-dash" fill="none" mask="url(#roadMask)" />
        </svg>

        {/* mahasiswa 3D — berjalan menyusuri jalan.
            v41: dimuat malas (chunk three.js) begitu peta dekat viewport */}
        {roadNear && (
          <React.Suspense fallback={null}>
            <Walker3D trackRef={trackRef} roadRef={roadRef} progRef={progRef} />
          </React.Suspense>
        )}

        {/* flag start + GARIS FINISH 3D (v23 — pengganti card masih penasaran?) */}
        <span className="jflag jflag--start" ref={startFlagRef} aria-hidden="true">
          <svg viewBox="0 0 40 58" fill="none">
            <path d="M6 4v52" stroke="#121212" strokeWidth="3.4" strokeLinecap="round" />
            <path d="M8 6h22l-6 7 6 7H8z" fill="#0F7B6C" />
          </svg>
          <i>start</i>
        </span>
        <div className="jfin" ref={finGateRef} aria-hidden="true">
          <div className="jfin-gate">
            <span className="jfin-post jfin-post--l" />
            <span className="jfin-post jfin-post--r" />
            <div className="jfin-banner">
              <span className="jfin-checks" />
              <span className="jfin-word">FINISH</span>
              <span className="jfin-checks" />
            </div>
          </div>
          <span className="jfin-shadow" />
        </div>

        {/* gelembung "hore" — muncul saat hold zone setelah finish */}
        <span className="jcheer" aria-hidden="true">hore! sampai finish</span>

        {/* doodle pinggir jalan */}
        <FloatDoodle kind="pine" color="#0F7B6C" size={30} className="jd jd--1" dur={7} />
        <FloatDoodle kind="snail" color="#F97316" size={28} className="jd jd--2" dur={6.4} delay={0.4} />
        <FloatDoodle kind="wifi" color="#1E45FC" size={26} className="jd jd--3" dur={5.8} delay={0.8} />
        <FloatDoodle kind="bolt" color="#FFD400" size={26} className="jd jd--4" dur={6.8} delay={0.2} />
        <FloatDoodle kind="star" color="#DB2777" size={22} className="jd jd--5" dur={5.4} delay={1} />

        {JOURNEY.map((s, i) => (
          <Stop
            key={s.step}
            s={s}
            i={i}
            nodeRef={(el) => (nodeRefs.current[i] = el)}
            hostRef={(el) => (stopRefs.current[i] = el)}
          />
        ))}
        </div>
        {/* v25: spacer = ruang gulir ekstra AFTER the track — necessary
            because sticky is clamped to the parent's CONTENT box */}
        <div className="journey-spacer" aria-hidden="true" />
      </div>
    </section>
  )
}

import React, { useEffect, useRef, useState } from 'react'
import { motion, useScroll, useSpring, useTransform, useReducedMotion, useMotionValue } from 'framer-motion'
import { PROJECTS } from '../data/content.js'
import WaveDivider from './WaveDivider.jsx'

/* ==========================================================================
   WORKS v30 — "SELECTED WORK"
   - v30 (revisi user: "setelah tulisan besar ditampilkan, buat transisi ke
     project semenarik dan unik"): SOBEGAN KERTAS — setelah kata besar
     terpisah, coretan zigzag BIRU menggambar melintang layar (garis
     sobekan), lalu layar TERBELAH jadi DUA LEMBAR KERTAS (clip-path zigzag
     identik) yang terangkat dengan perspektif rotateX — mengungkap kartu
     INDEKS proyek di baliknya sebelum daftar baris dimulai.
   - v29: baris tipografi tanpa kartu + rute pesawat kertas + sticker hover.
   ========================================================================== */

const SW_BLUE = '#2B45F0'

/* ---------- mockup device kecil (pure CSS — dipakai sticker hover) ---------- */
function Mock({ dev, visual }) {
  if (dev === 'terminal') {
    return (
      <div className="mock mock-term" aria-hidden="true">
        <div className="mock-screen">
          <span className="mock-tbar"><i /><i /><i /></span>
          <div className="mock-tui">
            <span className="mock-tline"><b>$</b>run bot --live</span>
            <span className="mock-tline mock-ok">[+] signal OK · executing</span>
            <span className="mock-tline"><b>$</b><i className="mock-caret" /></span>
          </div>
        </div>
      </div>
    )
  }
  if (dev === 'phone') {
    return (
      <div className="mock mock-phone" aria-hidden="true">
        <div className="mock-screen">
          {visual === 'lirik' && (
            <div className="mock-ui mock-ui-center">
              <span className="mock-disc" />
              <span className="mock-line acc w70" />
              <span className="mock-line w45" />
              <span className="mock-player"><i /><i /><i /></span>
            </div>
          )}
          {visual === 'mikrotik' && (
            <div className="mock-ui mock-ui-center">
              <span className="mock-wifi">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M5 12.5a10 10 0 0 1 14 0" /><path d="M8.5 15.5a5 5 0 0 1 7 0" /><path d="M12 19h.01" />
                </svg>
              </span>
              <span className="mock-line acc w60" />
              <span className="mock-field" />
              <span className="mock-field" />
              <span className="mock-btn" />
            </div>
          )}
          {visual === 'helpage' && (
            <div className="mock-ui">
              <span className="mock-bubble me w75" />
              <span className="mock-bubble w60" />
              <span className="mock-bubble me w55" />
              <span className="mock-bubble w70" />
            </div>
          )}
        </div>
      </div>
    )
  }
  /* laptop */
  return (
    <div className="mock mock-laptop" aria-hidden="true">
      <div className="mock-screen">
        <div className="mock-ui">
          {visual === 'gamaspace' && (
            <>
              <span className="mock-nav" />
              <span className="mock-line acc w60" />
              <span className="mock-line w85" />
              <span className="mock-cards"><i /><i /><i /></span>
            </>
          )}
          {visual === 'journal' && (
            <>
              <span className="mock-nav" />
              <span className="mock-chart">
                <svg viewBox="0 0 100 36" preserveAspectRatio="none">
                  <polyline points="0,30 14,24 28,27 42,16 56,20 70,10 84,14 100,4" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
              </span>
              <span className="mock-line w70" />
              <span className="mock-cards"><i /><i /></span>
            </>
          )}
          {visual === 'lonika' && (
            <>
              <span className="mock-nav" />
              <span className="mock-hero"><span className="mock-line acc w50 big" /><span className="mock-line w80" /></span>
              <span className="mock-cards"><i /><i /><i /></span>
            </>
          )}
          {visual === 'orders' && (
            <>
              <span className="mock-nav" />
              <span className="mock-grid"><i /><i /><i /><i /><i /><i /></span>
              <span className="mock-line acc w40" />
            </>
          )}
        </div>
      </div>
      <span className="mock-base" />
    </div>
  )
}

/* ---------- kurva biru hero (menyapu bawah panel judul) ---------- */
const HERO_CURVE =
  'M 1450 84 C 1160 104 1015 196 785 232 S 430 300 210 274 S 68 238 34 248'
const HERO_DOT = { x: 34, y: 248 }

/* ---------- PRNG deterministik (rute stabil antar render) ---------- */
const mulberry32 = (seed) => () => {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/* ---------- v30: SOBEGAN KERTAS — zigzag sobekan (deterministik) ----------
   Titik zigzag dibangun dari ukuran layar judul (px) supaya clip-path
   kedua lembar & path coretan MENUTUP SEMPURNA saat masih tertutup. */
const TEAR_SEGS = 26
function buildTear(W, H) {
  const rnd = mulberry32(77123)
  const pts = []
  for (let k = 0; k <= TEAR_SEGS; k++) {
    const x = (k / TEAR_SEGS) * W
    const j = k === 0 || k === TEAR_SEGS ? 0 : (rnd() - 0.5) * H * 0.03
    const y = H * 0.5 - (x / W - 0.5) * H * 0.034 + j
    pts.push({ x: +x.toFixed(1), y: +y.toFixed(1) })
  }
  const px = pts.map((q) => `${q.x}px ${q.y}px`)
  return {
    w: W,
    h: H,
    /* lembar atas: seluruh area DI ATAS zigzag (kanan→kiri) */
    clipTop: `polygon(0px 0px, ${W}px 0px, ${[...px].reverse().join(', ')})`,
    /* lembar bawah: seluruh area DI BAWAH zigzag (kiri→kanan) */
    clipBot: `polygon(${px.join(', ')}, ${W}px ${H}px, 0px ${H}px)`,
    d: 'M' + pts.map((q) => `${q.x} ${q.y}`).join(' L'),
    dEcho: 'M' + pts.map((q) => `${q.x} ${q.y + 9}`).join(' L')
  }
}

/* rute pesawat kertas: coretan S-curve monoton ke bawah, lebar 300 */
const RT_W = 300
function buildRoute(H) {
  const rnd = mulberry32(20261112)
  let x = 150
  let y = 0
  let d = `M ${x} 0`
  let guard = 0
  while (y < H - 40 && guard++ < 200) {
    const dy = 130 + rnd() * 110
    y = Math.min(H, y + dy)
    const dir = rnd() > 0.5 ? 1 : -1
    x = Math.max(58, Math.min(RT_W - 58, x + dir * (55 + rnd() * 85)))
    const cx = x - dir * (45 + rnd() * 70)
    const cy = y - dy * (0.42 + rnd() * 0.28)
    d += ` S ${cx.toFixed(0)} ${cy.toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)}`
  }
  d += ` L ${x.toFixed(0)} ${H}`
  return d
}

/* ---------- satu baris proyek — TIPOGRAFI MURNI, tanpa kartu ---------- */
const SEP_WAVE =
  'M0 7 C 90 3, 180 10, 300 6 S 520 2, 660 7 S 880 11, 1020 6 S 1160 3, 1200 6'

function WorkRow({ p, i, total, onOpen, reduced, onEnter, onLeave }) {
  const num = String(i + 1).padStart(2, '0')
  const of = String(total).padStart(2, '0')

  return (
    <motion.article
      className="sw-row"
      initial={reduced ? false : 'hidden'}
      whileInView="show"
      viewport={{ once: true, margin: '-14%' }}
    >
      {/* garis pemisah coretan tangan — tergambar saat masuk layar */}
      <svg
        className="sw-row-sep"
        viewBox="0 0 1200 12"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <motion.path
          d={SEP_WAVE}
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          variants={{
            hidden: { pathLength: 0, opacity: 0.2 },
            show: { pathLength: 1, opacity: 1, transition: { duration: 1.1, ease: [0.65, 0, 0.25, 1] } }
          }}
        />
      </svg>

      <motion.button
        type="button"
        className="sw-row-btn"
        onClick={() => onOpen(p)}
        onMouseEnter={() => onEnter && onEnter(p)}
        onMouseLeave={() => onLeave && onLeave()}
        aria-label={'Buka proyek ' + p.title}
        variants={{ hidden: {}, show: {} }}
      >
        {/* kolom kiri: nomor stempel + kategori */}
        <span className="sw-row-lead">
          <motion.span className="sw-row-num" variants={{
            hidden: { opacity: 0, scale: 1.7, rotate: -9 },
            show: { opacity: 1, scale: 1, rotate: 0, transition: { duration: 0.5, ease: [0.34, 1.56, 0.64, 1] } }
          }}>
            {num}<i>/</i>{of}
          </motion.span>
          <motion.span className="sw-row-cat" variants={{
            hidden: { opacity: 0, y: 14 },
            show: { opacity: 1, y: 0, transition: { delay: 0.12, duration: 0.5, ease: [0.22, 1, 0.36, 1] } }
          }}>
            {p.catLabel}
            <em>{p.stack.split(' · ')[0]}</em>
          </motion.span>
        </span>

        <motion.h3 className="sw-row-name" variants={{
          hidden: { opacity: 0, y: 30 },
          show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] } }
        }}>
          {/* per-KATA span (nowrap) → baris hanya putus di spasi;
             di dalamnya per-huruf untuk efek gelombang hover */}
          {p.title.toUpperCase().split(' ').map((word, wi, arr) => (
            <React.Fragment key={wi}>
              <span className="sw-word">
                {word.split('').map((c, k) => {
                  const gi = arr.slice(0, wi).join('').length + k /* indeks huruf global */
                  return (
                    <span className="sw-ch" key={k} style={{ '--d': (gi * 24) + 'ms' }}>{c}</span>
                  )
                })}
              </span>
              {wi < arr.length - 1 ? ' ' : ''}
            </React.Fragment>
          ))}
        </motion.h3>

        <motion.span className="sw-row-arrow" variants={{
          hidden: { opacity: 0, scale: 0.4, rotate: -30 },
          show: { opacity: 1, scale: 1, rotate: 0, transition: { delay: 0.18, duration: 0.45, ease: [0.34, 1.56, 0.64, 1] } }
        }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 17 17 7M9 7h8v8" />
          </svg>
        </motion.span>
      </motion.button>
    </motion.article>
  )
}

/* ==========================================================================
   INDEX — layar judul (di-pin) + daftar baris + rute pesawat + sticker
   ========================================================================== */
function WorksIndex({ onOpen, withRoute, withSticker }) {
  const reduced = useReducedMotion()
  const heroWrapRef = useRef(null)
  const heroRef = useRef(null)
  const rowsRef = useRef(null)
  const routeSvgRef = useRef(null)
  const routePathRef = useRef(null)
  const trailRef = useRef(null)
  const planeRef = useRef(null)
  const dotsRef = useRef([])
  const routeData = useRef({ d: '', len: 0, cps: [] })
  const [routeD, setRouteD] = useState('')

  /* v30: geometri sobekan — diukur dari ukuran layar judul (di-rebuild
     saat resize) supaya clip-path kedua lembar menutup sempurna */
  const [tear, setTear] = useState(null)
  useEffect(() => {
    const el = heroRef.current
    if (!el) return
    let raf = null
    const build = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const W = el.clientWidth
        const H = el.clientHeight
        if (W > 240 && H > 240) setTear(buildTear(W, H))
      })
    }
    build()
    const t = setTimeout(build, 600)
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(build)
    window.addEventListener('resize', build)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(t)
      window.removeEventListener('resize', build)
    }
  }, [])

  /* sticker hover — posisi kursor dimuluskan pegas */
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 300, damping: 28, mass: 0.55 })
  const sy = useSpring(my, { stiffness: 300, damping: 28, mass: 0.55 })
  const [sticker, setSticker] = useState(null)

  const { scrollYProgress: heroP } = useScroll({
    target: heroWrapRef,
    offset: ['start start', 'end end']
  })
  /* v30: kata besar terpisah LEBIH CEPAT (0–0.42) supaya ada ruang scroll
     untuk fase sobekan (0.46–0.58) & pembukaan lembar (0.58–0.9) */
  const w1y = useTransform(heroP, [0, 0.42], ['0%', '-34%'])
  const w1x = useTransform(heroP, [0, 0.42], ['0%', '-7%'])
  const w2y = useTransform(heroP, [0, 0.42], ['0%', '34%'])
  const w2x = useTransform(heroP, [0, 0.42], ['0%', '7%'])
  const wGray = useTransform(heroP, [0.16, 0.42], ['#16140f', '#b7b1a2'])
  const subO = useTransform(heroP, [0, 0.22], [1, 0])
  const heroCurveO = useTransform(heroP, [0.28, 0.44], [1, 0])

  /* v30: SOBEGAN — garis coretan menggambar, lalu lembar terangkat */
  const tearLen = useTransform(heroP, [0.46, 0.58], [0, 1])
  const tearEcho = useTransform(heroP, [0.48, 0.6], [0, 1])
  const tearO = useTransform(heroP, [0.44, 0.5, 0.58, 0.66], [0, 1, 1, 0])
  const part = useTransform(heroP, [0.58, 0.9], [0, 1])
  const sheetTy = useTransform(part, [0, 1], ['0%', '-66%'])
  const sheetBy = useTransform(part, [0, 1], ['0%', '66%'])
  const sheetTr = useTransform(part, [0, 1], [0, 13])
  const sheetBr = useTransform(part, [0, 1], [0, -13])
  const sheetTz = useTransform(part, [0, 1], [0, -1.6])
  const sheetBz = useTransform(part, [0, 1], [0, 1.6])
  const sheetO = useTransform(part, [0.82, 1], [1, 0])
  const shadO = useTransform(part, [0, 0.45], [0, 1])
  const idxO = useTransform(heroP, [0.64, 0.76], [0, 1])
  const idxY = useTransform(heroP, [0.64, 0.8], [54, 0])
  const idxRot = useTransform(heroP, [0.64, 0.83], [7, -3])
  const idxArrowL = useTransform(heroP, [0.7, 0.8], [0, 1])
  const idxArrowO = useTransform(heroP, [0.72, 0.8], [0, 1])

  /* progres rute = progres scroll melewati daftar (SELALU dipanggil —
     aturan hooks; ketika rute tidak dirender nilainya tak dipakai) */
  const { scrollYProgress: listP } = useScroll({ target: rowsRef, offset: ['start 0.82', 'end 0.6'] })
  const routeP = useSpring(listP, { mass: 0.9, stiffness: 48, damping: 19 })

  /* ukur tinggi daftar → bangun rute + titik checkpoint per baris */
  useEffect(() => {
    if (!withRoute) return
    const measure = () => {
      const rows = rowsRef.current
      const svg = routeSvgRef.current
      const path = routePathRef.current
      const trail = trailRef.current
      if (!rows || !svg || !path || !trail) return
      const H = rows.offsetHeight
      if (H < 200) return
      /* viewBox 1:1 dengan piksel — koordinat path = piksel sebenarnya */
      svg.setAttribute('viewBox', `0 0 ${RT_W} ${Math.round(H)}`)
      const d = buildRoute(H)
      setRouteD(d)
      /* tunggu path benar-benar punya d sebelum mengukur */
      requestAnimationFrame(() => {
        const L = path.getTotalLength() || 0
        if (!L) return
        /* tabel sampling Y monoton — cari posisi checkpoint tiap baris */
        const S = 480
        const ys = new Float32Array(S + 1)
        for (let k = 0; k <= S; k++) ys[k] = path.getPointAtLength((k / S) * L).y
        const cps = []
        const rowEls = rows.querySelectorAll('.sw-row')
        rowEls.forEach((el) => {
          const target = el.offsetTop + el.offsetHeight * 0.55
          let lo = 0, hi = S
          while (lo < hi) { const mid = (lo + hi) >> 1; if (ys[mid] < target) lo = mid + 1; else hi = mid }
          const len = (lo / S) * L
          const pt = path.getPointAtLength(len)
          cps.push({ len, x: pt.x, y: pt.y, el })
        })
        routeData.current = { d, len: L, cps }
        /* pasang posisi titik checkpoint */
        dotsRef.current.forEach((dot, k) => {
          if (!dot || !cps[k]) return
          dot.setAttribute('cx', cps[k].x.toFixed(1))
          dot.setAttribute('cy', cps[k].y.toFixed(1))
        })
        move(routeP.get())
      })
    }
    measure()
    const t1 = setTimeout(measure, 800)
    window.addEventListener('resize', measure)
    /* gambar ulang saat font display selesai termuat (tinggi baris berubah) */
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => measure())

    /* penggerak: pesawat meluncur + jejak biru + checkpoint menyala */
    const move = (v) => {
      const { len, cps } = routeData.current
      const path = routePathRef.current
      const plane = planeRef.current
      const trail = trailRef.current
      if (!path || !plane || !len) return
      const b = Math.max(0, Math.min(1, v)) * len
      const pt = path.getPointAtLength(b)
      const pt2 = path.getPointAtLength(Math.min(len, b + 2))
      const ang = (Math.atan2(pt2.y - pt.y, pt2.x - pt.x) * 180) / Math.PI
      const bob = Math.sin(performance.now() / 420) * 2.2
      plane.setAttribute('transform', `translate(${(pt.x - 14).toFixed(1)} ${(pt.y - 9 + bob).toFixed(1)}) rotate(${ang.toFixed(1)} 14 9)`)
      if (trail) {
        trail.setAttribute('stroke-dasharray', `${b.toFixed(1)} ${(len + 20).toFixed(1)}`)
        trail.setAttribute('stroke-dashoffset', '0')
      }
      dotsRef.current.forEach((dot, k) => {
        const cp = cps[k]
        if (!dot || !cp) return
        const passed = b >= cp.len - 2
        dot.classList.toggle('is-on', passed)
      })
    }
    move(routeP.get())
    const un = routeP.on('change', move)

    return () => {
      un()
      clearTimeout(t1)
      window.removeEventListener('resize', measure)
    }
    /* routeD masuk deps agar pengukuran ulang setelah path terpasang */
  }, [withRoute, routeP, routeD])

  const total = PROJECTS.length

  const onMove = (e) => {
    mx.set(e.clientX)
    my.set(e.clientY)
  }
  const onEnter = (p) => { if (withSticker) setSticker(p) }
  const onLeave = () => setSticker(null)

  return (
    <>
      {/* layar judul raksasa (di-pin) — v30: SOBEGAN KERTAS.
          Kata besar terpisah → coretan zigzag menggambar → dua lembar
          kertas terangkat membuka → kartu INDEKS terungkap di baliknya */}
      <div className="sw-herowrap" ref={heroWrapRef}>
        <div className="sw-hero" ref={heroRef}>

          {/* ---- di balik lembar: kartu INDEKS proyek (dekoratif —
                terungkap saat sobekan membuka) ---- */}
          <motion.div
            className="sw-idxcard"
            style={reduced ? undefined : { opacity: idxO, y: idxY, rotate: idxRot }}
            aria-hidden="true"
          >
            <span className="sw-idx-stamp">
              01<i>–</i>{String(total).padStart(2, '0')}
            </span>
            <h3 className="sw-idx-title">project<br />index</h3>
            <motion.svg
              className="sw-idx-arrow"
              viewBox="0 0 90 110"
              fill="none"
              aria-hidden="true"
              style={{ opacity: reduced ? 0 : idxArrowO }}
            >
              <motion.path
                d="M46 6 C 30 34, 68 52, 50 84"
                stroke={SW_BLUE}
                strokeWidth="3.4"
                strokeLinecap="round"
                style={{ pathLength: reduced ? 1 : idxArrowL }}
              />
              <motion.path
                d="M38 70 L 50 86 L 62 70"
                stroke={SW_BLUE}
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ pathLength: reduced ? 1 : idxArrowL }}
              />
            </motion.svg>
            <span className="sw-idx-note">gulir — jelajahi satu per satu</span>
          </motion.div>

          {/* ---- lembar atas: SELECTED ---- */}
          <motion.div
            className="sw-sheet sw-sheet--top"
            style={reduced ? undefined : {
              clipPath: tear ? tear.clipTop : undefined,
              y: sheetTy,
              rotateX: sheetTr,
              rotate: sheetTz,
              opacity: sheetO
            }}
          >
            <h2 className="sw-title" aria-label="Selected work">
              <motion.span className="sw-w sw-w1" style={reduced ? undefined : { y: w1y, x: w1x, color: wGray }}>
                SELECTED
              </motion.span>
              <span className="sw-w sw-w2 sw-ghost" aria-hidden="true">WORK</span>
            </h2>
            <motion.span
              className="sw-sheet-sh sw-sheet-sh--top"
              style={{ opacity: reduced ? 0 : shadO }}
              aria-hidden="true"
            />
          </motion.div>

          {/* ---- lembar bawah: WORK + sub + kurva ---- */}
          <motion.div
            className="sw-sheet sw-sheet--bot"
            style={reduced ? undefined : {
              clipPath: tear ? tear.clipBot : undefined,
              y: sheetBy,
              rotateX: sheetBr,
              rotate: sheetBz,
              opacity: sheetO
            }}
          >
            <h2 className="sw-title" aria-hidden="true">
              <span className="sw-w sw-w1 sw-ghost">SELECTED</span>
              <motion.span className="sw-w sw-w2" style={reduced ? undefined : { y: w2y, x: w2x, color: wGray }}>
                WORK
              </motion.span>
            </h2>

            <motion.p className="sw-sub" style={{ opacity: reduced ? 1 : subO }}>
              {String(total).padStart(2, '0')} PROJECTS <i>—</i> MORE SOON
            </motion.p>

            <motion.svg
              className="sw-hero-curve"
              viewBox="0 0 1450 330"
              preserveAspectRatio="xMidYMax slice"
              fill="none"
              style={{ opacity: reduced ? 1 : heroCurveO }}
              aria-hidden="true"
            >
              <motion.path
                d={HERO_CURVE}
                stroke={SW_BLUE}
                strokeWidth="3"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                initial={reduced ? false : { pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, margin: '-8%' }}
                transition={{ duration: 1.6, ease: [0.65, 0, 0.35, 1] }}
              />
              <motion.circle
                cx={HERO_DOT.x}
                cy={HERO_DOT.y}
                r="7"
                fill={SW_BLUE}
                initial={reduced ? false : { scale: 0, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true, margin: '-8%' }}
                transition={{ delay: 1.5, duration: 0.4, ease: 'backOut' }}
              />
            </motion.svg>
            <motion.span
              className="sw-sheet-sh sw-sheet-sh--bot"
              style={{ opacity: reduced ? 0 : shadO }}
              aria-hidden="true"
            />
          </motion.div>

          {/* ---- garis sobekan (coretan zigzag) — menggambar lalu memudar ---- */}
          {!reduced && tear && (
            <motion.svg
              className="sw-tear"
              viewBox={`0 0 ${tear.w} ${tear.h}`}
              fill="none"
              aria-hidden="true"
              style={{ opacity: tearO }}
            >
              <motion.path
                d={tear.d}
                stroke={SW_BLUE}
                strokeWidth="3.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ pathLength: tearLen }}
              />
              <motion.path
                d={tear.dEcho}
                stroke={SW_BLUE}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.45"
                style={{ pathLength: tearEcho }}
              />
            </motion.svg>
          )}
        </div>
      </div>

      {/* daftar baris + rute pesawat kertas */}
      <div className="sw-index" onMouseMove={withSticker ? onMove : undefined}>
        <div className={'sw-rows' + (withRoute ? ' sw-rows--route' : '')} ref={rowsRef}>
          {PROJECTS.map((p, i) => (
            <WorkRow
              key={p.id}
              p={p}
              i={i}
              total={total}
              onOpen={onOpen}
              reduced={reduced}
              onEnter={onEnter}
              onLeave={onLeave}
            />
          ))}

          {/* rute + pesawat (desktop) */}
          {withRoute && (
            <svg
              className="sw-route"
              ref={routeSvgRef}
              viewBox={`0 0 ${RT_W} 1000`}
              fill="none"
              aria-hidden="true"
            >
              {/* panduan putus-putus (seluruh rute, samar) */}
              <path
                ref={routePathRef}
                className="sw-route-guide"
                d={routeD}
                stroke="rgba(22,20,15,0.28)"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeDasharray="0.5 13"
                vectorEffect="non-scaling-stroke"
              />
              {/* jejak biru yang ditinggalkan pesawat */}
              <path
                ref={trailRef}
                className="sw-route-trail"
                d={routeD}
                stroke={SW_BLUE}
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="0 99999"
                vectorEffect="non-scaling-stroke"
              />
              {/* checkpoint per baris */}
              {PROJECTS.map((p, i) => (
                <circle
                  key={p.id}
                  ref={(el) => (dotsRef.current[i] = el)}
                  className="sw-route-dot"
                  r="8"
                  cx="-100"
                  cy="-100"
                />
              ))}
              {/* pesawat kertas */}
              <g ref={planeRef} className="sw-plane">
                <path d="M0 2 L28 9 L0 16 L7 9 Z" fill="#ffffff" stroke="#16140f" strokeWidth="2" strokeLinejoin="round" />
                <path d="M0 2 L7 9 L0 16 Z" fill="#dcd7c6" stroke="#16140f" strokeWidth="2" strokeLinejoin="round" />
              </g>
            </svg>
          )}
        </div>

        {/* panel akhir */}
        <div className="sw-more">
          <h3 className="sw-end-big">more soon<span>.</span></h3>
          <a
            className="sw-archive"
            href="https://github.com/DHAMA29?tab=repositories"
            target="_blank"
            rel="noopener"
          >
            full archive on github
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 12h15M13 6l6 6-6 6" />
            </svg>
          </a>
        </div>
      </div>

      {/* sticker mockup melayang mengikuti kursor (bukan kartu!) */}
      {withSticker && (
        <motion.div
          className={'sw-stick' + (sticker ? ' is-on' : '')}
          style={{ x: sx, y: sy }}
          aria-hidden="true"
        >
          {sticker && (
            <div className="sw-stick-card" style={{ '--tint': sticker.accent }}>
              <span className="sw-stick-tape" />
              <Mock dev={sticker.dev} visual={sticker.visual} />
            </div>
          )}
        </motion.div>
      )}
    </>
  )
}

/* ---------- saklar media ---------- */
function useMedia(query) {
  const [m, setM] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false
  )
  useEffect(() => {
    const mq = window.matchMedia(query)
    const fn = () => setM(mq.matches)
    fn()
    if (mq.addEventListener) mq.addEventListener('change', fn)
    else mq.addListener(fn)
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', fn)
      else mq.removeListener(fn)
    }
  }, [query])
  return m
}

export default function Works({ onOpen }) {
  const reduced = useReducedMotion()
  const wide = useMedia('(min-width: 901px)')
  const fine = useMedia('(pointer: fine)')

  return (
    <section className="works-sw" id="works">
      <WaveDivider theme="light" accent={SW_BLUE} />
      <WorksIndex
        onOpen={onOpen}
        withRoute={wide && !reduced}
        withSticker={fine && !reduced}
      />
    </section>
  )
}

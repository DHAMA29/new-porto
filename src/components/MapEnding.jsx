import React, { useEffect, useRef, useState } from 'react'
import { motion, useScroll, useSpring, useTransform, AnimatePresence } from 'framer-motion'
import WaveDivider from './WaveDivider.jsx'

/* ==========================================================================
   MAP ENDING (v32) — HALAMAN TERAKHIR situs (dipindah setelah LET'S MAKE).
   - v43 (revisi user: "damn you really di akhir buat lebih besar dan buat
     lebih menarik serta unik dan pada kubik berikan jarak antara tulisan
     dan batas bawah"):
     * Teks DIBESARKAN lagi: min(11.6vw,13.4svh) → min(12.2vw,13.2svh),
       clamp 46–196 → 52–204px; band bawah 7svh → 13svh — kubik + catatan
       "see me now" kini berjarak lega dari batas bawah layar.
     * LEBIH MENARIK & UNIK (tetap 2 warna + aksen kuning, nol blur):
       – komposisi ZIGZAG: 3 baris bergeser kiri–tengah–kanan (x ±3vw);
       – PERCIKAN bintang tangan yang meletus & berputar pelan setelah
         "Damn You";
       – GARIS CORETAN kuning yang MENGGAMBAR DIRINYA di bawah
         "Really Want".
   - v41 (revisi user: teks lebih besar; jarak teks-tombol; tombol
     restart → LIHAT SAYA SEKARANG / see me now — kelak ke 3D office):
     teks clamp 40–168px; tombol kubus 3D + catatan; tanpa navigasi bohong.
   - v40: band elastis + tombol restart (kini diganti see me now).
   - v39: huruf besar + muncul naik dari balik mask per baris (nol blur).
   - v32: section 860svh; garis selesai 86%; teks dipicu progres mentah
     + histeresis; garis tetap terlihat; dinding scroll dihapus.
   - v30: garis Catmull-Rom SMOOTH; segmen akhir lurus berujung MATA PANAH.
   ========================================================================== */

/* PRNG deterministik (mulberry32) — bentuk garis stabil antar render */
const mulberry32 = (seed) => () => {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/* ---- v30: garis SMOOTH — titik meander → Catmull-Rom → bezier ---- */
const END = { x: 500, y: 1700 }
function buildLine() {
  const rnd = mulberry32(20260330)
  const pts = [{ x: 500, y: -44 }]
  let y = 110
  let dir = -1
  let guard = 0
  while (y < 1120 && guard++ < 40) {
    let x = 500 + dir * (168 + rnd() * 205)
    x = Math.max(196, Math.min(804, x))
    if (x >= 804) dir = -1
    else if (x <= 196) dir = 1
    pts.push({ x: +x.toFixed(1), y: +y.toFixed(1) })
    y += 158 + rnd() * 96
    if (rnd() > 0.55) dir *= -1
  }
  /* pendekatan akhir: melengkung halus ke tengah, lalu LURUS ke bawah */
  pts.push({ x: 500, y: 1310 }, { x: 500, y: 1450 }, { x: 500, y: 1565 })
  let d = `M ${pts[0].x} ${pts[0].y}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[Math.min(pts.length - 1, i + 2)]
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
  }
  d += ` L 500 ${END.y}`
  return d
}
const LINE = buildLine()

/* ---- kamera: koordinat LUAR (setelah group scale 1.42 @ 500,240) ---- */
const G = { cx: 500, cy: 240, s: 1.42 }
const outerY = (y) => G.cy + (y - G.cy) * G.s
const WIN_H = 940 // tinggi jendela kamera (≈ 1 layar)
const CAM0 = -300 // posisi awal: awal garis di ~16% tinggi layar pertama
/* v30: ujung panah diparkir di PARK × tinggi layar.
   v43 (revisi "damn you really lebih besar"): 0.34 → 0.16 — mata panah
   diparkir DI ATAS teks (jelas tak menyentuh huruf baris pertama) supaya
   teks yang kini jauh lebih besar punya zona bersih penuh di bawahnya. */
const PARK = 0.16
const CAM_MAX = outerY(END.y) - Math.round(WIN_H * PARK)

/* ---- v32: gerbang teks dari progres MENTAH + histeresis ---- */
const TXT_ON = 0.88  // teks muncul: garis sudah full & mata panah tampak
const TXT_OFF = 0.86 // teks hilang HANYA jika digulir balik sejauh ini

/* v41: catatan sementara "3d office — sedang dibangun" (ms) */
const SOON_MS = 2600

/* v43: komposisi ZIGZAG — tiap baris digeser horizontal (kiri-tengah-kanan)
   supaya blok teks terbaca sebagai poster editorial, bukan tumpukan rata */
const OFFX = ['-4vw', '3.6vw', '0vw']

export default function MapEnding() {
  const secRef = useRef(null)
  const svgRef = useRef(null)
  const pathRef = useRef(null)
  const tipRef = useRef(null)
  const arrowRef = useRef(null)
  const lineLen = useRef(0)
  const maxTipY = useRef(null)
  const doneRef = useRef(false)

  /* teks muncul setelah garis full — dipicu progres MENTAH (v32) */
  const [lineDone, setLineDone] = useState(false)
  /* v41: catatan "sedang dibangun" pada tombol see me now */
  const [soon, setSoon] = useState(false)
  const soonTimer = useRef(null)

  const { scrollYProgress } = useScroll({ target: secRef, offset: ['start start', 'end end'] })
  /* v32: garis selesai diisi di 86% scroll — 14% sisanya (±120svh) =
     halaman teks; pegas lebih responsif agar isian garis cepat menyusul */
  const drawRaw = useTransform(scrollYProgress, [0, 0.86], [0, 1])
  const draw = useSpring(drawRaw, { mass: 0.9, stiffness: 84, damping: 26 })
  /* kamera ikut turun mengikuti ujung pena (monoton via running-max) */
  const cam = useSpring(CAM0, { mass: 1.2, stiffness: 44, damping: 24 })

  /* hint awal memudar begitu garis mulai ditarik */
  const hO = useTransform(draw, [0.004, 0.05], [1, 0])

  /* ---- ukur panjang garis + gerakkan kamera, pena & panah ---- */
  useEffect(() => {
    const measure = () => {
      const path = pathRef.current
      if (!path) return
      lineLen.current = path.getTotalLength() || 0
      const S = 260
      const tbl = new Float32Array(S + 1)
      let m = -Infinity
      for (let k = 0; k <= S; k++) {
        const pt = path.getPointAtLength((k / S) * lineLen.current)
        const oy = outerY(pt.y)
        if (oy > m) m = oy
        tbl[k] = m
      }
      maxTipY.current = tbl
    }
    measure()
    window.addEventListener('resize', measure)
    const t = setTimeout(measure, 500)

    const unDraw = draw.on('change', (v) => {
      /* pena kecil menunggangi ujung garis putih */
      if (tipRef.current && pathRef.current && lineLen.current > 0) {
        const L = lineLen.current
        const pt = pathRef.current.getPointAtLength(Math.max(0, Math.min(L, v * L)))
        tipRef.current.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`)
        tipRef.current.style.opacity = v > 0.965 || v < 0.003 ? '0' : '1'
      }
      /* kamera turun mengikuti titik terdalam yang sudah digambar */
      if (maxTipY.current) {
        const S = maxTipY.current.length - 1
        const k = Math.min(S, Math.max(0, Math.round(v * S)))
        const target = Math.max(CAM0, Math.min(CAM_MAX, maxTipY.current[k] - WIN_H * PARK))
        cam.set(target)
      }
      /* MATA PANAH di ujung garis — muncul saat isian nyaris penuh */
      if (arrowRef.current) {
        arrowRef.current.style.opacity = v > 0.96 ? '1' : '0'
        arrowRef.current.style.transform = v > 0.96 ? 'scale(1)' : 'scale(0.55)'
      }
    })
    const unCam = cam.on('change', (y) => {
      if (svgRef.current) {
        svgRef.current.setAttribute('viewBox', `0 ${y.toFixed(1)} 1000 ${WIN_H}`)
      }
    })

    /* ---- v32: GERBANG TEKS dari progres scroll MENTAH + histeresis ---- */
    const unProg = scrollYProgress.on('change', (v) => {
      if (v >= TXT_ON && !doneRef.current) {
        doneRef.current = true
        setLineDone(true)
      } else if (v < TXT_OFF && doneRef.current) {
        doneRef.current = false
        setLineDone(false)
      }
    })

    return () => {
      unDraw()
      unCam()
      unProg()
      clearTimeout(t)
      window.removeEventListener('resize', measure)
    }
  }, [draw, cam, scrollYProgress])

  /* ---- v41: tombol SEE ME NOW — kelak menuju halaman "lihat saya
     sekarang" (3D office). Selama 3D office masih dibangun, klik hanya
     menampilkan catatan singkat — tanpa navigasi bohong. ---- */
  const seeMeNow = () => {
    setSoon(true)
    clearTimeout(soonTimer.current)
    soonTimer.current = setTimeout(() => setSoon(false), SOON_MS)
  }
  useEffect(() => () => clearTimeout(soonTimer.current), [])

  return (
    <section className="glow-end sec--dark" id="end" ref={secRef}>
      <WaveDivider theme="dark" accent="#FFD400" late={false} />

      <div className="ge-sticky">
        <div className="ge-fade">
          <motion.p className="ge-hint" style={{ opacity: hO }}>
            hampir di ujung — garisnya masih ditarik
          </motion.p>

          {/* v32: garis TETAP TERLIHAT PENUH saat teks muncul —
              tidak lagi diredupkan (revisi "garis jangan hilang") */}
          <div className="ge-svgwrap">
            <svg
              className="ge-svg"
              ref={svgRef}
              viewBox={`0 ${CAM0} 1000 ${WIN_H}`}
              preserveAspectRatio="xMidYMid meet"
              aria-label="Garis putih panjang penuh belokan halus yang digambar mengikuti scroll hingga mata panah di bawah"
            >
              <g transform={`translate(${G.cx} ${G.cy}) scale(${G.s}) translate(-${G.cx} -${G.cy})`}>
                {/* rute abu-abu — terlihat penuh sebelum scroll */}
                <path className="ge-track" d={LINE} aria-hidden="true" />

                {/* garis utama PUTIH — mengisi rute mengikuti scroll */}
                <motion.path ref={pathRef} className="ge-line" d={LINE} pathLength={1} style={{ pathLength: draw }} />

                {/* MATA PANAH di ujung garis — segmen lurus, menghadap bawah */}
                <path
                  ref={arrowRef}
                  className="ge-arrow"
                  d={`M ${END.x - 44} ${END.y - 62} L ${END.x} ${END.y + 6} L ${END.x + 44} ${END.y - 62}`}
                  style={{ opacity: 0 }}
                />

                {/* pena kecil di ujung garis */}
                <g ref={tipRef} className="ge-tip" style={{ opacity: 0 }}>
                  <circle className="ge-tip-halo" r="14" />
                  <circle className="ge-tip-dot" r="5" />
                </g>
              </g>
            </svg>
          </div>
        </div>

        {/* v43: teks penutup LEBIH BESAR (clamp 56–210px, band terpusat)
            — gerbang progres mentah + histeresis; garis TETAP terlihat.
            Panah ↓ kecil DIHAPUI (mata panah peta sudah menunjuk ke teks
            dari atas — tak ada panah ganda). Tiap baris naik dari balik
            mask; tombol SEE ME NOW terakhir. */}
        <AnimatePresence>
          {lineDone && (
            <motion.div
              className="ge-damn"
              initial="hidden"
              animate="show"
              exit="exit"
              variants={{
                hidden: {},
                show: { transition: { staggerChildren: 0.13, delayChildren: 0.08 } },
                exit: { transition: { staggerChildren: 0.045, staggerDirection: -1 } }
              }}
            >
              {['Damn You', 'Really Want', 'To Know Me'].map((t, i) => (
                <motion.span className="ge-mask" key={t} style={{ x: OFFX[i] }}>
                  {/* v43 FIX BUG PENTING: kelas baris teks diganti .ge-line →
                      .ge-row — aturan .ge-line milik GARIS PETA (stroke putih
                      4.6 + filter) sebelumnya JUGA kena span baris teks:
                      stroke putihnya DIWARISI path bintang (bintang tampak
                      putih bertepi tebal) & filter drop-shadow ikut menimpa
                      teks. Kini baris teks bersih — nol warisan SVG. */}
                  <motion.span
                    className="ge-row"
                    variants={{
                      hidden: { y: '114%' },
                      show: {
                        y: '0%',
                        transition: { duration: 0.92, ease: [0.22, 1, 0.36, 1] }
                      },
                      exit: { y: '-108%', transition: { duration: 0.32, ease: [0.55, 0, 1, 0.45] } }
                    }}
                  >
                    {t}
                    {/* v43: percikan bintang tangan — pop & putaran pelan
                        via CSS murni (deterministik saat mount, nol dependensi
                        propagasi variant) */}
                    {i === 0 && (
                      <span className="ge-sparkw" aria-hidden="true">
                        <svg className="ge-spark" viewBox="0 0 24 24">
                          <path d="M12 1.4l2.2 6.9 7 2.3-7 2.3-2.2 6.9-2.2-6.9-7-2.3 7-2.3z" fill="currentColor" />
                        </svg>
                      </span>
                    )}
                    {/* v43: garis coretan kuning menggambar dirinya di bawah
                        "Really Want" — coretan tangan, digambar CSS (dashoffset) */}
                    {i === 1 && (
                      <svg className="ge-under" viewBox="0 0 300 26" aria-hidden="true">
                        <path
                          pathLength={1}
                          d="M4 15 C 52 7, 104 21, 158 13 S 262 9, 296 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="7"
                          strokeLinecap="round"
                        />
                      </svg>
                    )}
                  </motion.span>
                </motion.span>
              ))}

              {/* v42: tombol SEE ME NOW — ikon kubus 3D; kelak mengarah
                  ke halaman "lihat saya sekarang" (3D office — masih
                  dalam proses pembuatan). Sementara: klik → catatan
                  "sedang dibangun".
                  v42 FIX TOMBOL TIDAK DI TENGAH: ini kini <motion.div>
                  (dulu <motion.span> — kena aturan ".ge-damn span {
                  display:block }" yang MENIMPA display:flex-nya, sehingga
                  tombol kubus selama ini rata-kiri di barisnya). */}
              <motion.div
                className="ge-backrow"
                variants={{
                  hidden: { opacity: 0, scale: 0.6 },
                  show: {
                    opacity: 1,
                    scale: 1,
                    transition: { duration: 0.55, ease: [0.34, 1.56, 0.64, 1] }
                  },
                  exit: { opacity: 0, scale: 0.7, transition: { duration: 0.25 } }
                }}
              >
                <button
                  type="button"
                  className={'ge-back' + (soon ? ' is-soon' : '')}
                  onClick={seeMeNow}
                  aria-label="Lihat saya sekarang — 3d office (sedang dibangun)"
                  title="lihat saya sekarang — 3d office"
                >
                  <span className="ge-back-ring" aria-hidden="true" />
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 7.2 12 2.8l8 4.4v9.6L12 21.2 4 16.8V7.2z" />
                    <path d="M4 7.2l8 4.4 8-4.4" />
                    <path d="M12 11.6v9.6" />
                  </svg>
                </button>
                <span className="ge-back-note" aria-live="polite">
                  {soon ? '3d office — sedang dibangun' : 'see me now'}
                </span>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  )
}

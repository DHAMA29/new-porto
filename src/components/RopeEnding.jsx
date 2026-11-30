import React from 'react'
import { useRef, useState } from 'react'
import { motion, useScroll, useSpring, useTransform } from 'framer-motion'
import { PERSON } from '../data/content.js'

/* ==========================================================================
   ARROW ENDING (v21) — revisi total halaman penutup.
   Rencana user: "garis panah melengkung, lengkung ke bawah, scroll lumayan
   jauh agar users penasaran — tapi saat sudah selesai scroll malah kepo
   banget, maka buat halaman terakhir lebih panjang."

   - 3 GARIS PANAH melengkung turun dari atas, saling menyilang lembut,
     semuanya mengarah ke satu titik di bawah — mengikuti arah scroll.
   - Isian PUTIH menyusuri garis mengikuti scroll (pegas lambat = berat &
     super smooth); panah selesai satu per satu → kepala panah POP.
   - Halaman diperpanjang 250svh → 420svh: perjalanan turun terasa jauh,
     rasa penasaran menumpuk, lalu di ujung: "damn kepo banget".
   ========================================================================== */

/* ---- geometri: 3 garis panah melengkung turun (viewBox 1000×760) ---- */
const LINES = [
  {
    /* kiri: melengkung besar ke kanan lalu menukik ke titik akhir */
    d: 'M 96 44 C 300 10, 520 96, 560 220 C 600 344, 420 420, 452 520 C 470 578, 500 606, 508 626',
    start: 0.05,
    end: 0.68
  },
  {
    /* kanan: cermin kiri, menukik sedikit lebih dalam */
    d: 'M 904 44 C 700 10, 480 96, 440 220 C 400 344, 580 420, 548 520 C 530 578, 500 606, 494 626',
    start: 0.12,
    end: 0.76
  },
  {
    /* tengah: bergelombang lembut lurus ke bawah */
    d: 'M 500 20 C 560 120, 430 200, 500 300 C 570 400, 430 480, 496 570 C 506 588, 500 602, 500 620',
    start: 0.2,
    end: 0.84
  }
]

/* kepala panah: segitiga menghadap bawah di titik akhir tiap garis */
const HEADS = [
  { x: 508, y: 648, rot: 14 },
  { x: 494, y: 648, rot: -14 },
  { x: 500, y: 644, rot: 0 }
]

/* satu garis: pemandu gelap + isian putih (inti) — kepala panah terpisah */
function ArrowLine({ line, draw }) {
  const pl = useTransform(draw, [line.start, line.end], [0, 1])
  return (
    <>
      <path className="arr-guide" d={line.d} />
      <motion.path className="arr-core" d={line.d} style={{ pathLength: pl }} />
    </>
  )
}

/* lapisan pendar untuk satu garis (terpisah agar hook tetap di komponen) */
function ArrowGlow({ line, draw }) {
  const pl = useTransform(draw, [line.start, line.end], [0, 1])
  return <motion.path className="arr-glow" d={line.d} style={{ pathLength: pl }} />
}

/* kepala panah — POP (spring) saat garisnya selesai terisi */
function ArrowHead({ head, line, draw, index }) {
  const scale = useTransform(draw, [line.end - 0.045, line.end - 0.005], [0, 1])
  const op = useTransform(draw, [line.end - 0.05, line.end - 0.01], [0, 1])
  return (
    <motion.g
      style={{ scale, opacity: op, transformOrigin: `${head.x}px ${head.y}px` }}
      className="arr-head"
    >
      <path
        d={`M ${head.x} ${head.y + 26} L ${head.x - 17} ${head.y - 12} L ${head.x + 17} ${head.y - 12} Z`}
        transform={`rotate(${head.rot} ${head.x} ${head.y})`}
      />
      {/* nomor kecil di samping kepala panah — urutan mendarat */}
      <text
        className="arr-head-num"
        x={head.x + (index === 1 ? -34 : 34)}
        y={head.y + 4}
        textAnchor="middle"
      >
        {String(index + 1).padStart(2, '0')}
      </text>
    </motion.g>
  )
}

export default function RopeEnding({ onToast }) {
  const secRef = useRef(null)
  const [copied, setCopied] = useState(false)

  /* 420svh — perjalanan panjang membangun rasa penasaran */
  const { scrollYProgress } = useScroll({ target: secRef, offset: ['start start', 'end end'] })
  /* pegas lambat = isian putih mengalir perlahan & halus */
  const draw = useSpring(scrollYProgress, { mass: 1.35, stiffness: 38, damping: 20 })

  /* beat penasaran di tengah perjalanan turun */
  const teaseOp = useTransform(draw, [0.34, 0.44, 0.7, 0.8], [0, 1, 1, 0])
  const teaseY = useTransform(draw, [0.34, 0.44], [22, 0])

  /* teks final — muncul setelah semua panah selesai */
  const tOpacity = useTransform(draw, [0.88, 0.97], [0, 1])
  const tY = useTransform(draw, [0.88, 0.97], [34, 0])
  const tBlur = useTransform(draw, [0.88, 0.97], ['blur(16px)', 'blur(0px)'])
  const tScale = useTransform(draw, [0.88, 0.97], [0.94, 1])

  /* petunjuk gulir — memudar begitu isian dimulai */
  const hOpacity = useTransform(draw, [0.02, 0.14], [1, 0])

  /* pendar + debu di titik akhir panah */
  const spOpacity = useTransform(draw, [0.8, 0.9], [0, 1])

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PERSON.email)
      setCopied(true)
      onToast && onToast('email tersalin ke clipboard!')
      setTimeout(() => setCopied(false), 1800)
    } catch (e) {
      onToast && onToast(PERSON.email)
    }
  }

  return (
    <section className="glow-end sec--dark" id="end" ref={secRef}>
      <div className="ge-sticky">
        <motion.p className="ge-hint" style={{ opacity: hOpacity }}>
          turun terus — ikuti panahnya
        </motion.p>

        <svg
          className="ge-svg"
          viewBox="0 0 1000 700"
          preserveAspectRatio="xMidYMid meet"
          aria-label="Tiga garis panah melengkung turun yang terisi putih saat digulir"
        >
          <defs>
            <filter id="arrGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="7" />
            </filter>
            <filter id="arrTipGlow" x="-220%" y="-220%" width="540%" height="540%">
              <feGaussianBlur stdDeviation="6" />
            </filter>
          </defs>

          {/* lapisan glow — satu filter untuk semua garis (hemat performa) */}
          <g className="arr-glowgroup" filter="url(#arrGlow)" aria-hidden="true">
            {LINES.map((l, k) => (
              <ArrowGlow key={k} line={l} draw={draw} />
            ))}
          </g>

          {/* pemandu gelap + isian inti putih */}
          {LINES.map((l, k) => (
            <ArrowLine key={k} line={l} draw={draw} />
          ))}

          {/* kepala panah — pop saat garisnya selesai */}
          {HEADS.map((h, k) => (
            <ArrowHead key={k} head={h} line={LINES[k]} draw={draw} index={k} />
          ))}

          {/* titik & debu di ujung bawah */}
          <g className="tor-tip">
            <motion.circle
              className="tor-tipglow"
              cx="500" cy="682" r="7"
              style={{ opacity: spOpacity }}
              filter="url(#arrTipGlow)"
            />
            <motion.circle
              className="tor-tipdot"
              cx="500" cy="682" r="3"
              style={{ opacity: spOpacity }}
            />
          </g>
        </svg>

        {/* beat penasaran di tengah perjalanan */}
        <motion.p className="ge-tease" style={{ opacity: teaseOp, y: teaseY }}>
          masih turun…? sabar, hampir sampai.
        </motion.p>

        {/* teks penutup — muncul setelah semua panah penuh */}
        <div className="ge-text">
          <motion.div style={{ opacity: tOpacity, y: tY, filter: tBlur, scale: tScale }} className="ge-line">
            <span className="ge-damn">damn</span>
            <span className="ge-main">
              kepo <em>banget</em>
            </span>
          </motion.div>
        </div>

        <div className="ge-links">
          <button type="button" className="ge-link ge-link--email" onClick={copyEmail}>
            {copied ? 'tersalin ✓' : PERSON.email}
          </button>
          <span aria-hidden="true">·</span>
          <a className="ge-link" href={PERSON.github} target="_blank" rel="noopener">github →</a>
          <span aria-hidden="true">·</span>
          <a className="ge-link" href={PERSON.instagram} target="_blank" rel="noopener">instagram →</a>
          <span aria-hidden="true">·</span>
          <a className="ge-link" href={PERSON.cv} target="_blank" rel="noopener">cv →</a>
        </div>

        <footer className="ge-footer">
          <p>© 2026 dhama shidqi putra — yogyakarta</p>
          <p className="ge-footer-note">react · framer motion · typing · lenis — deployed on vercel</p>
        </footer>
      </div>
    </section>
  )
}

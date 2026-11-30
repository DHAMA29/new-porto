import React, { useRef, useState, useEffect, useLayoutEffect } from 'react'
import { motion, useScroll, useSpring, useTransform, useReducedMotion } from 'framer-motion'
import { HIGHLIGHTS } from '../data/content.js'
import { TitleMask, Doodle } from './Doodles.jsx'
import WaveDivider from './WaveDivider.jsx'

import k1 from '../assets/kenangan-1.jpg'
import k2 from '../assets/kenangan-2.jpg'
import k3 from '../assets/kenangan-3.jpg'

/* ==========================================================================
   HIGHLIGHTS (v37) — “PENERBANGAN MALAM / NIGHT FLIGHT” — redesain total
   kelima (revisi user: museum v36 “tidak sesuai — coba konsep lain, tema
   pesawat / traveling adventure tentang foto hidup saya”).
   Konsep: pesawat kecil men-TOWING satu banner panjang berisi FOTO HIDUP
   SAYA melintasi langit malam (silsilah langsung pesawat+banner di hero):
   - Gulir = banner ditarik berjalan (dinding digeser translateX — pola
     v36 yang terbukti bebas bug; TANPA zoom / transform-origin v35).
   - Pesawat PARKIR di kiri layar (fixed): baling-baling berputar (steps,
     tanpa blur), lampu ekor berkedip, badan naik-turun halus. Tali tow
     TEGANG dari ekor pesawat sampai tepi kanan layar (fixed) — bingkai
     foto “menggantung” di tali lewat kail kecil dan meluncur sepanjang
     tali persis jemuran (titik gantung ikut bergeser — fisikanya pas).
   - FOTO HIDUP: setiap foto grayscale; begitu pesawat melintasinya
     (item masuk zona sorot) foto BERKEMBANG jadi BERWARNA (hover juga).
   - Langit: bintang 2 lapis parallax + bulan sabit + awan garis putih.
   - Ujung: panel LANDING (landasan + menara + kincir angin) lalu pesawat
     turun & layar memutih — “fajar menjelang” → sambung halaman LET'S
     MAKE yang putih. Latar & tinta tegas #121212 / #ffffff, nol gradasi,
   ========================================================================== */

const SRC = { k1, k2, k3 }
const N = HIGHLIGHTS.frames.length

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
const seg = (v, a, b) => clamp01((v - a) / (b - a))
const EASE = [0.22, 1, 0.36, 1]

/* ---------- bintang deterministik (mulberry32 — stabil antar render) ---------- */
const mulberry32 = (seed) => () => {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
function makeStars(seed, count) {
  const rnd = mulberry32(seed)
  return Array.from({ length: count }, (_, i) => ({
    x: +(rnd() * 100).toFixed(2),
    y: +(rnd() * 88).toFixed(2),
    s: +(1.2 + rnd() * 2.2).toFixed(2),
    o: +(0.28 + rnd() * 0.6).toFixed(2),
    tw: i % 4 === 0 ? +(rnd() * 3).toFixed(2) : 0
  }))
}
const STARS_A = makeStars(20260401, 26)
const STARS_B = makeStars(77031, 18)

/* ---------- awan garis (line-art putih) ---------- */
function Cloud({ className }) {
  return (
    <svg className={className} viewBox="0 0 150 46" fill="none" aria-hidden="true">
      <path
        d="M12 36c-6 0-9-4-9-8s4-7 8-7c1-8 8-13 15-13 6 0 11 3 13 8 2-2 5-3 8-3 6 0 11 5 11 11 5 0 9 3 9 8s-4 8-9 8H12z"
        stroke="rgba(255,255,255,0.34)"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M34 44h44" stroke="rgba(255,255,255,0.2)" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

/* ---------- pesawat pen-tow (menghadap kiri, siluet putih) ---------- */
function TowPlane({ descY }) {
  return (
    <motion.div className="fl-plane" style={{ y: descY }} aria-hidden="true">
      <svg className="fl-plane-svg" viewBox="0 0 150 62" fill="none">
        {/* badan siluet putih — hidung di kiri */}
        <path
          d="M14 35 C 38 23, 94 20, 126 27 C 135 29, 135 36, 126 38 C 94 45, 38 43, 14 37 C 10 36.4, 10 35.6, 14 35 Z"
          fill="#ffffff"
        />
        {/* jendela kokpit */}
        <path d="M24 31 C 30 27, 38 26, 44 27 L 42 33 C 36 32, 29 32, 24 31 Z" fill="#121212" />
        {/* sayap utama menyapu ke belakang */}
        <path d="M74 33 L 104 12 L 116 14 L 92 35 Z" fill="#ffffff" />
        {/* sirip ekor */}
        <path d="M118 29 L 130 8 L 140 10 L 130 31 Z" fill="#ffffff" />
        {/* roda/ski kecil */}
        <path d="M46 43 L 42 50 M52 43 L 50 50" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
        {/* baling-baling di hidung — berputar gaya kartun (steps, tanpa blur) */}
        <g transform="translate(13 36)">
          <g className="fl-prop">
            <line x1="-12" y1="0" x2="12" y2="0" stroke="#ffffff" strokeWidth="3.6" strokeLinecap="round" />
            <line x1="-8.5" y1="-8.5" x2="8.5" y2="8.5" stroke="#ffffff" strokeWidth="3.6" strokeLinecap="round" />
            <circle r="2.8" fill="#ffffff" />
          </g>
        </g>
        {/* lampu navigasi ekor — kedip steps */}
        <circle className="fl-beacon" cx="136" cy="12" r="3.2" fill="#ffffff" />
      </svg>
      {/* tali tow — dari ekor pesawat sampai tepi kanan layar (fixed) */}
      <span className="fl-rope" />
    </motion.div>
  )
}

/* ---------- satu bingkai foto menggantung di tali ---------- */
function FlightFrame({ f, i, on, reduced }) {
  const rot = f.rot || 0
  const itemVar = {
    hidden: { opacity: 0, y: 70 },
    show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } }
  }
  const hangVar = {
    hidden: { rotate: rot * 4.2 },
    show: { rotate: rot, transition: { duration: 0.9, ease: EASE } }
  }
  const plqVar = {
    hidden: { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0, transition: { delay: 0.15, duration: 0.5, ease: EASE } }
  }

  return (
    <motion.figure
      className={'fl-item' + (on ? ' is-on' : '')}
      variants={itemVar}
      initial={reduced ? 'show' : 'hidden'}
      whileInView="show"
      viewport={{ margin: '-18% 0px -18% 0px' }}
    >
      {/* kail + tali gantung (jemuran di tali tow) */}
      <svg className="fl-hook" viewBox="0 0 120 46" fill="none" aria-hidden="true">
        <circle cx="60" cy="6" r="4" fill="none" stroke="#ffffff" strokeWidth="2.4" />
        <path d="M60 10 L 26 44" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M60 10 L 94 44" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
      </svg>

      {/* bingkai polaroid putih — goyang pelan seperti menggantung */}
      <motion.div className="fl-hang" variants={hangVar}>
        <div
          className="fl-sway"
          style={{ animationDelay: (i % 3) * -2.4 + 's', animationDuration: 6.5 + (i % 4) * 0.8 + 's' }}
        >
          <div className="fl-frame">
          <div className="fl-art">
            {f.kind === 'photo' && <img src={SRC[f.src]} alt={f.caption} loading="lazy" />}
            {f.kind === 'icon' && (
              <span className="fl-doodle">
                <Doodle kind={f.icon} color="#ffffff" size={92} strokeWidth={1.6} />
              </span>
            )}
            {f.kind === 'meta' && <MiniSite />}
          </div>
          <span className="fl-tag">log {String(i + 1).padStart(2, '0')}</span>
        </div>

        <motion.figcaption className="fl-plaque" variants={plqVar}>
          <span className="fl-pl-cap">{f.caption}</span>
          <span className="fl-pl-note">{f.note}</span>
        </motion.figcaption>
      </div>
      </motion.div>
    </motion.figure>
  )
}

/* jendela browser mini — karya “this site” */
function MiniSite() {
  return (
    <span className="fl-window">
      <span className="fl-window-bar" aria-hidden="true">
        <i /><i /><i />
      </span>
      <span className="fl-window-body">portfolio.exe</span>
      <span className="fl-window-here">
        you are here
        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 4v11M7 11l5 5 5-5" />
        </svg>
      </span>
    </span>
  )
}

/* ---------- panel landing: landasan + menara + kincir angin ---------- */
function LandingPad() {
  return (
    <svg className="fl-runway" viewBox="0 0 300 130" fill="none" aria-hidden="true">
      {/* landasan */}
      <path d="M10 112 H 290" stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M60 112 h34M126 112 h34M192 112 h34" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
      {/* lampu tepi landasan */}
      {[34, 96, 158, 220, 282].map((x) => (
        <circle key={x} cx={x} cy="122" r="3" fill="#ffffff" />
      ))}
      {/* menara kontrol */}
      <path d="M46 112 V 74 M38 74 h16 M42 74 V 62 h8 v12" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M36 62 h20 l-4 -12 h-12 z" stroke="#ffffff" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M46 50 V 40" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="46" cy="38" r="2.4" fill="#ffffff" />
      {/* kincir angin / windsock */}
      <path d="M238 112 V 66" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M238 66 h30 l-8 8 8 8 h-30 z" stroke="#ffffff" strokeWidth="2.4" strokeLinejoin="round" fill="none" />
    </svg>
  )
}

export default function Highlights() {
  const reduced = useReducedMotion()
  const secRef = useRef(null)
  const walkRef = useRef(null)
  const wallRef = useRef(null)
  const shiftRef = useRef(0)
  const pRef = useRef(null)
  const centersRef = useRef([])
  const activeRef = useRef(0)
  const [active, setActive] = useState(0)

  const { scrollYProgress } = useScroll({ target: secRef, offset: ['start start', 'end end'] })
  const p = useSpring(scrollYProgress, { mass: 1, stiffness: 58, damping: 22 })
  pRef.current = p

  /* judul tampil dulu, memudar saat penerbangan dimulai */
  const headO = useTransform(p, (v) => 1 - seg(v, 0.045, 0.10))
  /* banner ditarik ke kiri sepanjang langit */
  const xT = useTransform(p, (v) => -shiftRef.current * seg(v, 0.07, 0.92))
  /* pesawat menurun mendekati landasan (landing) */
  const descY = useTransform(p, (v) => seg(v, 0.85, 0.94) * 110)
  /* fajar — memutih perlahan → sambung halaman let's make (putih) */
  const exitO = useTransform(p, (v) => seg(v, 0.945, 0.992))

  /* FOTO HIDUP: item yang dilintasi PESAWAT (paling dekat tengah layar)
     yang “hidup” — dihitung dari progres, deterministik dua arah */
  useEffect(() => {
    const un = p.on('change', (v) => {
      const centers = centersRef.current
      if (!centers.length) return
      const wallX = -shiftRef.current * seg(v, 0.07, 0.92)
      const mid = (walkRef.current ? walkRef.current.clientWidth : window.innerWidth) / 2
      let best = 0
      let bd = Infinity
      centers.forEach((c, i) => {
        const d = Math.abs(c + wallX - mid)
        if (d < bd) { bd = d; best = i }
      })
      if (best !== activeRef.current) {
        activeRef.current = best
        setActive(best)
      }
    })
    return un
  }, [p])

  /* ukur lebar banner + pusat tiap bingkai (setelah font & layout siap) */
  const measure = () => {
    const wall = wallRef.current
    const walk = walkRef.current
    if (!wall || !walk) return
    const s = Math.max(0, wall.scrollWidth - walk.clientWidth)
    centersRef.current = [...wall.querySelectorAll('.fl-item')].map(
      (el) => el.offsetLeft + el.offsetWidth / 2
    )
    if (Math.abs(s - shiftRef.current) > 1) {
      shiftRef.current = s
      requestAnimationFrame(() => {
        const sp = pRef.current
        if (sp) sp.set(sp.get() + 0.0001)
      })
    }
  }

  useLayoutEffect(() => {
    measure()
    window.addEventListener('resize', measure)
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => measure())
    const t = setTimeout(measure, 500)
    return () => {
      window.removeEventListener('resize', measure)
      clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <section
      className={'hl-sec sec--dark' + (reduced ? ' is-reduced' : '')}
      id="highlight"
      ref={secRef}
    >
      <div className="hl-sticky">
        <WaveDivider theme="dark" accent="#ffffff" />

        <motion.div className="sec-head hl-head" style={reduced ? undefined : { opacity: headO }}>
          <span className="sec-tag">{HIGHLIGHTS.tag}</span>
          <h2 className="sec-title">
            <TitleMask>night flight<em>.</em></TitleMask>
          </h2>
          <p className="hl-hint">{HIGHLIGHTS.hint}</p>
        </motion.div>

        {/* langit malam */}
        <div className="fl-sky" aria-hidden="true">
          {[STARS_A, STARS_B].map((set, li) => (
            <div className={'fl-stars fl-stars--' + (li === 0 ? 'a' : 'b')} key={li}>
              {/* dua salinan medan bintang — loop geser mulus */}
              {[0, 1].map((dup) => (
                <div className="fl-field" key={dup} style={{ left: dup * 50 + '%' }}>
                  {set.map((s, i) => (
                    <span
                      key={i}
                      className={'fl-star' + (s.tw ? ' fl-star--tw' : '')}
                      style={{ left: s.x + '%', top: s.y + '%', width: s.s, height: s.s, opacity: s.o, animationDelay: s.tw ? s.tw + 's' : undefined }}
                    />
                  ))}
                </div>
              ))}
            </div>
          ))}
          {/* bulan sabit */}
          <svg className="fl-moon" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <path d="M42 8a24 24 0 1 0 14 38A22 22 0 0 1 42 8z" fill="#ffffff" opacity="0.92" />
          </svg>
          <Cloud className="fl-cloud fl-cloud--1" />
          <Cloud className="fl-cloud fl-cloud--2" />
        </div>

        {/* banner ditarik pesawat */}
        <div className="hl-walk" ref={walkRef}>
          <motion.div
            className="hl-wall"
            ref={wallRef}
            style={reduced ? undefined : { x: xT }}
          >
            {/* panel masuk — tulisan di langit */}
            <div className="fl-intro">
              <span className="fl-intro-kicker">flight dh-29 &middot; night cargo</span>
              <span className="fl-intro-hand">{HIGHLIGHTS.intro}</span>
              <span className="fl-intro-arrow">
                <Doodle kind="arrow" color="#ffffff" size={52} strokeWidth={2.2} />
              </span>
            </div>

            {/* foto-foto hidup */}
            {HIGHLIGHTS.frames.map((f, i) => (
              <FlightFrame
                key={f.frame}
                f={f}
                i={i}
                on={i === active}
                reduced={reduced}
              />
            ))}

            {/* panel landing */}
            <div className="fl-end">
              <span className="fl-end-hand">{HIGHLIGHTS.tail}</span>
              <LandingPad />
              <span className="fl-end-note">{HIGHLIGHTS.endNote}</span>
            </div>
          </motion.div>

          {/* pesawat pen-tow — parkir di kiri langit (dalam koridor walk
              agar tali tow SEGARIS dengan kail bingkai) */}
          {!reduced && <TowPlane descY={descY} />}
        </div>

        {/* indikator log penerbangan */}
        <div className="hl-dots" aria-hidden="true">
          <span className="hl-dots-label">
            log {String(active + 1).padStart(2, '0')} / {String(N).padStart(2, '0')}
          </span>
          <span className="hl-dots-row">
            {HIGHLIGHTS.frames.map((f, i) => (
              <i key={f.frame} className={i === active ? 'is-on' : ''} />
            ))}
          </span>
        </div>

        {/* fajar — memudar ke PUTIH (sambung let's make) */}
        {!reduced && (
          <motion.div className="hl-exitfade" style={{ opacity: exitO }} aria-hidden="true" />
        )}
      </div>
    </section>
  )
}

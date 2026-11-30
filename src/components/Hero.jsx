import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { TypeLine } from '../hooks/useTypewriter.jsx'
import { PERSON } from '../data/content.js'
import MascotFace from './MascotFace.jsx'
import DotsBG from './DotsBG.jsx'
import { FloatDoodle } from './Doodles.jsx'

/* ==========================================================================
   HERO — halaman pertama (putih). Nyaris tanpa teks:
   nama raksasa berwarna + satu baris typing + strip meta + maskot.
   v24: PESAWAT MAJU membawa PITA PESAN ACAK — tiap lintasan memilih satu
   pesan tanpa kata nama (software engineer, universitas gadjah mada, dll),
   plus tinggi, durasi, skala, dan warna pita acak. Semua di belakang nama.
   ========================================================================== */

const LETTERS = [
  { ch: 'D', c: '#1E45FC' },
  { ch: 'H', c: '#FF3B30' },
  { ch: 'A', c: '#FFD400' },
  { ch: 'M', c: '#7C3AED' },
  { ch: 'A', c: '#0F7B6C' }
]

/* warna pita — dipilih acak tiap lintasan */
const BANNER_STYLES = [
  { c: '#FFD400', ink: '#121212' },
  { c: '#1E45FC', ink: '#ffffff' },
  { c: '#FF3B30', ink: '#ffffff' },
  { c: '#0F7B6C', ink: '#ffffff' },
  { c: '#F97316', ink: '#121212' }
]

/* v24: pesan acak di pita — TANPA kata nama; berganti tiap lintasan */
const PLANE_MSGS = [
  'software engineer',
  'universitas gadjah mada',
  'open to internship',
  'yogyakarta · indonesia',
  'gulir untuk menjelajah',
  'react · flutter · laravel',
  'kode · kopi · rasa penasaran',
  'selamat datang!'
]

const randCfg = () => ({
  top: 7 + Math.random() * 19, // 7–26% tinggi langit
  dur: 17 + Math.random() * 11, // 17–28 detik per lintasan
  delay: 0.3 + Math.random() * 2.2,
  scale: 0.72 + Math.random() * 0.34,
  bobDur: 3 + Math.random() * 1.8,
  banner: BANNER_STYLES[Math.floor(Math.random() * BANNER_STYLES.length)],
  msg: PLANE_MSGS[Math.floor(Math.random() * PLANE_MSGS.length)]
})

/* ---- v23: pesawat perahu terbang MAJU + pita ditarik ---- */
function PlaneRig() {
  const [pass, setPass] = useState(0)
  const [cfg, setCfg] = useState(randCfg)

  const onFlyEnd = (e) => {
    if (e.target !== e.currentTarget || e.animationName !== 'hs-cross') return
    setCfg(randCfg())
    setPass((p) => p + 1) // key berganti → animasi lintasan baru dimulai
  }

  return (
    <span
      key={pass}
      className="hs-plane"
      style={{
        top: cfg.top + '%',
        animationDuration: cfg.dur + 's',
        animationDelay: cfg.delay + 's',
        '--s': cfg.scale,
        '--bob-dur': cfg.bobDur + 's',
        '--banner-c': cfg.banner.c,
        '--banner-ink': cfg.banner.ink
      }}
      onAnimationEnd={onFlyEnd}
    >
      <span className="hs-rig">
        <span className="hs-bobwrap">
          {/* pita yang ditarik pesawat — pesan acak, berkibar */}
          <span className="hs-banner">
            <span className="hs-banner-flag">
              <span className="hs-banner-txt">{cfg.msg}</span>
            </span>
            <i className="hs-rope" aria-hidden="true" />
          </span>

          {/* pesawat — svg di-mirror supaya HIDUNG ke kanan (maju) */}
          <span className="hs-plane-tilt">
            <svg viewBox="-90 20 500 175" fill="none">
              {/* jejak uap — di BELAKANG ekor (menjadi kiri visual setelah mirror) */}
              <path
                d="M316 88 C 344 80 358 94 386 88"
                stroke="#1E45FC"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="1 13"
                opacity="0.35"
              />
              <path
                d="M324 106 C 350 100 364 110 390 106"
                stroke="#1E45FC"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="1 15"
                opacity="0.22"
              />
              {/* pontoon + tiang penyangga */}
              <path d="M140 122 L150 160 M218 120 L226 160" stroke="#121212" strokeWidth="5" strokeLinecap="round" />
              <rect x="118" y="156" width="116" height="20" rx="10" fill="#FFD400" stroke="#121212" strokeWidth="5" />
              {/* lambung */}
              <path
                d="M76 98 C76 80 94 72 118 71 L250 76 C272 78 288 84 294 90 L296 97 C290 106 270 113 246 116 L124 120 C98 121 76 114 76 98 Z"
                fill="#FFD400"
                stroke="#121212"
                strokeWidth="5"
                strokeLinejoin="round"
              />
              {/* kaca depan + jendela kabin */}
              <path d="M94 76 L120 74.5 L120 93 L102 95 Z" fill="#121212" />
              <rect x="136" y="80" width="15" height="16" rx="6" fill="#121212" />
              <rect x="158" y="81" width="15" height="16" rx="6" fill="#121212" />
              <rect x="180" y="82" width="15" height="16" rx="6" fill="#121212" />
              {/* sayap tinggi + tiang sayap */}
              <path d="M124 80 L118 120 M240 66 L232 118" stroke="#121212" strokeWidth="5" strokeLinecap="round" />
              <path
                d="M108 64 L244 55 C256 54.5 262 60 260 68 L258 74 L116 82 C108 82 104 76 108 64 Z"
                fill="#FFD400"
                stroke="#121212"
                strokeWidth="5"
                strokeLinejoin="round"
              />
              {/* mesin + baling-baling (berputar) */}
              <g className="hs-prop">
                <circle cx="108" cy="47" r="26" stroke="#121212" strokeWidth="2" strokeDasharray="4 7" opacity="0.25" fill="none" />
                <ellipse cx="108" cy="28" rx="4.5" ry="17" fill="#121212" />
                <ellipse cx="108" cy="66" rx="4.5" ry="17" fill="#121212" />
                <circle cx="108" cy="47" r="6" fill="#121212" />
              </g>
              <rect x="114" y="36" width="30" height="24" rx="9" fill="#121212" />
              {/* ekor merah */}
              <path
                d="M264 92 C266 74 272 60 282 52 C290 46 300 50 298 60 C294 72 292 82 292 94 Z"
                fill="#FF3B30"
                stroke="#121212"
                strokeWidth="5"
                strokeLinejoin="round"
              />
              <path d="M252 90 L300 85 L302 96 L258 100 Z" fill="#FFD400" stroke="#121212" strokeWidth="4" strokeLinejoin="round" />
            </svg>
          </span>
        </span>
      </span>
    </span>
  )
}

/* ---- v23: langit hero (pesawat + awan + balon) ---- */
function HeroSky() {
  return (
    <div className="hero-sky" aria-hidden="true">
      {/* awan — hanyut pelan, kecepatan beda-beda (parallax) */}
      <span className="hs-cloud hs-cloud--1" />
      <span className="hs-cloud hs-cloud--2" />
      <span className="hs-cloud hs-cloud--3" />

      {/* balon udara merah — mengintip dari tepi kanan, naik-turun pelan */}
      <span className="hs-balloon">
        <svg viewBox="0 0 120 190" fill="none">
          <path
            d="M8 62 C8 22 32 8 60 8 C88 8 112 22 112 62 C112 96 84 118 66 130 L54 130 C36 118 8 96 8 62 Z"
            fill="#FF3B30"
            stroke="#121212"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path d="M34 13 C26 27 22 45 24 66 C26 96 40 116 52 127" stroke="#121212" strokeWidth="3" strokeLinecap="round" opacity="0.4" />
          <path d="M86 13 C94 27 98 45 96 66 C94 96 80 116 68 127" stroke="#121212" strokeWidth="3" strokeLinecap="round" opacity="0.4" />
          <path d="M60 8 L60 128" stroke="#121212" strokeWidth="3" opacity="0.28" />
          <path d="M50 130 L46 158 M70 130 L74 158" stroke="#121212" strokeWidth="3" strokeLinecap="round" />
          <rect x="44" y="156" width="32" height="24" rx="6" fill="#F97316" stroke="#121212" strokeWidth="4" />
          <path d="M48 164 h24 M48 171 h24" stroke="#121212" strokeWidth="2" opacity="0.35" />
        </svg>
      </span>

      {/* pesawat MAJU membawa pita — lintasan acak */}
      <PlaneRig />
    </div>
  )
}

function Clock() {
  const [t, setT] = useState('--:--:--')
  useEffect(() => {
    const tick = () => {
      try {
        setT(
          new Intl.DateTimeFormat('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
            timeZone: 'Asia/Jakarta'
          }).format(new Date())
        )
      } catch (e) {
        setT(new Date().toLocaleTimeString('id-ID'))
      }
    }
    tick()
    const iv = setInterval(tick, 1000)
    return () => clearInterval(iv)
  }, [])
  return <span className="hero-clock">{t}</span>
}

export default function Hero({ opened }) {
  const show = opened

  return (
    <section className="hero sec--light" id="home">
      <DotsBG theme="light" />

      {/* v23 langit: pesawat maju + pita + awan + balon — di belakang nama */}
      <HeroSky />

      {/* doodle svg unik — melayang pelan di sekeliling nama */}
      <FloatDoodle kind="spark" color="#1E45FC" size={30} className="hd hd--1" dur={6.5} />
      <FloatDoodle kind="squiggle" color="#FF3B30" size={34} className="hd hd--2" dur={7.5} delay={0.5} />
      <FloatDoodle kind="asterisk" color="#FFD400" size={26} className="hd hd--3" dur={5.8} delay={0.2} />
      <FloatDoodle kind="planet" color="#7C3AED" size={38} className="hd hd--4" dur={8.5} delay={0.8} />
      <FloatDoodle kind="circleDash" color="#0F7B6C" size={30} className="hd hd--5" dur={7} delay={0.35} />
      <FloatDoodle kind="cross" color="#DB2777" size={22} className="hd hd--6" dur={6} delay={1} />

      <div className="hero-center">
        <h1 className="hero-name" aria-label="DHAMA">
          {LETTERS.map((l, i) => (
            <motion.span
              key={i}
              className="hero-letter"
              style={{ color: l.c, '--i': i }}
              initial={{ y: 110, opacity: 0, rotate: 6 }}
              animate={show ? { y: 0, opacity: 1, rotate: 0 } : {}}
              transition={{ delay: 0.1 + i * 0.055, type: 'spring', mass: 1, stiffness: 150, damping: 16 }}
              whileHover={{ y: -18, rotate: i % 2 ? 4 : -4, transition: { type: 'spring', stiffness: 300, damping: 12 } }}
            >
              {l.ch}
            </motion.span>
          ))}
        </h1>

        <motion.p
          className="hero-type"
          initial={{ opacity: 0 }}
          animate={show ? { opacity: 1 } : {}}
          transition={{ delay: 0.45, duration: 0.35 }}
        >
          <span className="hero-type-prompt" aria-hidden="true">~$</span>{' '}
          <TypeLine phrases={PERSON.roles} className="hero-type-txt" startDelay={650} />
        </motion.p>
      </div>

      <motion.div
        className="hero-mascot"
        initial={{ opacity: 0, y: 30, rotate: -6 }}
        animate={show ? { opacity: 1, y: 0, rotate: -4 } : {}}
        transition={{ delay: 0.62, type: 'spring', mass: 0.9, stiffness: 100, damping: 14 }}
      >
        <MascotFace />
      </motion.div>

      <motion.ul
        className="hero-meta"
        initial={{ opacity: 0, y: 16 }}
        animate={show ? { opacity: 1, y: 0 } : {}}
        transition={{ delay: 0.78, duration: 0.45 }}
      >
        <li>{PERSON.location}</li>
        <li aria-hidden="true">·</li>
        <li className="hero-meta-school">{PERSON.school}</li>
        <li className="hero-meta-sep-school" aria-hidden="true">·</li>
        <li><Clock /> WIB</li>
        <li aria-hidden="true">·</li>
        <li className="hero-open">
          <i className="hero-open-dot" />
          open to internship
        </li>
      </motion.ul>
    </section>
  )
}

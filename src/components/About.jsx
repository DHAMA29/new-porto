import React from 'react'
import { motion } from 'framer-motion'
import { ABOUT, SIM } from '../data/content.js'
import { Doodle } from './Doodles.jsx'
import WaveDivider from './WaveDivider.jsx'
import simPhoto from '../assets/sim-photo.jpg'

/* ==========================================================================
   ABOUT (v32) — HALAMAN KEDUA (bg putih).
   - v32 (revisi user): ikon & tulisan “20 public repos · 6 languages ·
     4 focus areas” (doodle SVG) DIHAPUS SELURUHNYA dari halaman about.
   - JARAK DIBERIKAN antara garis pembatas atas dengan tulisan + SIM.
   - Garis bawah kata kunci DIGANTI LATAR WARNA MENCOLOK berbentuk
     persegi panjang (revisi): "Software Engineering" (merah).
   - SIM Bikini Bottom ditata ULANG MENIRU GAMBAR REFERENSI.
   - Dekorasi laut: gelembung naik + bintang laut (tetap).
   ========================================================================== */

/* ---- v27: highlight persegi panjang di belakang frasa kunci.
       Variant dipicu dari SPAN INDUK (lebarnya penuh = IntersectionObserver
       selalu kena). v27: rect MASUK DARI KIRI BERGERAK KE KANAN (revisi
       "animasi masuk ke kanan") — hanya dipakai untuk "software engineering";
       background "Gadjah Mada University" DIHAPUS (teks polos). ---- */
function KeyHL({ children, color = '#FF3B30', delay = 0.72 }) {
  return (
    <motion.span
      className="au-hl"
      style={{ '--hl': color }}
      initial="hide"
      whileInView="show"
      viewport={{ once: true, margin: '-16% 0px' }}
    >
      <motion.span
        className="au-hl-bg"
        variants={{ hide: { x: '-104%', scaleX: 0.82 }, show: { x: '0%', scaleX: 1 } }}
        transition={{ delay, duration: 0.66, ease: [0.22, 1, 0.36, 1] }}
        aria-hidden="true"
      />
      <motion.span
        className="au-hl-txt"
        variants={{ hide: { color: '#121212' }, show: { color: '#ffffff' } }}
        transition={{ delay: delay + 0.32, duration: 0.4 }}
      >
        {children}
      </motion.span>
    </motion.span>
  )
}

/* satu frasa pernyataan — muncul berurutan saat masuk layar */
function Phrase({ children, delay = 0, className = '', y = 26 }) {
  return (
    <motion.span
      className={'au-p ' + className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-16%' }}
      transition={{ delay, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.span>
  )
}

/* ---- dekorasi dunia bawah laut (Bikini Bottom) ---- */
const BUBBLES = [
  { l: 4, s: 14, d: 0, dur: 11 },
  { l: 12, s: 9, d: 3.4, dur: 13 },
  { l: 22, s: 18, d: 1.6, dur: 10 },
  { l: 55, s: 11, d: 5.2, dur: 12.5 },
  { l: 68, s: 16, d: 2.4, dur: 11.5 },
  { l: 80, s: 8, d: 6.1, dur: 14 },
  { l: 92, s: 13, d: 0.8, dur: 12 }
]

function SeaDecor() {
  return (
    <div className="au-sea" aria-hidden="true">
      {BUBBLES.map((b, i) => (
        <span
          key={i}
          className="au-bub"
          style={{ left: b.l + '%', width: b.s, height: b.s, animationDelay: b.d + 's', animationDuration: b.dur + 's' }}
        />
      ))}
      <span className="au-star">
        <svg viewBox="0 0 90 90" fill="none">
          <path
            d="M45 6 L57 32 L86 34 L64 54 L71 84 L45 68 L19 84 L26 54 L4 34 L33 32 Z"
            fill="#F97316"
            stroke="#121212"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          <circle cx="38" cy="40" r="2.6" fill="#121212" />
          <circle cx="52" cy="40" r="2.6" fill="#121212" />
          <path d="M41 50 q4 4 8 0" stroke="#121212" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      </span>
    </div>
  )
}

export default function About() {
  return (
    <section className="about sec--light" id="about">
      <WaveDivider theme="light" accent="#FF3B30" />
      <SeaDecor />

      <div className="about-wrap">
        <div className="about-grid">
          <div className="about-story">
            <h2 className="about-line" aria-label={ABOUT.line.aria}>
              <Phrase delay={0.05}>{ABOUT.line.lead}</Phrase>{' '}
              <Phrase delay={0.16} y={30}>
                <KeyHL color="#FF3B30" delay={0.78}>{ABOUT.line.key}</KeyHL>
              </Phrase>{' '}
              <Phrase delay={0.27}>{ABOUT.line.mid}</Phrase>{' '}
              <Phrase delay={0.38} className="au-serif" y={30}>
                {ABOUT.line.it}
              </Phrase>
              <Phrase delay={0.48}>{ABOUT.line.end}</Phrase>
            </h2>

            {/* gelombang kecil — aksen bawah laut */}
            <motion.svg
              className="au-wave"
              viewBox="0 0 260 26"
              fill="none"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true, margin: '-12%' }}
              transition={{ delay: 0.6, duration: 0.6 }}
            >
              <path
                d="M2 16 C 26 4, 50 24, 74 14 S 122 4, 146 16 S 194 26, 218 12 S 246 8, 258 16"
                stroke="#1E45FC"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </motion.svg>
          </div>

          <aside className="about-idwrap">
            {/* SIM BIKINI BOTTOM — proporsi kartu ID mendatar */}
            <motion.div
              className="sim-wrap"
              initial={{ opacity: 0, x: 64, rotate: -8 }}
              whileInView={{ opacity: 1, x: 0, rotate: -2 }}
              viewport={{ once: true, margin: '-12%' }}
              whileHover={{ rotate: 0, scale: 1.015 }}
              transition={{ type: 'spring', mass: 0.9, stiffness: 90, damping: 14 }}
            >
              <div className="sim-card" role="img" aria-label="SIM Bikini Bottom atas nama Dhama Shidqi Putra">
                {/* strip oranye-kuning diagonal — seperti pita atas kartu pada gambar */}
                <span className="sim-band" aria-hidden="true">
                  <i /><i /><i /><i /><i /><i /><i /><i /><i /><i />
                </span>

                <header className="sim-head">
                  <div className="sim-head-l">
                    <h4 className="sim-title-top">{SIM.titleTop}</h4>
                    <span className="sim-title-sub">{SIM.titleSub}</span>
                  </div>
                  <span className="sim-class">CLASS: {SIM.classVal}</span>
                </header>

                <div className="sim-main">
                  {/* foto + tanda tangan di bawahnya — seperti gambar */}
                  <div className="sim-photo-side">
                    <div className="sim-photo">
                      <img src={simPhoto} alt="Foto Dhama Shidqi Putra" loading="lazy" />
                    </div>
                    <span className="sim-sign">{SIM.sign}</span>
                  </div>

                  {/* baris field meniru gambar: nama besar → alamat → kota
                      → NO./CLASS → EXPIRES/DOB → SEX/HAIR/EYES → HT/WT */}
                  <div className="sim-info">
                    <h5 className="sim-name">{SIM.name}</h5>
                    <span className="sim-addr">{SIM.addr}</span>
                    <span className="sim-city">{SIM.city}</span>

                    <div className="sim-frow sim-frow--strong">
                      <span><b>NO.</b> {SIM.licNo}</span>
                      <span><b>CLASS</b> {SIM.classVal}</span>
                    </div>
                    <div className="sim-frow">
                      <span><b>EXPIRES</b> {SIM.expires}</span>
                      <span><b>DOB</b> {SIM.dob}</span>
                    </div>
                    <div className="sim-frow">
                      <span><b>SEX</b> {SIM.sex}</span>
                      <span><b>HAIR</b> {SIM.hair}</span>
                      <span><b>EYES</b> {SIM.eyes}</span>
                    </div>
                    <div className="sim-frow">
                      <span><b>HT</b> {SIM.ht}</span>
                      <span><b>WT</b> {SIM.wt}</span>
                    </div>
                  </div>
                </div>

                <div className="sim-foot">
                  <span className="sim-code" aria-hidden="true">
                    <i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i />
                  </span>
                  <span className="sim-contacts">
                    {SIM.contacts.map((row, i) => (
                      <span className="sim-contact-row" key={i}>
                        <b>{row[0]}</b> {row[1]}
                        <span className="sim-cgap" />
                        <b>{row[2]}</b> {row[3]}
                      </span>
                    ))}
                  </span>
                </div>

                {/* watermark kerang samar */}
                <span className="sim-shell" aria-hidden="true">
                  <Doodle kind="shell" color="#1E45FC" size={130} strokeWidth={1.1} />
                </span>
              </div>

              <motion.p
                className="sim-note"
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.5, duration: 0.5 }}
              >
                *tidak berlaku untuk mengemudi di darat, laut, maupun api.
              </motion.p>
            </motion.div>
          </aside>
        </div>
      </div>
    </section>
  )
}

import React, { useEffect, useRef, useState } from 'react'
import { motion, useScroll, useSpring, useTransform, useReducedMotion } from 'framer-motion'
import { PERSON } from '../data/content.js'
import WaveDivider from './WaveDivider.jsx'

/* ==========================================================================
   LET'S MAKE SOMETHING (v45) — "THE BLUEPRINT" — kontak.
   Konsep v41–v44 dipertahankan (sketsa wireframe menggambar dirinya, kursor
   menekan "start a project", tombol terisi tinta + badge centang, finale
   kolaps + stempel + slot kontak). Revisi v45 (user):
   * TEKS "fig. 01 — your next website" & "gulir pelan" DIHAPUS — diganti
     pertanyaan pembuka "want to collaborate?" (hint bawah, memudar saat
     kursor datang); stempel finale kini hanya "shipped".
   * KOTAK LEBIH BESAR: cap lebar 108svh → 120svh (±75svh tinggi kotak).
   * ANIMASI SKETSA LEBIH SMOOTH & LAMA: landasan gulir 520svh → 660svh
     (+27% lebih panjang), pegas lebih lembut (mass 1.15 / stiffness 46 /
     damping 19 — tetap over-damped, nol goyang), dan TIAP goresan kini
     ber-ease-out kubik (mengalir, bukan konstan).
   * Latar PUTIH murni, tinta HITAM murni — nol gradasi, nol blur.
     Semua gerak = fungsi murni progres scroll (maju/mundur aman).
   ========================================================================== */

const LINE1 = "LET'S MAKE"
const LINE2 = 'SOMETHING'

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
/* ease-out kubik — dipakai di dalam pemetaan progres (scrub halus) */
const eo = (t) => 1 - Math.pow(1 - t, 3)
const segE = (v, a, b) => eo(clamp01((v - a) / (b - a)))

/* ---- path rounded-rect (SVG rect tidak punya getTotalLength — pathLength
   framer-motion butuh <path>) ---- */
const rrect = (x, y, w, h, r) =>
  `M${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h - r} ` +
  `A${r} ${r} 0 0 1 ${x + w - r} ${y + h} H${x + r} A${r} ${r} 0 0 1 ${x} ${y + h - r} ` +
  `V${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} Z`

/* ---- geometri sketsa (viewBox 640×400) ---- */
const G = {
  frame: rrect(18, 16, 604, 368, 16),          // bingkai browser
  divider: 'M18 64 H622',                        // garis bar atas
  addr: rrect(112, 28, 290, 24, 12),            // pill address bar
  nav: ['M44 96 H86', 'M108 96 H150', 'M172 96 H206'], // menu nav
  bar1: rrect(44, 124, 276, 20, 10),            // headline bar 1 (tebal)
  bar2: rrect(44, 152, 196, 20, 10),            // headline bar 2
  imgfr: rrect(376, 118, 200, 152, 12),         // bingkai gambar
  cross: ['M376 118 L576 270', 'M576 118 L376 270'], // placeholder silang
  para: ['M44 198 H318', 'M44 216 H286', 'M44 234 H252'], // baris paragraf
  btn: rrect(44, 262, 188, 46, 23),             // tombol "start a project"
  /* garis ukur kecil khas sketsa teknik (di luar bingkai) */
  tick: ['M6 118 H18', 'M622 118 H634', 'M6 262 H18', 'M622 262 H634']
}
const BTN = { cx: 138, cy: 285 }                 // pusat tombol
const CURSOR_D = 'M0 0 L0 22 L5.6 17.2 L9.2 24.6 L12.6 23 L9 15.8 L16.4 15.2 Z'

/* ==========================================================================
   DRAW — satu garis sketsa yang "digambar" (pathLength 0 → 1 oleh scroll)
   ========================================================================== */
function Draw({ p, a, b, d, w = 3 }) {
  /* v45 SMOOTH: tiap goresan ber-EASE-OUT KUBIK di jendelanya sendiri —
     pena berangkat lembut & mendarat lembut, bukan konstan linear */
  const pl = useTransform(p, (v) => eo(clamp01((v - a) / (b - a))))
  return <motion.path d={d} className="lmw-st" fill="none" strokeWidth={w} style={{ pathLength: pl }} />
}

/* POP — elemen terisi (bar headline, titik bar atas) yang "ditaruh tinta" */
function Pop({ p, a, b, children }) {
  const o = useTransform(p, [a, b], [0, 1])
  return <motion.g style={{ opacity: o }}>{children}</motion.g>
}

/* ==========================================================================
   CURSOR — panah kursor: masuk → mendarat di tombol → MENEKAN → pergi.
   Ujung panah tepat di (x, y) — semua interpolasi ber-ease di dalam
   pemetaan progres (scrub dua arah mulus).
   ========================================================================== */
function Cursor({ p }) {
  const x = useTransform(p, (v) => {
    const t1 = segE(v, 0.37, 0.445)   // masuk dari kanan-bawah
    const t2 = segE(v, 0.445, 0.475)  // mendarat tepat di tombol
    const t3 = segE(v, 0.475, 0.505)  // menekan (sedikit turun)
    const t5 = segE(v, 0.545, 0.615)  // pergi ke kanan-bawah
    let x = 596 + (172 - 596) * t1
    x += (BTN.cx - 172) * t2
    x += 2.5 * t3
    x += (300 - 140.5) * t5
    return x
  })
  const y = useTransform(p, (v) => {
    const t1 = segE(v, 0.37, 0.445)
    const t2 = segE(v, 0.445, 0.475)
    const t3 = segE(v, 0.475, 0.505)
    const t5 = segE(v, 0.545, 0.615)
    let y = 434 + (311 - 434) * t1
    y += (BTN.cy - 311) * t2
    y += 3.5 * t3
    y += (460 - 288.5) * t5
    return y
  })
  const o = useTransform(p, [0.37, 0.40, 0.585, 0.615], [0, 1, 1, 0])
  return (
    <motion.g className="lmw-cur" style={{ x, y, opacity: o }} aria-hidden="true">
      <path d={CURSOR_D} />
    </motion.g>
  )
}

/* ==========================================================================
   WIRE — sketsa wireframe lengkap (semua garis digerakkan scroll).
   Urutan: bingkai → bar browser → nav → headline → gambar → paragraf →
   TOMBOL → kursor klik → tombol TERISI tinta + badge centang.
   ========================================================================== */
function Wire({ p }) {
  /* isi tombol: tinta hitam merambat dari kiri (scaleX, transform-box)
     v45 SMOOTH: ber-ease-out — tinta mengalir masuk & mendarat lembut */
  const fillX = useTransform(p, (v) => eo(clamp01((v - 0.49) / 0.055)))
  /* label hitam: muncul SETELAH garis tombol selesai (0.305), memudar
     saat tombol TERISI — sebelumnya label terlihat sebelum garisnya
     (bug ketahuan verifikasi visual v41) */
  const lblB = useTransform(p, [0.305, 0.345, 0.50, 0.545], [0, 1, 1, 0])
  /* label putih — hanya saat tombol sudah TERISI tinta */
  const lblW = useTransform(p, [0.50, 0.545], [0, 1])
  /* badge centang — dicap dengan pop kecil */
  const bO = useTransform(p, [0.535, 0.585], [0, 1])
  const bS = useTransform(p, [0.535, 0.562, 0.60], [0.4, 1.18, 1])
  const chk = useTransform(p, [0.55, 0.60], [0, 1])

  return (
    <svg
      className="lm-win"
      viewBox="0 0 640 400"
      role="img"
      aria-label="Sketsa wireframe sebuah website yang menggambar dirinya sendiri, lalu kursor menekan tombol start a project"
    >
      {/* garis ukur teknik (di luar bingkai) — digambar serentak
          segera setelah bingkai (terbaca sebagai satu set, bukan
          "percikan" acak) */}
      {G.tick.map((d, i) => (
        <Draw key={'tk' + i} p={p} a={0.155 + i * 0.008} b={0.195 + i * 0.008} d={d} w={2.4} />
      ))}

      {/* bingkai browser + bar atas */}
      <Draw p={p} a={0.025} b={0.115} d={G.frame} w={3.2} />
      <Draw p={p} a={0.085} b={0.135} d={G.divider} />
      <Pop p={p} a={0.09} b={0.13}><circle cx="44" cy="40" r="5.5" className="lmw-fill" /></Pop>
      <Pop p={p} a={0.10} b={0.14}><circle cx="66" cy="40" r="5.5" className="lmw-fill" /></Pop>
      <Pop p={p} a={0.11} b={0.15}><circle cx="88" cy="40" r="5.5" className="lmw-fill" /></Pop>
      <Draw p={p} a={0.105} b={0.16} d={G.addr} w={2.6} />

      {/* menu nav */}
      {G.nav.map((d, i) => (
        <Draw key={'nv' + i} p={p} a={0.125 + i * 0.012} b={0.162 + i * 0.012} d={d} />
      ))}

      {/* headline sketsa (bar tinta tebal) */}
      <Pop p={p} a={0.155} b={0.20}><path d={G.bar1} className="lmw-fill" /></Pop>
      <Pop p={p} a={0.168} b={0.213}><path d={G.bar2} className="lmw-fill" /></Pop>

      {/* bingkai gambar + placeholder silang */}
      <Draw p={p} a={0.185} b={0.245} d={G.imgfr} />
      {G.cross.map((d, i) => (
        <Draw key={'cr' + i} p={p} a={0.235 + i * 0.01} b={0.275 + i * 0.01} d={d} w={2.4} />
      ))}

      {/* baris paragraf */}
      {G.para.map((d, i) => (
        <Draw key={'pr' + i} p={p} a={0.215 + i * 0.012} b={0.262 + i * 0.012} d={d} />
      ))}

      {/* tombol — garis → label → KLIK → terisi tinta + label putih */}
      <Draw p={p} a={0.27} b={0.33} d={G.btn} w={3} />
      <motion.text className="lmw-txt" x={BTN.cx} y={291} textAnchor="middle" style={{ opacity: lblB }}>
        start a project
      </motion.text>
      <motion.path d={G.btn} className="lmw-fill tb-l" style={{ scaleX: fillX }} />
      <motion.text className="lmw-txt lmw-txt--w" x={BTN.cx} y={291} textAnchor="middle" style={{ opacity: lblW }}>
        start a project
      </motion.text>

      {/* badge centang — "sudah diklik, proyek dimulai" */}
      <motion.g className="tb" style={{ opacity: bO, scale: bS }}>
        <circle cx="252" cy={BTN.cy} r="13.5" className="lmw-fill" />
        <motion.path d="M246 285.5 l4.2 4.4 l7.8 -9.8" className="lmw-chk" style={{ pathLength: chk }} />
      </motion.g>

      {/* si pem klik */}
      <Cursor p={p} />
    </svg>
  )
}

/* WIRE statis (mode reduced-motion): semua sudah tergambar */
function WireStatic() {
  return (
    <svg className="lm-win" viewBox="0 0 640 400" aria-hidden="true">
      {G.tick.map((d, i) => <path key={'tk' + i} d={d} className="lmw-st" fill="none" strokeWidth={2.4} />)}
      <path d={G.frame} className="lmw-st" fill="none" strokeWidth={3.2} />
      <path d={G.divider} className="lmw-st" fill="none" strokeWidth={3} />
      <circle cx="44" cy="40" r="5.5" className="lmw-fill" />
      <circle cx="66" cy="40" r="5.5" className="lmw-fill" />
      <circle cx="88" cy="40" r="5.5" className="lmw-fill" />
      <path d={G.addr} className="lmw-st" fill="none" strokeWidth={2.6} />
      {G.nav.map((d, i) => <path key={'nv' + i} d={d} className="lmw-st" fill="none" strokeWidth={3} />)}
      <path d={G.bar1} className="lmw-fill" />
      <path d={G.bar2} className="lmw-fill" />
      <path d={G.imgfr} className="lmw-st" fill="none" strokeWidth={3} />
      {G.cross.map((d, i) => <path key={'cr' + i} d={d} className="lmw-st" fill="none" strokeWidth={2.4} />)}
      {G.para.map((d, i) => <path key={'pr' + i} d={d} className="lmw-st" fill="none" strokeWidth={3} />)}
      <path d={G.btn} className="lmw-fill" />
      <text className="lmw-txt lmw-txt--w" x={BTN.cx} y={291} textAnchor="middle">start a project</text>
      <circle cx="252" cy={BTN.cy} r="13.5" className="lmw-fill" />
      <path d="M246 285.5 l4.2 4.4 l7.8 -9.8" className="lmw-chk" />
    </svg>
  )
}

/* ---- satu baris judul yang naik dari balik mask (ease-out kubik) ---- */
function Row({ p, a, b, text }) {
  const y = useTransform(p, (v) => (((1 - segE(v, a, b)) * 112).toFixed(2)) + '%')
  return (
    <span className="lm-mask">
      <motion.span className="lm-h" style={{ y }}>{text}</motion.span>
    </span>
  )
}

/* ==========================================================================
   LET'S MAKE — halaman kontak v41 "THE BLUEPRINT"
   ========================================================================== */
export default function LetsMake({ onToast }) {
  const reduced = useReducedMotion()
  const [copied, setCopied] = useState(false)
  const secRef = useRef(null)
  /* v43: pengukur ukuran ALAMI sketsa (lebar), judul & kontak — dipakai
     animasi dua-fase (lebar sketsa + tinggi slot judul/kontak) */
  const draftRef = useRef(null)
  const draftInRef = useRef(null)
  const headInRef = useRef(null)
  const contactInRef = useRef(null)
  const [W0, setW0] = useState(null)
  const [Hh, setHh] = useState(null)
  const [Hc, setHc] = useState(null)

  useEffect(() => {
    /* W0 (lebar kotak) hanya diukur SEKALI: setelah nilai masuk, style
       width inline aktif → pengukuran ulang akan membaca lebar animasi,
       bukan lebar alami. Hh & Hc aman diukur ulang kapan pun karena
       diambil dari elemen DALAM (tak terpengaruh animasi slot). */
    const measure = () => {
      if (draftInRef.current) setW0((prev) => prev ?? draftInRef.current.offsetWidth)
      if (headInRef.current) setHh(headInRef.current.offsetHeight)
      if (contactInRef.current) setHc(contactInRef.current.offsetHeight)
    }
    measure()
    const t = setTimeout(measure, 700)
    /* resize: buang dulu inline width sisa animasi (framer-motion TIDAK
       melepas inline style yang hilang dari prop style — tanpa dibuang
       manual, lebar terakhir animasi, mis. 0 saat finale, yang terukur
       jadi W0 → kotak mati selebar 0 selamanya), lalu ukur LANGSUNG —
       pembacaan offsetWidth memaksa reflow sinkron, tanpa perlu rAF. */
    const remeasure = () => {
      if (draftRef.current) draftRef.current.style.width = ''
      const w = draftInRef.current ? draftInRef.current.offsetWidth : 0
      if (w) setW0(w)
      if (headInRef.current) setHh(headInRef.current.offsetHeight)
      if (contactInRef.current) setHc(contactInRef.current.offsetHeight)
    }
    window.addEventListener('resize', remeasure)
    return () => {
      clearTimeout(t)
      window.removeEventListener('resize', remeasure)
    }
  }, [])

  const { scrollYProgress } = useScroll({
    target: secRef,
    offset: ['start 0.78', 'end end']
  })
  const p = useSpring(scrollYProgress, {
    /* v45 (revisi user: "sketsa animasi lebih smooth dan lama"): pegas
       LEBIH LEMBUT — massa naik, kekakuan turun; rasio redaman tetap
       > 1 (over-damped) sehingga nol goyangan, tapi scrub terasa
       lebih creamy. Landasan gulir juga dipanjangkan 520→660svh
       (lihat CSS) — seluruh koreografi ikut lebih panjang. */
    mass: 1.15,
    stiffness: 46,
    damping: 19
  })

  /* ---------- lapisan ---------- */
  /* v45: hint = pertanyaan pembuka "want to collaborate?" — muncul saat
     panggung masuk, memudar saat kursor datang menjawabnya (klik tombol) */
  const hintO = useTransform(p, [0.012, 0.05, 0.34, 0.40], [0, 1, 1, 0])       // hint

  /* ---------- v43 DUA FASE — kotak BESAR, jadwal finale UTUH ----------
     0–0.555    kotak sketsa BESAR memenuhi panggung (slot judul = 0)
     0.555–0.67 kotak MUNDUR selebar ruang judul (tinggi klaster konstan)
     0.575–0.73 baris judul naik dari balik mask — JADWAL SAMA (v42)
     0.70–0.78  sketsa memudar/terangkat/mengecil — SAMA (v42)
     0.72–0.80  slot sketsa menutup → judul re-terpusat — SAMA (v42)
     0.70–0.80  judul membesar 1→1.08 — SAMA (v42)
     0.74–0.82  stempel "shipped" — SAMA (v42)
     0.735–0.85 slot kontak membuka — SAMA (v42)
     0.955–1.0  malam turun — SAMA (v42)                                    */
  const draftO = useTransform(p, [0.70, 0.755], [1, 0])
  const draftY = useTransform(p, [0.70, 0.78], [0, -34])
  const draftS = useTransform(p, [0.70, 0.78], [1, 0.94])
  /* kotak: lebar dianimasi — tinggi SVG ikut aspek 640×400 (1.6), jadi
     memundurkan lebar 1.6×Hh tepat membebaskan ruang setinggi judulnya;
     lalu faktor penutup (1→0 di 0.72–0.80) menutup slot persis seperti
     animasi height v42 — hanya pindah ke sumbu lebar */
  /* v44 SMOOTH: segmen dua-fase kini ber-EASE-OUT KUBIK (eo) — kotak
     mundur & slot judul membuka mengalir (bukan linear berpatah).
     Kedua sisi memakai easing yang SAMA persis → total tinggi klaster
     TETAP konstan (tak pernah lompat/luapan). Faktor penutup slot
     (1→0 di 0.72–0.80) ikut di-ease — kolaps berakhir lembut. */
  const draftW = useTransform(p, (v) => {
    if (W0 == null) return undefined
    const back = (Hh || 0) * 1.6 * eo(clamp01((v - 0.555) / 0.115))
    const close = 1 - eo(clamp01((v - 0.72) / 0.08))
    return Math.max(0, (W0 - back) * close)
  })
  /* slot judul membuka 0 → Hh berlawanan arah dengan kotak (total konstan) */
  const hH = useTransform(p, (v) => (Hh == null ? undefined : Hh * eo(clamp01((v - 0.555) / 0.115))))
  const hS = useTransform(p, [0.70, 0.80], [1, 1.08])
  const recO = useTransform(p, [0.74, 0.82], [0, 1])
  const recY = useTransform(p, [0.74, 0.82], [-10, 0])
  const cH = useTransform(p, (v) =>
    Hc ? Hc * clamp01((v - 0.735) / 0.095) : 0)
  const cO = useTransform(p, [0.755, 0.845], [0, 1])
  const cY = useTransform(p, [0.755, 0.845], [26, 0])
  const cPe = useTransform(p, [0.84, 0.85], ['none', 'auto'])
  /* malam turun — memudar ke hitam → sambung peta akhir */
  const nightO = useTransform(p, [0.955, 1.0], [0, 1])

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

  /* ---------- mode reduced-motion: semua statis & terbaca ---------- */
  if (reduced) {
    return (
      <section className="lets-make sec--light is-reduced" id="make" ref={secRef} aria-label="Kontak — let's make something">
        <WaveDivider theme="light" accent="#121212" />
        <div className="lm-sticky">
          <div className="lm-stage">
            {/* v44: spacer — membagi ruang lega 23% : 77% (atas : bawah);
                judul finale naik ke atas, jarak judul↔email jadi lega */}
            <div className="lm-flex lm-flexA" aria-hidden="true" />
            <span className="lm-receipt" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9.5" />
                <path d="M7.8 12.4l3 3 5.4-6.2" />
              </svg>
              shipped
            </span>
            {/* v45: "fig. 01 — your next website" DIHAPUS (revisi user) —
                diganti pertanyaan pembuka statis untuk mode reduced */}
            <p className="lm-want">want to collaborate?</p>
            <div className="lm-draft">
              <WireStatic />
            </div>
            <div className="lm-headline">
              <span className="lm-mask"><span className="lm-h">{LINE1}</span></span>
              <span className="lm-mask"><span className="lm-h">{LINE2}</span></span>
            </div>
            <div className="lm-flex lm-flexB" aria-hidden="true" />
            <div className="lm-contact">
              <ContactBody copied={copied} onCopy={copyEmail} />
            </div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="lets-make sec--light" id="make" ref={secRef} aria-label="Kontak — let's make something">
      <WaveDivider theme="light" accent="#121212" />

      <div className="lm-sticky">
        <div className="lm-stage">
          {/* v44: spacer ATAS — membagi ruang lega 23% : 77% (atas : bawah):
              judul finale naik mendekati stempel (tak ada ruang kosong
              menggantung), jarak judul↔email jadi lega */}
          <div className="lm-flex lm-flexA" aria-hidden="true" />

          {/* stempel "shipped" (v42) — mengisi ruang atas saat sketsa
              kolaps; bukti pekerjaan selesai. v45: teks "fig. 01 — your
              next website" DIHAPUS (revisi user) — tinggal "shipped" */}
          <motion.span className="lm-receipt" style={{ opacity: recO, y: recY }} aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9.5" />
              <path d="M7.8 12.4l3 3 5.4-6.2" />
            </svg>
            shipped
          </motion.span>

          {/* ---------- sketsa wireframe + kursor ----------
              v43: kotak BESAR memenuhi layar; saat judul naik, kotak
              mundur selebar judul (total konstan — tak pernah tabrakan);
              slotnya lalu menutup lewat animasi LEBAR (aspek tetap) */}
          <motion.div
            className="lm-draft"
            ref={draftRef}
            style={W0 == null
              ? { opacity: draftO }
              : { width: draftW, opacity: draftO, y: draftY, scale: draftS }}
          >
            <div className="lm-draft-in" ref={draftInRef}>
              <Wire p={p} />
            </div>
          </motion.div>

          {/* ---------- judul — naik dari balik mask setelah tombol diklik;
              v43: slot tinggi membuka 0 → Hh berlawanan arah dengan kotak
              sketsa (total klaster konstan); v42: membesar saat finale ---------- */}
          <motion.div
            className="lm-headline"
            style={Hh == null ? { scale: hS } : { scale: hS, height: hH }}
          >
            {/* v43: pengukuran tinggi judul dari elemen DALAM (kebal animasi
                tinggi slot di pembungkusnya) */}
            <div className="lm-head-in" ref={headInRef}>
              <Row p={p} a={0.575} b={0.675} text={LINE1} />
              <Row p={p} a={0.63} b={0.73} text={LINE2} />
            </div>
          </motion.div>

          {/* hint pembuka — v45: "gulir pelan" DIHAPUS, diganti pertanyaan
              pembuka (revisi user); memudar ketika kursor datang menjawab */}
          <motion.p className="lm-hint" style={{ opacity: hintO }}>
            want to collaborate?
          </motion.p>

          {/* v44: spacer BAWAH — menyerap sisa ruang lega (77%) — inilah
              jarak antara judul dan baris email di finale */}
          <div className="lm-flex lm-flexB" aria-hidden="true" />

          {/* kontak + footer — v42: SLOT IN-FLOW, tinggi membuka 0 → Hc */}
          <motion.div
            className="lm-contact"
            style={Hc ? { height: cH, opacity: cO, y: cY, pointerEvents: cPe } : { opacity: cO, y: cY, pointerEvents: cPe }}
          >
            <div className="lm-contact-in" ref={contactInRef}>
              <ContactBody copied={copied} onCopy={copyEmail} />
            </div>
          </motion.div>
        </div>

        {/* malam turun — sambung peta akhir (gelap) */}
        <motion.div className="lm-nightfade" style={{ opacity: nightO }} aria-hidden="true" />
      </div>
    </section>
  )
}

/* isi blok kontak (dipakai mode normal & reduced) */
function ContactBody({ copied, onCopy }) {
  return (
    <>
      <div className="lm-mailrow">
        <a className="lm-mail" href={'mailto:' + PERSON.email}>{PERSON.email}</a>
        <button type="button" className="lm-copy" onClick={onCopy}>
          {copied ? 'tersalin ✓' : 'copy email'}
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="9" y="9" width="12" height="12" rx="2.5" />
            <path d="M5 15V6a2 2 0 0 1 2-2h9" />
          </svg>
        </button>
      </div>
      <div className="lm-links">
        <a href={PERSON.instagram} target="_blank" rel="noopener">instagram</a>
        <span aria-hidden="true">·</span>
        <a href={PERSON.github} target="_blank" rel="noopener">github</a>
        <span aria-hidden="true">·</span>
        <a href={PERSON.cv} target="_blank" rel="noopener">cv</a>
      </div>
      <footer className="lm-foot">
        <p>© 2026 dhama shidqi putra — yogyakarta</p>
        <p>react · framer motion · lenis — deployed on vercel</p>
      </footer>
    </>
  )
}

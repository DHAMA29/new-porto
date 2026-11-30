import React, { useEffect, useRef, useState } from 'react'
import { motion, useScroll, useInView, AnimatePresence } from 'framer-motion'
import { BOOK_PAGES } from '../data/content.js'
import MascotFace from './MascotFace.jsx'
import WaveDivider from './WaveDivider.jsx'

import k1 from '../assets/kenangan-1.jpg'
import k2 from '../assets/kenangan-2.jpg'
import k3 from '../assets/kenangan-3.jpg'
import sim from '../assets/sim-photo.jpg'

/* ==========================================================================
   MY LITTLE BOOK (v39) — HALAMAN HIGHLIGHT (buku foto hidup).
   Revisi user v39: "halaman BOOK redesain karena foto tidak sesuai —
   sesuaikan foto agar PAS serta bisa di CLICK untuk MEMPERBESAR":
   - Foto kini PAS di halamannya: rasio tetap (≈1.16:1) + object-fit
     cover + object-position mengarah ke wajah — tidak ada lagi potongan
     aneh; halaman ditata ulang (nomor → judul → FOTO besar → desk).
   - Tiap foto bisa DIKLIK untuk DIPERBESAR (lightbox): foto tampil besar
     penuh warna + keterangan; tombol ←/→ berpindah halaman, Esc/klik
     latar menutup; scroll lenis dikunci selama terbuka.
   - Zoom ken-burns murni scroll tetap (foto yang sedang dibaca perlahan
     membesar 1 → 1.06); buku membesar 0.94 → 1.00 saat sampul membuka;
     foto H-P → berwarna saat disorot (foto "hidup").
   - v39 perf: elemen zoom/dots DI-CACHE (tidak ada querySelectorAll di
     tiap frame); style hanya ditulis saat progres berubah.
   ========================================================================== */

const PHOTO = { k1, k2, k3, sim }

const EASE = (t) => t * t * (3 - 2 * t)
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)

/* jendela zoom tiap foto (nilai leafFloat): [mulai, durasi] —
   foto ke-i membesar selama halamannya sedang tampil */
const ZWIN = [
  [0.5, 1.0],  // 01 k1  — halaman kanan spread pertama
  [1.5, 1.5],  // 02 k2  — halaman kiri, membesar sampai akhir
  [1.5, 1.0],  // 03 k3  — halaman kanan spread kedua
  [2.5, 0.5]   // 04 sim — spread terakhir
]

function Page({ className, children }) {
  return (
    <div className={'bp ' + className}>
      <div className="bp-inner">{children}</div>
    </div>
  )
}

/* satu halaman foto: nomor + judul + foto (PAS + zoom + klik perbesar)
   + desk. side="front" = sisi depan lembar, side="back" = belakang. */
function PhotoPage({ pg, zi, side, onZoom }) {
  return (
    <Page className={'bp-' + side}>
      <span className="bp-num">{pg.num}</span>
      <h4>{pg.title}</h4>
      <button
        type="button"
        className="bp-photobtn"
        onClick={() => onZoom(zi)}
        aria-label={'Perbesar foto: ' + pg.title}
      >
        <span className="bp-photo" data-zoom={ZWIN[zi].join(',')}>
          <img src={PHOTO[pg.photo]} alt={pg.title} loading="lazy" decoding="async" />
        </span>
        <span className="bp-zoomtag" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.2-4.2M11 8v6M8 11h6" />
          </svg>
          perbesar
        </span>
      </button>
      <p>{pg.text}</p>
    </Page>
  )
}

/* ==========================================================================
   LIGHTBOX — foto diperbesar. Klik latar / Esc menutup; ←/→ berpindah.
   ========================================================================== */
function Lightbox({ idx, onZoom, onClose }) {
  useEffect(() => {
    const lenis = window.__lenis
    if (lenis) lenis.stop()
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight') onZoom((idx + 1) % 4)
      else if (e.key === 'ArrowLeft') onZoom((idx + 3) % 4)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (lenis) lenis.start()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx])

  const pg = BOOK_PAGES.pages[idx]
  return (
    <motion.div
      className="bp-lightbox"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.26 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Foto diperbesar"
    >
      <button type="button" className="bp-lb-close" onClick={onClose} aria-label="Tutup foto">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      <motion.figure
        className="bp-lb-card"
        initial={{ scale: 0.9, y: 22 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.93, y: 14 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bp-lb-imgwrap">
          <img src={PHOTO[pg.photo]} alt={pg.title} />
        </div>
        <figcaption className="bp-lb-cap">
          <span className="bp-lb-num">{pg.num} / 04</span>
          <strong>{pg.title}</strong>
          <p>{pg.text}</p>
        </figcaption>
      </motion.figure>

      <div className="bp-lb-nav" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={() => onZoom((idx + 3) % 4)} aria-label="Foto sebelumnya">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg>
        </button>
        <span className="bp-lb-count">{idx + 1} — 4</span>
        <button type="button" onClick={() => onZoom((idx + 1) % 4)} aria-label="Foto berikutnya">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
        </button>
      </div>
    </motion.div>
  )
}

export default function BookSection() {
  const secRef = useRef(null)
  const bookRef = useRef(null)
  const leafRefs = useRef([])
  const dotsRef = useRef(null)
  const progRef = useRef(0)
  const [zoomIdx, setZoomIdx] = useState(null)
  const zoomOpen = zoomIdx !== null

  const { scrollYProgress } = useScroll({ target: secRef, offset: ['start start', 'end end'] })
  useEffect(() => scrollYProgress.on('change', (v) => { progRef.current = v }), [scrollYProgress])

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf
    let visible = true
    const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting }, { threshold: 0.02 })
    if (bookRef.current) io.observe(bookRef.current)

    /* v39 perf: cache elemen sekali — tidak ada querySelectorAll per frame */
    let zoomEls = null
    let dotEls = null
    let lastLf = -1
    let lastObjXf = ''

    const collect = () => {
      zoomEls = bookRef.current
        ? Array.from(bookRef.current.querySelectorAll('[data-zoom]')).map((el) => ({
          el,
          ws: Number(el.dataset.zoom.split(',')[0]),
          wd: Number(el.dataset.zoom.split(',')[1]) || 1
        }))
        : []
      dotEls = dotsRef.current ? Array.from(dotsRef.current.children) : []
      lastLf = -1 /* paksa tulis ulang setelah re-koleksi (resize/font) */
    }

    const apply = () => {
      const p = reduced ? 1 : progRef.current
      /* sampul tertahan di 10% pertama — judul sempat terbaca; buku
         selesai membuka di ±82% (v44: dulu 92%) — sisa ±18% scroll
         (≈47vh) = menikmati spread akhir SEBELUM halaman berikutnya
         masuk (revisi user: "buku terlalu dekat dengan next slide") */
      const lf = Math.min(3, Math.max(0, (p - 0.1) / 0.72) * 3) // 0=tertutup … 3=spread akhir

      /* v39 perf: hanya bekerja saat progres BERUBAH (plus frame hidup
         pertama) — frame idle kini gratis */
      if (Math.abs(lf - lastLf) < 0.0004) return
      lastLf = lf

      /* buku: geser kiri saat tertutup + ZOOM membesar saat membuka */
      const obj = bookRef.current ? bookRef.current.querySelector('.book-obj') : null
      if (obj) {
        const cx = -25 * (1 - Math.min(1, lf))
        const sc = 0.94 + 0.06 * clamp01(lf / 1.2)
        const xf = `translateX(${cx.toFixed(2)}%) scale(${sc.toFixed(4)})`
        if (xf !== lastObjXf) {
          lastObjXf = xf
          obj.style.transform = xf
        }
      }

      /* balik halaman */
      leafRefs.current.forEach((leaf, i) => {
        if (!leaf) return
        const t = EASE(clamp01(lf - i))
        const deg = -180 * t
        const flipped = t > 0.5
        leaf.style.transform = `rotateY(${deg.toFixed(2)}deg)`
        leaf.style.zIndex = flipped ? String(i + 1) : String(50 - i)
        const shadow = t > 0 && t < 1
          ? '14px 12px 38px rgba(0,0,0,0.42)'
          : '8px 10px 30px rgba(0,0,0,0.34)'
        if (leaf.dataset.bs !== shadow) {
          leaf.dataset.bs = shadow
          leaf.style.boxShadow = shadow
        }
      })

      /* ZOOM ken-burns tiap foto — murni fungsi leafFloat (scroll) */
      zoomEls.forEach(({ el, ws, wd }) => {
        const z = 1 + 0.06 * clamp01((lf - ws) / (wd || 1))
        el.style.transform = `scale(${z.toFixed(4)})`
      })

      /* titik indikator */
      const on = Math.round(lf)
      dotEls.forEach((d, i) => {
        d.classList.toggle('is-on', i <= Math.min(on, 3))
      })
    }

    const loop = () => {
      raf = requestAnimationFrame(loop)
      if (!visible) return
      if (!zoomEls) collect()
      apply()
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
    }
  }, [])

  const inView = useInView(secRef, { once: true, margin: '-20%' })
  const P = BOOK_PAGES

  return (
    <section className="booksec sec--dark" id="book" ref={secRef}>
      {/* garis ular pembatas — di dalam section, tertutup tirai iris */}
      <WaveDivider theme="dark" accent="#DB2777" />

      <div className="book-sticky" ref={bookRef}>
        <header className="book-head">
          {/* v44: sec-tag "sisipan — highlight: foto hidup saya" DIHAPUS
              (revisi user: hilangkan teks bab/label di setiap halaman) */}
          <motion.p
            className="book-hint"
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 1 } : {}}
            transition={{ delay: 0.4 }}
          >
            buku fotoku — satu halaman, satu cerita. klik fotonya untuk memperbesar.
          </motion.p>
        </header>

        <div className="book-stage">
          <div className="book-shadow" aria-hidden="true" />
          <div className="book-obj" role="img" aria-label="Buku foto Dhama: juara CBKI 2025 sampai sekarang">
            {/* spread terakhir (statis, sisi kanan) — halaman penutup */}
            <div className="book-half book-half-r">
              <Page className="bp-base">
                <span className="bp-num">{P.last.num}</span>
                <h4>{P.last.title}</h4>
                <p>{P.last.text}</p>
                <svg className="bp-doodle" width="74" height="26" viewBox="0 0 74 26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <path d="M2 13c5-9 10-9 15 0s10 9 15 0 10-9 15 0" />
                  <circle cx="65" cy="9" r="1.6" fill="currentColor" stroke="none" />
                </svg>
                <span className="bp-hint">{P.last.hint}</span>
              </Page>
            </div>

            {/* leaf 2 — halaman 03 (depan) & 04 (belakang) */}
            <div className="book-leaf" ref={(el) => (leafRefs.current[2] = el)}>
              <PhotoPage pg={P.pages[2]} zi={2} side="front" onZoom={setZoomIdx} />
              <PhotoPage pg={P.pages[3]} zi={3} side="back" onZoom={setZoomIdx} />
            </div>
            {/* leaf 1 — halaman 01 (depan) & 02 (belakang) */}
            <div className="book-leaf" ref={(el) => (leafRefs.current[1] = el)}>
              <PhotoPage pg={P.pages[0]} zi={0} side="front" onZoom={setZoomIdx} />
              <PhotoPage pg={P.pages[1]} zi={1} side="back" onZoom={setZoomIdx} />
            </div>
            {/* sampul — paling atas */}
            <div className="book-leaf book-cover" ref={(el) => (leafRefs.current[0] = el)}>
              <Page className="bp-front bp-cover">
                <MascotFace className="bp-face" follow={false} />
                <h4 className="bp-cover-title">MY<br />LITTLE<br />BOOK</h4>
                <span className="bp-vol">{P.cover.vol}</span>
              </Page>
              <Page className="bp-back bp-inside">
                <span className="bp-quote">&ldquo;setiap halaman<br />adalah satu langkah.&rdquo;</span>
                <svg width="60" height="24" viewBox="0 0 60 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M2 12c4.6-8 9.2-8 13.8 0s9.2 8 13.8 0 9.2-8 13.8 0" />
                  <circle cx="53" cy="8.5" r="1.4" fill="currentColor" stroke="none" />
                </svg>
              </Page>
            </div>
          </div>

          <div className="book-dots" ref={dotsRef} aria-hidden="true">
            <i className="is-on" /><i /><i /><i />
          </div>
        </div>
      </div>

      {/* v39: LIGHTBOX — klik foto buku untuk memperbesar */}
      <AnimatePresence>
        {zoomOpen && (
          <Lightbox idx={zoomIdx} onZoom={setZoomIdx} onClose={() => setZoomIdx(null)} />
        )}
      </AnimatePresence>
    </section>
  )
}

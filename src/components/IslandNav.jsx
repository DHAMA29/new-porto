import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence, useScroll, useVelocity, useSpring, useTransform } from 'framer-motion'
import { useSmooth } from '../hooks/SmoothScroll.jsx'

/* ==========================================================================
   ISLAND NAV — dynamic island putih transparan, TANPA judul.
   - pill mungil: dot logo + 4 menu (works · journey · head · about) + github
   - menu aktif ditandai pil yang meluncur (layoutId)
   - scroll cepat → pill menyusut; diam → kembali (velocity spring)
   - mobile: burger → dropdown
   - klik = smooth scroll (tanpa transisi halaman = tanpa bug)
   ========================================================================== */

/* v43 (revisi user): menu "head" diganti "SKILLS" — label saja, id section
   (mind) tetap. Tirai PageFX ikut: "05 / skills". */
const LINKS = [
  { id: 'about', label: 'about' },
  { id: 'works', label: 'works' },
  { id: 'journey', label: 'journey' },
  { id: 'mind', label: 'skills' },
  { id: 'make', label: 'kontak' }
]

const SECTIONS = ['home', 'about', 'works', 'journey', 'mind', 'terminal', 'book', 'highlight', 'make', 'end']

export default function IslandNav({ visible }) {
  const { scrollToId } = useSmooth()
  const [active, setActive] = useState('home')
  const [open, setOpen] = useState(false)

  /* deteksi section aktif */
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) setActive(en.target.id)
        })
      },
      { rootMargin: '-42% 0px -42% 0px', threshold: 0 }
    )
    SECTIONS.forEach((id) => {
      const el = document.getElementById(id)
      if (el) obs.observe(el)
    })
    return () => obs.disconnect()
  }, [visible])

  /* velocity: scroll cepat → pill mengecil */
  const { scrollY } = useScroll()
  const vel = useVelocity(scrollY)
  const velSmooth = useSpring(vel, { mass: 0.6, stiffness: 120, damping: 26 })
  const scale = useTransform(velSmooth, [-1600, 0, 1600], [0.88, 1, 0.88], { clamp: true })
  const opacity = useTransform(velSmooth, [-2200, -300, 0, 300, 2200], [0.55, 1, 1, 1, 0.55], { clamp: true })

  const go = (id) => {
    setOpen(false)
    /* v29: "kontak" menuju AKHIR halaman penerjun (huruf sudah mendarat,
       kontak terlihat) — bukan awal reveal blur */
    if (id === 'make') {
      const el = document.getElementById('make')
      if (el) {
        const off = Math.max(0, el.offsetHeight - window.innerHeight * 1.02)
        scrollToId('make', { offset: off })
        return
      }
    }
    scrollToId(id)
  }

  return (
    <motion.header
      className="island"
      initial={false}
      animate={visible ? { y: 0, opacity: 1 } : { y: -70, opacity: 0 }}
      transition={{ type: 'spring', mass: 0.8, stiffness: 90, damping: 18, delay: visible ? 0.22 : 0 }}
    >
      <motion.nav className="island-pill" style={{ scale, opacity }} aria-label="Navigasi utama">
        <button
          type="button"
          className="island-logo"
          aria-label="Kembali ke atas"
          onClick={() => go('home')}
        >
          <span className="island-logo-dot" />
        </button>

        <span className="island-sep" aria-hidden="true" />

        {/* desktop links */}
        <div className="island-links">
          {LINKS.map((l) => (
            <button
              key={l.id}
              type="button"
              className={'island-link' + (active === l.id ? ' is-active' : '')}
              onClick={() => go(l.id)}
            >
              {active === l.id && (
                <motion.span layoutId="island-active" className="island-link-pill" transition={{ type: 'spring', mass: 0.7, stiffness: 220, damping: 24 }} />
              )}
              <span className="island-link-txt">{l.label}</span>
            </button>
          ))}
        </div>

        <a
          className="island-gh"
          href="https://github.com/DHAMA29"
          target="_blank"
          rel="noopener"
          aria-label="GitHub DHAMA29"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.12-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.72-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.35.77 1.05.77 2.12 0 1.53-.01 2.76-.01 3.14 0 .3.2.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
          </svg>
        </a>

        {/* mobile burger */}
        <button
          type="button"
          className={'island-burger' + (open ? ' is-open' : '')}
          aria-label={open ? 'Tutup menu' : 'Buka menu'}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <span />
          <span />
        </button>
      </motion.nav>

      {/* dropdown mobile */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="island-drop"
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ type: 'spring', mass: 0.7, stiffness: 240, damping: 24 }}
          >
            {LINKS.map((l, i) => (
              <button
                key={l.id}
                type="button"
                className={'island-drop-link' + (active === l.id ? ' is-active' : '')}
                style={{ '--i': i }}
                onClick={() => go(l.id)}
              >
                <i className="island-drop-dot" />
                {l.label}
              </button>
            ))}
            <a className="island-drop-link island-drop-gh" href="https://github.com/DHAMA29" target="_blank" rel="noopener">
              <i className="island-drop-dot island-drop-dot--gh" />
              github
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  )
}

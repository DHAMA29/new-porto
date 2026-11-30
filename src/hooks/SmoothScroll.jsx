import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react'
import Lenis from 'lenis'

/* ==========================================================================
   SmoothScroll — provider Lenis untuk seluruh app. (v23)
   - v23: gulir LEBIH BERAT lagi — durasi 1.32s → 1.52s dan wheel multiplier
     1 → 0.88 (roda terasa "ada isinya", halaman tidak melesat).
   - ANTI-LOMPAT: saat splash selesai, posisi di-reset ke 0 (lenis + window)
     dan input scroll di-RAMP (multiplier kecil → penuh selama ~1.2s).
     Scroll yang dilakukan user selama splash tidak "terbawa" melesat ke
     halaman 2 — halaman 1 dipastikan muncul dulu.
   - expose: lenisRef (instance), scrollToId(target), stop()/start()
   ========================================================================== */

const Ctx = createContext(null)
export const useSmooth = () => useContext(Ctx)

/* konfigurasi dasar — v23: sedikit lebih berat */
const BASE_WHEEL = 0.88   // multiplier roda (lebih kecil = lebih berat)
const BASE_TOUCH = 1.15   // multiplier sentuh
const RAMP_MS = 1200      // durasi ramp input setelah splash terbuka

export function SmoothProvider({ children, ready }) {
  const lenisRef = useRef(null)
  const jumpTimer = useRef(null)
  const [, force] = useState(0)
  const rampRef = useRef(null)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      // fallback: native scrolling
      lenisRef.current = null
      force((n) => n + 1)
      return
    }
    const lenis = new Lenis({
      /* v23: durasi lebih panjang + multiplier lebih kecil = gulir berat */
      duration: 1.52,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: BASE_WHEEL,
      touchMultiplier: BASE_TOUCH
    })
    lenisRef.current = lenis
    window.__lenis = lenis
    force((n) => n + 1)

    let raf
    const loop = (time) => {
      lenis.raf(time)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      if (rampRef.current) cancelAnimationFrame(rampRef.current)
      lenis.destroy()
      lenisRef.current = null
      window.__lenis = null
    }
  }, [])

  /* sampai splash terbuka, scroll dikunci */
  useEffect(() => {
    const lenis = lenisRef.current
    if (!lenis) return
    if (ready) {
      /* --- ANTI-LOMPAT (bug: "scroll terus → lompat ke halaman 2") ---
         1. reset posisi ke 0 (lenis + window — buang sisa target apapun)
         2. mulai lenis pada frame berikutnya (reset sempat diterapkan)
         3. RAMP input: multiplier 0.12 → 1 selama RAMP_MS.
            Scroll yang user lakukan di awal hanya menggeser sedikit,
            lalu perlahan kembali normal — Hero tetap terlihat dulu. */
      lenis.scrollTo(0, { immediate: true, force: true })
      window.scrollTo(0, 0)
      requestAnimationFrame(() => lenis.start())

      const t0 = performance.now()
      lenis.options.wheelMultiplier = 0.12
      lenis.options.touchMultiplier = BASE_TOUCH * 0.4
      if (rampRef.current) cancelAnimationFrame(rampRef.current)
      const ramp = (now) => {
        const k = Math.min(1, (now - t0) / RAMP_MS)
        const e = 1 - Math.pow(1 - k, 2.2) // easeOut: cepat naik, halus di ujung
        lenis.options.wheelMultiplier = BASE_WHEEL * (0.12 + 0.88 * e)
        lenis.options.touchMultiplier = BASE_TOUCH * (0.4 + 0.6 * e)
        if (k < 1) rampRef.current = requestAnimationFrame(ramp)
        else {
          lenis.options.wheelMultiplier = BASE_WHEEL
          lenis.options.touchMultiplier = BASE_TOUCH
        }
      }
      rampRef.current = requestAnimationFrame(ramp)
    } else {
      lenis.stop()
    }
  }, [ready])

  const scrollToId = useCallback((id, opts = {}) => {
    const el = document.getElementById(id)
    if (!el) return
    const lenis = lenisRef.current
    if (lenis) {
      /* v43 FIX NAV/RAIL: lompatan programatik (menu nav & rail scroll)
        yang MELINTASI zona gerbang tahan 1.25s di halaman kepala (Mind)
        selama ini DITAHAN gerbang itu (lenis.stop membatalkan animasi
        di tengah jalan — klik "kontak" dari atas terdampar di kepala).
        Kini lompatan menandai diri (window.__lenisJump) — Mind melihat
        tanda itu, menandai gerbang SELESAI TANPA menahan. Gulir USER
        tetap ditahan 1.25s seperti biasa (perilaku v42 utuh). */
      window.__lenisJump = true
      clearTimeout(jumpTimer.current)
      jumpTimer.current = setTimeout(() => { window.__lenisJump = false }, 2800)
      lenis.scrollTo(el, { offset: 0, duration: 1.5, ...opts })
    } else {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }, [])

  return (
    <Ctx.Provider value={{ lenisRef, scrollToId, ready }}>{children}</Ctx.Provider>
  )
}

import React, { useEffect, useState, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

/* ==========================================================================
   SPLASH — tanpa timer. Menunggu scroll pertama, retak sebentar, lalu
   TERBELAH: dua panel hitam membuka ke kiri & kanan (kata "DHAMA." ikut
   tersobek dua bagian). Setelah terbuka → splash hilang dari DOM.

   v23 — VALIDASI HALAMAN 1 (bug: "scroll saat splash → terbuka halaman 2"):
   - scrollRestoration dimatikan + posisi dipaksa 0 saat mount & pageshow
     (browser kadang mengembalikan posisi scroll lama sebelum React hidup).
   - SELAMA splash hidup, setiap event scroll dipaksa kembali ke 0.
   - Saat panel selesai membuka, dipastikan HERO benar-benar di atas
     viewport — jika tidak, posisi di-reset sebelum scroll diaktifkan.
   ========================================================================== */

const CRACK = 'M30 -10 L24 52 L38 118 L20 192 L40 268 L24 344 L41 420 L23 496 L37 560 L30 650'

export default function Splash({ onOpened }) {
  const [stage, setStage] = useState('idle') // idle → cracking → opening → gone
  const gone = stage === 'gone'
  const openedRef = useRef(false)

  const open = useCallback(() => {
    if (openedRef.current) return
    openedRef.current = true
    /* buang posisi scroll apapun sebelum retak — mulai dari halaman 1 */
    window.scrollTo(0, 0)
    setStage('cracking')
    setTimeout(() => setStage('opening'), 260)
  }, [])

  /* v23: matikan scroll-restoration browser + paksa posisi 0 sejak awal.
     Tanpa ini, refresh di halaman 2 → browser mengembalikan posisi lama
     → splash terbuka di halaman 2. */
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
    const onShow = () => window.scrollTo(0, 0)
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [])

  /* gerakan pertama (scroll / sentuh / klik / tombol) = membelah.
     v21: tombol scroll (space/arrow/page) di-preventDefault selama splash
     hidup — jika tidak, satu tekanan bisa melompat native ~1 layar penuh
     begitu body terbuka ("lompat ke halaman 2"). */
  useEffect(() => {
    if (gone) return
    const SCROLL_KEYS = ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ']
    const onWheel = (e) => {
      if (Math.abs(e.deltaY) > 2) open()
    }
    const onTouch = () => open()
    const onKey = (e) => {
      if (SCROLL_KEYS.includes(e.key)) {
        e.preventDefault() // cegah lompatan native
        if (e.key !== 'ArrowUp' && e.key !== 'PageUp' && e.key !== 'Home') open()
      } else if (e.key === 'Enter') {
        open()
      }
    }
    const onPointer = () => open()
    /* v23: scroll yang terjadi saat splash hidup (restorasi browser, lompatan
       native, anchor) dipaksa kembali ke 0 — halaman 1 selalu yang muncul */
    const onScroll = () => {
      open()
      if (window.scrollY !== 0) window.scrollTo(0, 0)
    }
    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('touchmove', onTouch, { passive: true })
    window.addEventListener('keydown', onKey, { passive: false })
    window.addEventListener('pointerdown', onPointer)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchmove', onTouch)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [gone, open])

  /* reduced-motion / JS-safe: langsung buka */
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      openedRef.current = true
      setStage('gone')
      onOpened && onOpened()
    }
  }, [onOpened])

  /* kunci scroll body selama splash hidup */
  useEffect(() => {
    document.body.style.overflow = gone ? '' : 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [gone])

  const handleComplete = () => {
    /* VALIDASI: pastikan halaman 1 (hero) benar-benar muncul di atas sebelum
       scroll diaktifkan. Jika hero tergelincir, paksa kembali ke atas. */
    window.scrollTo(0, 0)
    onOpened && onOpened()
    requestAnimationFrame(() => {
      const hero = document.getElementById('home')
      if (hero && Math.abs(hero.getBoundingClientRect().top) > 48) {
        window.scrollTo(0, 0)
      }
    })
    setTimeout(() => setStage('gone'), 80)
  }

  if (gone) return null

  const panelAnim = (dir) => ({
    initial: { x: 0 },
    animate:
      stage === 'opening'
        ? { x: dir * 104 + 'vw' }
        : { x: 0 },
    /* tween expo halus — tanpa getaran spring, pembukaan terasa mantap */
    transition:
      stage === 'opening'
        ? { duration: 0.9, ease: [0.83, 0, 0.17, 1], delay: 0.04 }
        : { duration: 0 }
  })

  return (
    <div className="splash" aria-hidden="true">
      {/* ---- retakan di jahitan (di atas panel, memudar saat membuka) ---- */}
      <svg className="splash-crackline" viewBox="0 0 60 640" preserveAspectRatio="none">
        <motion.path
          d={CRACK}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          initial={{ pathLength: 0.05, opacity: 0 }}
          animate={
            stage === 'idle'
              ? { pathLength: 0.06, opacity: 0 }
              : stage === 'cracking'
                ? { pathLength: 1, opacity: 1 }
                : { pathLength: 1, opacity: 0 }
          }
          transition={{ duration: stage === 'cracking' ? 0.24 : 0.45, ease: 'easeOut' }}
        />
      </svg>

      {/* ---- panel kiri ---- */}
      <motion.div className="splash-half splash-half--l" {...panelAnim(-1)}>
        <div className="splash-copy splash-copy--l">
          <span className="splash-word">DHAMA<span className="splash-dot">.</span></span>
        </div>
      </motion.div>

      {/* ---- panel kanan ---- */}
      <motion.div className="splash-half splash-half--r" {...panelAnim(1)} onAnimationComplete={stage === 'opening' ? handleComplete : undefined}>
        <div className="splash-copy splash-copy--r">
          <span className="splash-word">DHAMA<span className="splash-dot">.</span></span>
        </div>
      </motion.div>

      {/* ---- tanda tanya melayang + hint ---- */}
      <AnimatePresence>
        {stage === 'idle' && (
          <motion.div
            className="splash-hintwrap"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: 26, transition: { duration: 0.18 } }}
          >
            <motion.span
              className="splash-qmark"
              animate={{ y: [0, -12, 0], rotate: [0, 6, -4, 0] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            >
              ?
            </motion.span>
            <button type="button" className="splash-hint" onClick={open}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 4v16M6 14l6 6 6-6" />
              </svg>
              scroll untuk membelah
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

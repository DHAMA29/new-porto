import React, { Suspense, lazy, useEffect, useRef } from 'react'
import '../styles/office.css'

/* ==========================================================================
   OfficeOverlay — layar penuh "SEE ME NOW" (v46)
   Dibuka dari tombol SEE ME NOW di MapEnding (peta akhir). Berisi:
   - kantor AI 3D (kantor-ai-3d v9, diport ke React 18/Vite) — LAZY:
     seluruh dunia 3D + HUD ada di chunk terpisah, bundel utama tetap
     enteng sampai tombol diklik.
   - loader "membangunkan tim AI…" selama chunk 3D diunduh.
   - kunci scroll portfolio (lenis.stop + overflow) selama terbuka;
     dibuka kembali (lenis.start) saat ditutup.
   - tombol TUTUP / tombol Esc untuk kembali ke portfolio.
   ========================================================================== */

const OfficeExperience = lazy(() => import('../office/OfficeExperience.jsx'))

/* loader — kotak kuning berputar, gaya portfolio (nol blur) */
function OfficeLoader() {
  return (
    <div className="ofo-load" role="status" aria-label="Memuat 3D office">
      <span className="ofh-logo ofh-logo--big" aria-hidden="true">
        <span className="ofo-load-spin" />
      </span>
      <p className="ofo-loadtxt">membangunkan tim ai di kantornya…</p>
    </div>
  )
}

export default function OfficeOverlay({ onClose }) {
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const lenis = window.__lenis
    const prevOverflow = document.body.style.overflow
    /* kunci gulir portfolio selama overlay terbuka */
    if (lenis) lenis.stop()
    document.body.style.overflow = 'hidden'

    const onKey = (e) => {
      if (e.key === 'Escape') closeRef.current()
    }
    window.addEventListener('keydown', onKey)

    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      if (lenis) lenis.start()
    }
  }, [])

  return (
    <div
      className="ofo-wrap"
      role="dialog"
      aria-modal="true"
      aria-label="3D office — lihat saya sekarang"
    >
      <Suspense fallback={<OfficeLoader />}>
        <OfficeExperience onClose={() => closeRef.current()} />
      </Suspense>
    </div>
  )
}

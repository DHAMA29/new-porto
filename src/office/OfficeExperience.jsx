import React, { Suspense, lazy } from 'react'
import OfficeHud from './OfficeHud'

/* ==========================================================================
   OfficeExperience — isi overlay 3D office (v46)
   Satu modul lazy AGREGAT: OfficeScene (three.js + R3F + drei), tekstur,
   simulasi, dan HUD ikut satu chunk terpisah — bundel utama portfolio
   TIDAK bertambah berat sebelum tombol SEE ME NOW diklik.
   Struktur meniru app/page.tsx kantor-ai-3d v9: Canvas penuh layar +
   vignette halus + HUD. (Panel API key & gerbang sandi manager tidak
   disertakan — butuh server Next.js.)
   ========================================================================== */

const OfficeScene = lazy(() => import('./OfficeScene'))

export default function OfficeExperience({ onClose }) {
  return (
    <>
      <div className="ofo-canvas">
        <Suspense fallback={null}>
          <OfficeScene />
        </Suspense>
      </div>

      {/* vignette halus untuk kedalaman visual (dari v9 page.tsx) */}
      <div
        className="ofo-vignette"
        aria-hidden="true"
      />

      <OfficeHud onClose={onClose} />
    </>
  )
}

import React from 'react'

/* ==========================================================================
   DOTS BG — pola titik SVG halus yang bergerak sangat lambat di latar
   section (opsi pengguna: "background hidup"). opacity sangat rendah.
   ========================================================================== */

export default function DotsBG({ theme = 'light' }) {
  return (
    <div className={'dotsbg dotsbg--' + theme} aria-hidden="true">
      <svg width="100%" height="100%">
        <defs>
          <pattern id={'dotpat-' + theme} x="0" y="0" width="34" height="34" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.6" fill="currentColor" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={'url(#dotpat-' + theme + ')'} />
      </svg>
    </div>
  )
}

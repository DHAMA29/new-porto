import React, { useMemo } from 'react'

/* ==========================================================================
   LANYARD BANNER (v20) — DUA pita silang, STATIS (tidak berjalan).
   - pita belakang: di-blur (soft focus) — seperti pita yang jauh
   - pita depan    : tajam, di atas
   - keduanya miring berlawanan & SALING MENYILANG (bentuk X) — gaya
     banner acara: 1 biru × 1 oranye, teks sama di keduanya
   - teks statis berulang; tepi memudar halus (mask gradient) agar tidak
     tampak terpotong keras
   ========================================================================== */

const VARIANTS = {
  a:    { front: '#1E45FC', back: '#F97316' }, // biru tajam × oranye blur
  mind: { front: '#7C3AED', back: '#06B6D4' }  // ungu tajam × cyan blur
}

const WORDS = ['SOFTWARE ENGINEERING', 'UNIVERSITAS GADJAH MADA']

function Star() {
  return (
    <svg className="lan-star" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" />
    </svg>
  )
}

/* satu unit frasa lengkap + bintang */
function Seq() {
  return (
    <span className="lan-seq">
      {WORDS.map((w) => (
        <React.Fragment key={w}>
          <span className="lan-w">{w}</span>
          <Star />
        </React.Fragment>
      ))}
    </span>
  )
}

/* deretan frasa statis — cukup banyak agar pita miring selalu penuh */
function Row() {
  return (
    <span className="lan-row">
      {Array.from({ length: 7 }).map((_, i) => (
        <Seq key={i} />
      ))}
    </span>
  )
}

export default function Marquee({ variant = 'a' }) {
  const v = VARIANTS[variant] || VARIANTS.a

  const backStyle = useMemo(() => ({ '--rc': v.back }), [v.back])
  const frontStyle = useMemo(() => ({ '--rc': v.front }), [v.front])

  return (
    <div className="lanyard" aria-hidden="true">
      {/* pita belakang — blur */}
      <div className="lan-ribbon lan-ribbon--back" style={backStyle}>
        <Row />
      </div>
      {/* pita depan — tajam, menyilang di atasnya */}
      <div className="lan-ribbon lan-ribbon--front" style={frontStyle}>
        <Row />
      </div>
    </div>
  )
}

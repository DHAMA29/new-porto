import React, { useEffect, useRef } from 'react'
import { motion, useScroll, useSpring, useTransform, useReducedMotion } from 'framer-motion'

/* ==========================================================================
   PAGE FX (v22) — TRANSISI HALAMAN unik antar section.
   Setiap section dibungkus tirai (curtain) warna aksennya. Tirai digerakkan
   OLEH SCROLL (bukan timer): ketika section baru masuk dari bawah layar,
   tirainya tersapu naik / terbelah / menggulung — memperlihatkan halaman.
   Menggulir balik = tirai menutup kembali (scrub dua arah, selalu mulus).

   Varian (tiap section dapat gaya berbeda):
   - lift    : satu panel tersapu ke atas
   - split   : dua panel terbelah kiri–kanan
   - blinds  : 4 panel vertical blinds naik berurutan
   - shutter : panel jatuh ke bawah (pintu garasi)
   - iris    : panel menghilang lewat clip-path lingkaran mengecil
   - zip     : panel menyipat ke kanan (clip-path inset)
   - fold    : panel melipat ke atas (rotateX + perspektif)
   - ribbon  : (v22) DUA PITA SILANG beda warna — pita depan menyapu
               naik ke kanan-atas, pita belakang turun ke kiri-bawah;
               halaman baru tersingkap lewat celah yang MELAPANG terbuka.
               Pita = transisi halaman kedua, bukan halaman sendiri.
   ========================================================================== */

/* warna teks kontras dari hex */
export function contrastInk(hex) {
  try {
    const n = parseInt(hex.slice(1), 16)
    const L = 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)
    return L > 168 ? '#121212' : '#ffffff'
  } catch (e) {
    return '#ffffff'
  }
}

const BLINDS = 5

function Panel({ color, label, style, children }) {
  return (
    <motion.div className="pfx-panel" style={{ background: color, ...style }}>
      {children}
      {label && (
        <motion.span className="pfx-label" style={{ color: contrastInk(color) }}>
          {label}
        </motion.span>
      )}
    </motion.div>
  )
}

/* ---- v22: deret teks pita (dipakai varian ribbon) ---- */
const RIBBON_WORDS = ['SOFTWARE ENGINEERING', 'UNIVERSITAS GADJAH MADA']

function RibbonStar() {
  return (
    <svg className="lan-star" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" />
    </svg>
  )
}

function RibbonRow() {
  return (
    <span className="lan-row">
      {Array.from({ length: 10 }).map((_, k) => (
        <span className="lan-seq" key={k}>
          {RIBBON_WORDS.map((w) => (
            <React.Fragment key={w}>
              <span className="lan-w">{w}</span>
              <RibbonStar />
            </React.Fragment>
          ))}
        </span>
      ))}
    </span>
  )
}

export default function PageFX({ variant = 'lift', color = '#FFD400', colorB = '#F97316', label = '', children, hostClass = '' }) {
  const hostRef = useRef(null)
  const veilRef = useRef(null)
  /* v33 FIX BUG CRASH reduced-motion: dulu `reduced` disimpan di ref yang
     diisi lewat efek — render pertama masih menjalankan useTransform varian,
     lalu render ulang berikutnya KEMBALI LEWAT return dini → jumlah hook
     berubah → React error #300 → seluruh app unmount (mode
     prefers-reduced-motion). Kini: useReducedMotion() (hook stabil) + SEMUA
     useTransform varian dipanggil tanpa syarat; mode reduced hanya melewati
     render veil, bukan hook. */
  const reduced = useReducedMotion()

  /* progres: 0 = section mulai terlihat di bawah layar
              1 = tepi atas section mencapai 42% tinggi layar (tirai habis) */
  const { scrollYProgress } = useScroll({
    target: hostRef,
    offset: ['start end', 'start 42%']
  })
  const p = useSpring(scrollYProgress, { mass: 0.55, stiffness: 110, damping: 26 })

  /* sembunyikan tirai dari compositor setelah selesai (hemat GPU) */
  useEffect(() => {
    const set = (v) => {
      if (veilRef.current) veilRef.current.classList.toggle('is-done', v >= 0.995)
    }
    set(p.get())
    return p.on('change', set)
  }, [p])

  /* ---------- transform SEMUA varian — HOOK SELALU DIJALANKAN ---------- */
  const yLift = useTransform(p, [0, 1], ['0%', '-103%'])
  const syShutter = useTransform(p, [0, 1], [1, 0])
  const xlSplit = useTransform(p, [0, 1], ['0%', '-104%'])
  const xrSplit = useTransform(p, [0, 1], ['0%', '104%'])
  const yBlinds = Array.from({ length: BLINDS }).map((_, i) =>
    useTransform(p, [i * 0.045, i * 0.045 + 0.82], ['0%', '-103%'])
  )
  const clipIris = useTransform(p, [0, 1], ['circle(122% at 50% 44%)', 'circle(0% at 50% 44%)'])
  const clipZip = useTransform(p, [0, 1], ['inset(0% 0% 0% 0%)', 'inset(0% 0% 0% 101%)'])
  const rxFold = useTransform(p, [0, 1], [0, -96])
  const opFold = useTransform(p, [0.55, 1], [1, 0])
  const yF = useTransform(p, [0, 0.82], ['0svh', '-168svh'])
  const yB = useTransform(p, [0.18, 1], ['0svh', '-168svh'])
  const xF = useTransform(p, [0, 1], ['0svh', '22svh'])
  const xB = useTransform(p, [0, 1], ['0svh', '-22svh'])
  const rF = useTransform(p, [0, 1], ['0svh', '-96svh'])
  const rB = useTransform(p, [0, 1], ['0svh', '96svh'])

  if (reduced) {
    return <div ref={hostRef} className={'pfx' + (hostClass ? ' ' + hostClass : '')}>{children}</div>
  }

  /* ---------- pemetaan panel per varian (murni JSX — tanpa hook) ---------- */
  let panels = null

  if (variant === 'lift') {
    panels = <Panel color={color} label={label} style={{ left: 0, right: 0, y: yLift }} />
  } else if (variant === 'shutter') {
    /* rolling shutter — panel menggulung MENYUSUT ke atas (scaleY), tepi
       bawahnya naik menutup ke tepi atas section; selalu terlihat */
    panels = <Panel color={color} label={label} style={{ left: 0, right: 0, scaleY: syShutter, originY: 0 }} />
  } else if (variant === 'split') {
    panels = (
      <>
        <Panel color={color} label={label} style={{ left: 0, width: '50.5%', x: xlSplit }} />
        <Panel color={color} style={{ right: 0, width: '50.5%', x: xrSplit }} />
      </>
    )
  } else if (variant === 'blinds') {
    /* v21: tirai vertikal dengan stag kecil & konsisten — tepi bawah
       membentuk SATU garis diagonal bersih yang naik serempak
       (sebelumnya stag 0.42 → tepi berundak acak + celah gelap
       di antara panel). stag×(N-1)+range = 0.18+0.82 = 1 tepat. */
    panels = yBlinds.map((y, i) => (
      <Panel
        key={i}
        color={color}
        label={i === 0 ? label : ''}
        style={{ left: (i * 100) / BLINDS + '%', width: 100 / BLINDS + 1 + '%', y }}
      />
    ))
  } else if (variant === 'iris') {
    panels = <Panel color={color} label={label} style={{ left: 0, right: 0, clipPath: clipIris }} />
  } else if (variant === 'zip') {
    panels = <Panel color={color} label={label} style={{ left: 0, right: 0, clipPath: clipZip }} />
  } else if (variant === 'fold') {
    panels = (
      <Panel
        color={color}
        label={label}
        style={{ left: 0, right: 0, rotateX: rxFold, opacity: opFold, transformPerspective: 1400, originY: 0 }}
      />
    )
  } else if (variant === 'ribbon') {
    /* v22 PITA SILANG: dua pita beda warna. Keduanya menyapu NAIK dengan
       RENTETAN (pita oranye tertinggal) + seret horizontal berlawanan —
       pengguna melihat pita biru di atas, strip oranye di bawahnya, lalu
       halaman tersingkap. (Naik serentak diperlukan: sapuan ke bawah
       terbukti keluar dari area terlihat veil.) */
    panels = (
      <>
        <motion.div className="pfx-band pfx-band--back" style={{ background: colorB, x: xB, y: yB }}>
          <motion.div className="pfx-band-row" style={{ x: rB }}>
            <RibbonRow />
          </motion.div>
        </motion.div>
        <motion.div className="pfx-band pfx-band--front" style={{ background: color, x: xF, y: yF }}>
          <motion.div className="pfx-band-row" style={{ x: rF }}>
            <RibbonRow />
          </motion.div>
        </motion.div>
        {label && (
          <span className="pfx-label" style={{ color: contrastInk(color) }}>
            {label}
          </span>
        )}
      </>
    )
  }

  return (
    <div ref={hostRef} className={'pfx' + (hostClass ? ' ' + hostClass : '')}>
      {children}
      <div ref={veilRef} className="pfx-veil" aria-hidden="true">
        {panels}
      </div>
    </div>
  )
}

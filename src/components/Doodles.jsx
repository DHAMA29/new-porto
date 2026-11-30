import React from 'react'
import { motion } from 'framer-motion'

/* ==========================================================================
   DOODLES — kumpulan SVG dekoratif unik (v20; ScrollProgress dihapus).
   - <Doodle kind="star" /> : ikon doodle stroke (warna via prop color)
   - <TitleMask>...</TitleMask> : judul section muncul dengan mask geser
   ========================================================================== */

const PATHS = {
  star: 'M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z',
  spark: 'M12 3v5M12 16v5M3 12h5M16 12h5M6.2 6.2l3 3M14.8 14.8l3 3M17.8 6.2l-3 3M9.2 14.8l-3 3',
  squiggle: 'M2 10c4-8 8-8 12 0s8 8 12 0 8-8 12 0',
  plus: 'M12 4v16M4 12h16',
  cross: 'M5 5l14 14M19 5L5 19',
  circleDash: 'M12 3a9 9 0 1 1-8.5 6',
  arrow: 'M3 14c6-2 12-2 18 0M15 8l6 6-7 3',
  asterisk: 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9',
  planet: 'M12 12m-6 0a6 6 0 1 0 12 0 6 6 0 1 0-12 0M2.5 15.5c3-1 7.5-3.5 11-7s5-6 5.5-8',
  anchor: 'M12 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm0 0v14m-6-9H4a8 8 0 0 0 16 0h-2',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
  flag: 'M5 21V4m0 1h13l-3 4 3 4H5',
  bolt: 'M13 2 4 14h6l-2 8 9-12h-6z',
  snail: 'M4 17c0-6 5-9 9-6 3 2 3 7-1 8-3 1-5-2-3-4M15 19h6',
  ghost: 'M5 21V11a7 7 0 0 1 14 0v10l-2.3-2-2.4 2-2.3-2-2.3 2-2.4-2z M9.5 11h.01M14.5 11h.01',
  trophy: 'M7 4h10v4a5 5 0 0 1-10 0zM7 5H4a3 3 0 0 0 3 4M17 5h3a3 3 0 0 1-3 4M12 13v4m-4 4h8m-8 0 1-4h6l1 4',
  heart: 'M12 20s-8-5-8-11a4.4 4.4 0 0 1 8-2.5A4.4 4.4 0 0 1 20 9c0 6-8 11-8 11z',
  music: 'M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm0 0V5l11-2v12m0 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  wifi: 'M4 9a13 13 0 0 1 16 0M7 13a8 8 0 0 1 10 0M10 17a3.5 3.5 0 0 1 4 0M12 20h.01',
  eye: 'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Zm10 2.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  code: 'M8 6 3 12l5 6M16 6l5 6-5 6M13 4l-2 16',
  brain: 'M9 4a3.5 3.5 0 0 0-3.4 4.4A3.8 3.8 0 0 0 4 15.6 3.6 3.6 0 0 0 8 20a3 3 0 0 0 4-1.4m0-14.2A3.5 3.5 0 0 1 15.4 8.4 3.8 3.8 0 0 1 18 15.6 3.6 3.6 0 0 1 16 20a3 3 0 0 1-4-1.4m0-14.2v14.4M12 7c-1.5 0-2.5 1-3 2m3 8c-1.5 0-2.6-.9-3-2m6-8c1.5 0 2.5 1 3 2m-3 8c1.5 0 2.6-.9 3-2',
  wrench: 'M14.5 6.5a4 4 0 0 0-5.6 4.9L3 17.3 6.7 21l5.9-5.9a4 4 0 0 0 4.9-5.6l-2.8 2.8-2.5-.7-.7-2.5z',
  server: 'M4 5h16v5H4zm0 9h16v5H4zM7.5 7.5h.01M7.5 16.5h.01',
  shell: 'M12 3C7 3 3 8 3 13c0 4 4 8 9 8s9-4 9-8c0-5-4-10-9-10Zm0 0v18M12 3C9 3 6 8 6 13s3 8 6 8 6-3 6-8-3-10-6-10',
  pine: 'M12 2 6 11h3.4L6 17h12l-3.4-6H18zM12 17v5'
}

/* doodle stroke kecil — viewBox 24 */
export function Doodle({ kind = 'star', color = 'currentColor', size = 22, className = '', strokeWidth = 2 }) {
  return (
    <svg
      className={'dd ' + className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[kind] || PATHS.star} />
    </svg>
  )
}

/* doodle dekoratif ber-posisi — melayang pelan (untuk latar section) */
export function FloatDoodle({ kind, color, size = 26, style = {}, className = '', dur = 6, delay = 0 }) {
  return (
    <span className={'fd ' + className} style={{ ...style, animationDuration: `${dur}s`, animationDelay: `${delay}s` }} aria-hidden="true">
      <Doodle kind={kind} color={color} size={size} />
    </span>
  )
}

/* ==========================================================================
   TITLE MASK — judul section meluncur dari balik masker (transisi halaman)
   ========================================================================== */
export function TitleMask({ children, delay = 0, late = false }) {
  return (
    <span className="tm-wrap">
      <motion.span
        className="tm-line"
        initial={{ y: '112%', rotate: 5 }}
        whileInView={{ y: '0%', rotate: 0 }}
        /* late: judul baru meluncur setelah tirai PageFX membukanya
           (tidak terbuang di balik tirai) — dipakai section peta */
        viewport={{ once: true, margin: late ? '-52%' : '-12%' }}
        transition={{ delay, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.span>
    </span>
  )
}

/* judul section meluncur dari balik masker — dipakai semua section */

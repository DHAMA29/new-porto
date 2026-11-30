import React, { useRef } from 'react'
import { motion, useInView } from 'framer-motion'

/* ==========================================================================
   WAVE DIVIDER (v22) — pembatas gelombang antar section.
   v22: garis ular ini kini hidup DI DALAM section yang datang (bukan
   elemen lepas di antara halaman), sehingga SELALU tertutup tirai
   transisi PageFX — tidak pernah mengintip di celah perpindahan page.
   - mode `late` (default): animasi menggambar baru jalan ketika garis
     sudah TERLIHAT (tirai baru membukanya) — tidak terbuang di balik
     tirai.
   - mode biasa (late=false): untuk pembatas tanpa tirai (mis. sebelum
     peta akhir).
   ========================================================================== */

export default function WaveDivider({ theme = 'light', accent = '#1E45FC', flip = false, late = true }) {
  const ref = useRef(null)
  /* late: pemicu ketika elemen sudah ~48% naik viewport — pas dengan
     momen tirai PageFX selesai membuka bagian atas section */
  const inView = useInView(ref, { once: true, margin: late ? '-46% 0px' : '-12% 0px' })

  return (
    <div ref={ref} className={'wavediv wavediv--' + theme + (flip ? ' wavediv--flip' : '')} aria-hidden="true">
      <svg className="wavediv-svg" viewBox="0 0 1440 70" fill="none" preserveAspectRatio="none">
        <motion.path
          d="M-4 46 C 90 8, 210 66, 320 40 S 520 6, 640 34 S 830 66, 960 36 S 1150 6, 1280 38 S 1390 58, 1448 30"
          stroke={accent}
          strokeWidth="3.4"
          strokeLinecap="round"
          initial={{ pathLength: 0.12, opacity: 0.35 }}
          animate={inView ? { pathLength: 1, opacity: 1 } : {}}
          transition={{ duration: 1.5, ease: [0.65, 0, 0.25, 1] }}
        />
        <motion.path
          d="M-4 58 C 100 26, 220 74, 330 52 S 530 20, 650 46 S 840 74, 970 48 S 1160 20, 1290 50 S 1400 66, 1448 44"
          stroke={accent}
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.4"
          initial={{ pathLength: 0 }}
          animate={inView ? { pathLength: 1 } : {}}
          transition={{ duration: 1.9, delay: 0.25, ease: [0.65, 0, 0.25, 1] }}
        />
      </svg>
    </div>
  )
}

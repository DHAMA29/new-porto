import React, { useEffect, useState } from 'react'
import { motion, useScroll, useSpring, useTransform } from 'framer-motion'
import { useSmooth } from '../hooks/SmoothScroll.jsx'

/* ==========================================================================
   SCROLL RAIL (v44) — PENGGANTI SCROLLBAR di tepi kanan layar.
   Revisi user v43: "hilangkan nav scroll di kanan layar, ganti dengan yang
   lebih menarik, simple, unik dan clean" → v44: "terlalu kaku dan tidak
   clean, buat lebih profesional dan bersih":
   - scrollbar NATIVE tetap disembunyikan — yang tersisa HANYA rail ini;
   - v44 BERSIH: diamond → TITIK BULAT polos, ujung pena TANPA cincin,
     label HANYA muncul saat hover (bukan menempel permanen) — rel 2px
     + isian progres + titik kecil yang meluncur: it saja;
   - isian mengikuti progres scroll (scaleY, pegas lembut) + titik kecil
     berjalan di ujung isian;
   - titik kecil = posisi tiap halaman, ditaruh PROPORSIONAL jarak scroll
     sebenarnya — KLIK titik = lompat halaman (lenis);
   - label mono muncul saat hover saja (nama halaman aktif cukup
     terbaca dari titik yang membesar);
   - semua transisi cubic-bezier lembut (0.32s) — tidak kaku;
   - mix-blend-mode: difference → putih di halaman hitam, otomatis hitam
     di halaman putih — tetap disiplin 2 warna, nol gradasi, nol blur.
   ========================================================================== */

const STOPS = [
  { id: 'home', label: 'start' },
  { id: 'about', label: 'about' },
  { id: 'works', label: 'work' },
  { id: 'journey', label: 'road' },
  { id: 'mind', label: 'skills' },
  { id: 'terminal', label: 'terminal' },
  { id: 'book', label: 'book' },
  { id: 'make', label: 'contact' },
  { id: 'end', label: 'fin' }
]

export default function ScrollRail({ visible }) {
  const { scrollToId } = useSmooth()
  const [marks, setMarks] = useState(null)
  const [active, setActive] = useState('home')

  /* progres scroll global (jendela) — v44: pegas LEBIH LEMBUT
     (massa lebih besar, kekakuan diturunkan) — isian mengalir
     seperti tinta, bukan melompat kaku */
  const { scrollYProgress } = useScroll()
  const p = useSpring(scrollYProgress, { mass: 0.8, stiffness: 88, damping: 26 })

  /* titik ujung pena berjalan sepanjang rail (persen) */
  const tipTop = useTransform(p, (v) => `${(v * 100).toFixed(2)}%`)

  /* posisi tiap halaman sebagai fraksi panjang scroll total —
     dihitung ulang saat resize + dua kali setelah load (tinggi konten
     memfinal saat font/foto masuk) */
  useEffect(() => {
    const compute = () => {
      const doc = document.documentElement
      const max = Math.max(1, doc.scrollHeight - window.innerHeight)
      setMarks(
        STOPS.map((s) => {
          const el = document.getElementById(s.id)
          if (!el) return 0
          const y = el.getBoundingClientRect().top + window.scrollY
          return Math.min(1, Math.max(0, y / max))
        })
      )
    }
    compute()
    const t1 = setTimeout(compute, 1000)
    const t2 = setTimeout(compute, 3200)
    window.addEventListener('resize', compute)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      window.removeEventListener('resize', compute)
    }
  }, [visible])

  /* halaman aktif — pengamat irisan (pola sama dengan IslandNav) */
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) setActive(en.target.id)
        })
      },
      { rootMargin: '-42% 0px -42% 0px', threshold: 0 }
    )
    STOPS.forEach((s) => {
      const el = document.getElementById(s.id)
      if (el) obs.observe(el)
    })
    return () => obs.disconnect()
  }, [visible])

  /* lompat halaman — kontak menuju ujung adegan (pola IslandNav) */
  const go = (id) => {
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
    <motion.aside
      className="srail"
      aria-label="Indeks halaman"
      initial={false}
      animate={visible ? { opacity: 1, x: 0 } : { opacity: 0, x: 14 }}
      transition={{ type: 'spring', mass: 0.7, stiffness: 120, damping: 20, delay: visible ? 0.3 : 0 }}
    >
      {/* rel 2px + isian progres + titik ujung pena (v44: polos, tanpa cincin) */}
      <span className="srail-track" aria-hidden="true" />
      <motion.span className="srail-fill" style={{ scaleY: p }} aria-hidden="true" />
      <motion.span className="srail-tip" style={{ top: tipTop }} aria-hidden="true" />

      {/* titik kecil = halaman (klik = lompat); label saat hover saja */}
      {(marks || STOPS.map(() => 0)).map((m, i) => (
        <button
          key={STOPS[i].id}
          type="button"
          className={'srail-tick' + (active === STOPS[i].id ? ' is-on' : '')}
          style={{ top: `${(m * 100).toFixed(2)}%` }}
          onClick={() => go(STOPS[i].id)}
          aria-label={'Lompat ke halaman ' + STOPS[i].label}
        >
          <i className="srail-dot" aria-hidden="true" />
          <span className="srail-lab">{STOPS[i].label}</span>
        </button>
      ))}
    </motion.aside>
  )
}

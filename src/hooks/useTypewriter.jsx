import { useEffect, useState } from 'react'

/* ==========================================================================
   useTypewriter — efek "react typing" (ketik + hapus + loop frasa).
   Opsi: phrases, typeSpeed, deleteSpeed, holdMs, startDelay, loop

   v25 FIX (bug "crafting smart interfaces"): versi lama menjadwalkan
   setTimeout DI DALAM updater setState + membaca `idx` dari closure efek
   (stale) → rantai timer dobel & frasa tidak pernah berganti (selamanya
   mengetik ulang frasa pertama). Kini: SATU rantai timer deterministik,
   posisi (idx & panjang teks) disimpan di variabel mutable — bebas race.
   ========================================================================== */
export function useTypewriter({
  phrases = ['hello'],
  typeSpeed = 55,
  deleteSpeed = 26,
  holdMs = 1700,
  startDelay = 0,
  loop = true
} = {}) {
  const [text, setText] = useState('')
  const [phase, setPhase] = useState('idle') // idle | typing | holding | deleting | done

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setText(phrases[0])
      setPhase('holding')
      return
    }
    let timer = null
    let cancelled = false
    let idx = 0   // frasa aktif (mutable — tidak pernah stale)
    let len = 0   // panjang teks tampil

    const type = () => {
      if (cancelled) return
      const full = phrases[idx % phrases.length]
      if (len < full.length) {
        len += 1
        setText(full.slice(0, len))
        setPhase('typing')
        timer = setTimeout(type, typeSpeed)
      } else {
        setPhase('holding')
        timer = setTimeout(erase, holdMs)
      }
    }

    const erase = () => {
      if (cancelled) return
      if (len > 0) {
        len -= 1
        setText(phrases[idx % phrases.length].slice(0, len))
        setPhase('deleting')
        timer = setTimeout(erase, deleteSpeed)
      } else {
        if (!loop) {
          setPhase('done')
          return
        }
        idx = (idx + 1) % phrases.length
        timer = setTimeout(type, 420)
      }
    }

    timer = setTimeout(type, startDelay)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { text, phase }
}

/* Komponen siap pakai dengan kursor berkedip */
export function TypeLine({
  phrases,
  prefix = '',
  className = '',
  cursorClassName = '',
  typeSpeed,
  deleteSpeed,
  holdMs,
  startDelay,
  loop
}) {
  const { text, phase } = useTypewriter({ phrases, typeSpeed, deleteSpeed, holdMs, startDelay, loop })
  return (
    <span className={className} aria-live="polite">
      {prefix}
      {text}
      <span className={'tw-cursor' + (phase === 'holding' ? ' tw-cursor--soft' : '') + ' ' + cursorClassName} aria-hidden="true">
        _
      </span>
    </span>
  )
}

import React, { useEffect, useRef } from 'react'

/* ==========================================================================
   MASCOT — wajah maskot v14 (diport): telinga, rambut zigzag, mata yang
   mengikuti kursor + kedip terjadwal, blush, senyum.
   ========================================================================== */

let uid = 0

export default function MascotFace({ className = '', blink = true, follow = true }) {
  const svgRef = useRef(null)
  const pupL = useRef(null)
  const pupR = useRef(null)
  const lidL = useRef(null)
  const lidR = useRef(null)
  const idRef = useRef('mascot' + ++uid)

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = null
    let nextBlink = performance.now() + 1500 + Math.random() * 2600
    let blinkUntil = 0
    let px = 0, py = 0, wx = 0, wy = 0, mx = -1, my = -1, lastMove = 0
    let rectRef = { left: 0, top: 0, width: 0, height: 0, bottom: 0, t: 0 } /* v39 cache */

    const onMouse = (e) => {
      mx = e.clientX
      my = e.clientY
      lastMove = performance.now()
    }
    if (follow && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      window.addEventListener('mousemove', onMouse, { passive: true })
    }

    const loop = (now) => {
      /* v39 perf: rect di-CACHE (±400ms) — getBoundingClientRect tiap
         frame = layout read paksa; mata masih terasa responsif karena
         cache disegarkan 2.5×/detik + saat kursor bergerak */
      let r = rectRef
      if (now - r.t > 400) {
        const fresh = svg.getBoundingClientRect()
        r = rectRef = { left: fresh.left, top: fresh.top, width: fresh.width, height: fresh.height, bottom: fresh.bottom, t: now }
      }
      if (r.width === 0 || r.bottom < -80 || r.top > window.innerHeight + 80) {
        raf = requestAnimationFrame(loop)
        return
      }
      /* arah pandang: mengikuti kursor, atau melipir pelan saat idle */
      let tx = wx, ty = wy
      if (mx >= 0 && now - lastMove < 2600) {
        const cx = r.left + r.width / 2
        const cy = r.top + r.height / 2
        tx = Math.max(-1, Math.min(1, (mx - cx) / (r.width * 1.4))) * 7
        ty = Math.max(-1, Math.min(1, (my - cy) / (r.height * 1.4))) * 5
      } else {
        tx = Math.sin(now / 2400) * 5.5
        ty = Math.cos(now / 3100) * 3
      }
      const k = 1 - Math.exp(-0.09)
      px += (tx - px) * k
      py += (ty - py) * k
      wx = px
      wy = py

      const set = (el, x, y) => {
        if (el) el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`)
      }
      set(pupL.current, px, py)
      set(pupR.current, px, py)

      /* kedip */
      if (blink && !reduced) {
        if (now > nextBlink) {
          blinkUntil = now + 150
          nextBlink = now + 1800 + Math.random() * 3200
        }
        const closing = now < blinkUntil
        const h = closing ? 1.5 : 28
        ;[lidL.current, lidR.current].forEach((l) => {
          if (l) {
            l.setAttribute('height', h.toFixed(1))
            l.setAttribute('y', closing ? '126' : '126')
          }
        })
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('mousemove', onMouse)
    }
  }, [blink, follow])

  return (
    <svg ref={svgRef} className={'mascot ' + className} viewBox="0 0 260 216" aria-hidden="true">
      <g className="mf-root">
        <ellipse className="mf-ear" cx="52" cy="122" rx="13" ry="17" />
        <ellipse className="mf-ear-in" cx="54" cy="122" rx="6" ry="10" />
        <ellipse className="mf-ear" cx="208" cy="122" rx="13" ry="17" />
        <ellipse className="mf-ear-in" cx="206" cy="122" rx="6" ry="10" />
        <ellipse className="mf-face" cx="130" cy="114" rx="82" ry="88" />
        <path className="mf-hair" d="M48 102 A 82 70 0 0 1 212 102 L 199 102 L 190 89 L 177 102 L 162 89 L 147 102 L 132 89 L 117 102 L 102 89 L 87 102 L 72 89 L 61 102 Z" />
        <path className="mf-brow" d="M86 118 q 15 -10 32 -3" />
        <path className="mf-brow" d="M142 115 q 17 -7 32 3" />
        <g>
          <ellipse className="mf-eyew" cx="103" cy="140" rx="11" ry="13" />
          <g ref={pupL}>
            <circle className="mf-pupil" cx="103" cy="140" r="4.5" />
          </g>
          <rect ref={lidL} className="mf-lid" x="91" y="126" width="24" height="28" rx="11" />
        </g>
        <g>
          <ellipse className="mf-eyew" cx="157" cy="140" rx="11" ry="13" />
          <g ref={pupR}>
            <circle className="mf-pupil" cx="157" cy="140" r="4.5" />
          </g>
          <rect ref={lidR} className="mf-lid" x="145" y="126" width="24" height="28" rx="11" />
        </g>
        <ellipse className="mf-blush" cx="84" cy="170" rx="12" ry="7" />
        <ellipse className="mf-blush" cx="176" cy="170" rx="12" ry="7" />
        <path className="mf-mouth-smile" d="M110 172 Q 130 186 150 172" />
        <path className="mf-mouth-happy" d="M108 170 Q 130 194 152 170 Z" />
        <g className="mf-x"><path d="M38 88 l 13 13 M51 88 l -13 13" /></g>
        <g className="mf-x"><path d="M209 88 l 13 13 M222 88 l -13 13" /></g>
      </g>
    </svg>
  )
}

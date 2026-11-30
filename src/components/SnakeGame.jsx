import React, { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'

/* ==========================================================================
   SNAKE GAME — easter egg "ular" (diport dari v14, canvas).
   Panah / WASD / swipe · skor & best (localStorage) · Esc untuk keluar.
   ========================================================================== */

const CELL = 22
const COLS = 16
const ROWS = 16

export default function SnakeGame({ onClose }) {
  const canvasRef = useRef(null)
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(() => Number(localStorage.getItem('dhama-snake-best') || 0))
  const [state, setState] = useState('idle') // idle | playing | over
  const gameRef = useRef({
    snake: [], dir: [1, 0], nextDir: [1, 0], food: null, acc: 0, last: 0, alive: false
  })
  const stateRef = useRef(state)
  stateRef.current = state

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  const start = () => {
    const g = gameRef.current
    g.snake = [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }]
    g.dir = [1, 0]
    g.nextDir = [1, 0]
    g.food = spawn(g.snake)
    g.acc = 0
    g.last = performance.now()
    g.alive = true
    setScore(0)
    setState('playing')
  }

  const spawn = (snake) => {
    let f
    do {
      f = { x: (Math.random() * COLS) | 0, y: (Math.random() * ROWS) | 0 }
    } while (snake.some((s) => s.x === f.x && s.y === f.y))
    return f
  }

  /* input */
  useEffect(() => {
    const DIRS = {
      ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
      w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
      W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0]
    }
    const onKey = (e) => {
      const d = DIRS[e.key]
      if (!d) return
      e.preventDefault()
      const g = gameRef.current
      if (g.dir[0] === -d[0] && g.dir[1] === -d[1]) return // tak bisa berbalik 180°
      g.nextDir = d
    }
    window.addEventListener('keydown', onKey, { passive: false })
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  /* swipe */
  useEffect(() => {
    let sx = 0, sy = 0
    const el = canvasRef.current
    if (!el) return
    const ts = (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY }
    const te = (e) => {
      const dx = e.changedTouches[0].clientX - sx
      const dy = e.changedTouches[0].clientY - sy
      if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return
      const g = gameRef.current
      const d = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]
      if (g.dir[0] === -d[0] && g.dir[1] === -d[1]) return
      g.nextDir = d
    }
    el.addEventListener('touchstart', ts, { passive: true })
    el.addEventListener('touchend', te, { passive: true })
    return () => {
      el.removeEventListener('touchstart', ts)
      el.removeEventListener('touchend', te)
    }
  }, [])

  /* loop */
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const W = COLS * CELL, H = ROWS * CELL
    canvas.width = W * dpr
    canvas.height = H * dpr
    ctx.scale(dpr, dpr)

    let raf
    const SPEED = 0.135 // detik per langkah

    const draw = () => {
      const g = gameRef.current
      ctx.fillStyle = '#0B0B0B'
      ctx.fillRect(0, 0, W, H)

      /* grid halus */
      ctx.strokeStyle = 'rgba(255,255,255,0.045)'
      ctx.lineWidth = 1
      for (let i = 1; i < COLS; i++) {
        ctx.beginPath(); ctx.moveTo(i * CELL, 0); ctx.lineTo(i * CELL, H); ctx.stroke()
        ctx.beginPath(); ctx.moveTo(0, i * CELL); ctx.lineTo(W, i * CELL); ctx.stroke()
      }

      /* makanan — bintang kuning */
      if (g.food) {
        const cx = g.food.x * CELL + CELL / 2
        const cy = g.food.y * CELL + CELL / 2
        ctx.fillStyle = '#FFD400'
        ctx.beginPath()
        for (let k = 0; k < 10; k++) {
          const r = k % 2 ? CELL * 0.16 : CELL * 0.34
          const a = (Math.PI / 5) * k - Math.PI / 2
          const x = cx + Math.cos(a) * r
          const y = cy + Math.sin(a) * r
          k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
        }
        ctx.closePath()
        ctx.fill()
      }

      /* ular — badan warna-warni (hijau→kuning) */
      g.snake.forEach((s, i) => {
        const t = i / Math.max(g.snake.length - 1, 1)
        ctx.fillStyle = i === 0 ? '#7CFF6B' : `rgb(${Math.round(60 + t * 150)},${Math.round(200 + t * 40)},${Math.round(80 - t * 40)})`
        const pad = i === 0 ? 1.5 : 2.5
        const r = i === 0 ? 7 : 5
        roundRect(ctx, s.x * CELL + pad, s.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, r)
        ctx.fill()
      })

      /* mata kepala */
      if (g.snake.length) {
        const h = g.snake[0]
        ctx.fillStyle = '#0B0B0B'
        const ex = h.x * CELL + CELL / 2 + g.dir[0] * 3
        const ey = h.y * CELL + CELL / 2 + g.dir[1] * 3
        ctx.beginPath(); ctx.arc(ex - g.dir[1] * 3.4, ey - g.dir[0] * 3.4, 1.8, 0, 7); ctx.fill()
        ctx.beginPath(); ctx.arc(ex + g.dir[1] * 3.4, ey + g.dir[0] * 3.4, 1.8, 0, 7); ctx.fill()
      }
    }

    const roundRect = (c, x, y, w, h, r) => {
      c.beginPath()
      c.moveTo(x + r, y)
      c.arcTo(x + w, y, x + w, y + h, r)
      c.arcTo(x + w, y + h, x, y + h, r)
      c.arcTo(x, y + h, x, y, r)
      c.arcTo(x, y, x + w, y, r)
      c.closePath()
    }

    const step = () => {
      const g = gameRef.current
      g.dir = g.nextDir
      const head = { x: g.snake[0].x + g.dir[0], y: g.snake[0].y + g.dir[1] }
      const hit = head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS ||
        g.snake.some((s) => s.x === head.x && s.y === head.y)
      if (hit) {
        g.alive = false
        setState('over')
        setBest((b) => {
          const nb = Math.max(b, scoreRef.current)
          localStorage.setItem('dhama-snake-best', String(nb))
          return nb
        })
        return
      }
      g.snake.unshift(head)
      if (g.food && head.x === g.food.x && head.y === g.food.y) {
        scoreRef.current += 1
        setScore(scoreRef.current)
        g.food = spawn(g.snake)
      } else {
        g.snake.pop()
      }
    }

    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const g = gameRef.current
      draw()
      if (stateRef.current !== 'playing' || !g.alive) return
      if (!g.last) g.last = now
      g.acc += (now - g.last) / 1000
      g.last = now
      while (g.acc >= SPEED) {
        g.acc -= SPEED
        step()
        if (!g.alive) break
      }
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  const scoreRef = useRef(0)

  const padBtn = (dir) => (
    <button
      type="button"
      className={'pad-btn pad-' + dir}
      aria-label={dir}
      onClick={() => {
        const g = gameRef.current
        const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir]
        if (g.dir[0] === -d[0] && g.dir[1] === -d[1]) return
        g.nextDir = d
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        {dir === 'up' && <path d="m6 15 6-6 6 6" />}
        {dir === 'down' && <path d="m6 9 6 6 6-6" />}
        {dir === 'left' && <path d="m15 6-6 6 6 6" />}
        {dir === 'right' && <path d="m9 6 6 6-6 6" />}
      </svg>
    </button>
  )

  return (
    <motion.div
      className="snake-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label="Game ular"
    >
      <div className="snake-card">
        <div className="snake-bar">
          <span className="snake-title">U&nbsp;L&nbsp;A&nbsp;R</span>
          <span className="snake-scores">
            <span className="snake-scorebox">score <b>{score}</b></span>
            <span className="snake-scorebox">best <b>{best}</b></span>
          </span>
          <button type="button" className="snake-close" onClick={onClose} aria-label="Tutup game">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <div className="snake-stage">
          <canvas ref={canvasRef} style={{ width: COLS * CELL, height: ROWS * CELL }} />
          {state !== 'playing' && (
            <div className="snake-msg">
              {state === 'over' && <p>game over — skor {score}</p>}
              <button type="button" className="snake-start" onClick={start}>
                {state === 'over' ? 'ulangi' : 'start'}
              </button>
            </div>
          )}
        </div>
        <div className="snake-pad" aria-hidden="true">
          {padBtn('up')}
          {padBtn('left')}
          {padBtn('down')}
          {padBtn('right')}
        </div>
        <p className="snake-hint">arrows / WASD · swipe di layar sentuh · Esc untuk keluar</p>
      </div>
    </motion.div>
  )
}

import React, { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { TitleMask } from './Doodles.jsx'
import WaveDivider from './WaveDivider.jsx'
import { useInView } from 'framer-motion'
import { PERSON, TERMINAL_BOOT, TERMINAL_PROJECTS } from '../data/content.js'

/* ==========================================================================
   TERMINAL — mini CLI "siapa sih saya?" (bg putih, jendela hitam).
   Perintah: help · whoami · projects · skills · contact · sudo hire-me ·
             ular (buka game!) · clear
   ========================================================================== */

const CMDS = {
  help: () => [
    'perintah yang tersedia:',
    '  whoami      — siapa sih saya?',
    '  projects    — hal yang pernah saya bangun',
    '  skills      — toolbox saya',
    '  contact     — cara menghubungi saya',
    '  ular        — pstt... ada game tersembunyi',
    '  clear       — bersihkan layar'
  ],
  whoami: () => [
    'Dhama Shidqi Putra',
    'IT student @ SMKN 2 Pengasih, Yogyakarta',
    'IT Support intern @ FISIPOL UGM',
    '20 public repos since 2025 — AI, Flutter, web',
    '"thinks in code, dreams in UI."'
  ],
  projects: () => {
    const out = ['8 selected repositories:']
    TERMINAL_PROJECTS.forEach(([name, d]) => {
      out.push('  ' + name.padEnd(18, ' ') + d)
    })
    out.push('ketik "contact" untuk link GitHub lengkap.')
    return out
  },
  skills: () => [
    'languages   Python · Dart · C++ · PHP · JavaScript',
    'frameworks  Flutter · Laravel · Blade',
    'web         HTML · CSS · SCSS · vanilla JS',
    'infra       MikroTik · Git & GitHub · troubleshooting'
  ],
  contact: () => [
    'email     dhama@gmail.com',
    'github    github.com/DHAMA29',
    'instagram @dhamzka_',
    '→ scroll sampai bawah, atau ketik "sudo hire-me"'
  ],
  sudo: (args, ctx) => {
    if (args.join(' ').toLowerCase().includes('hire')) {
      setTimeout(() => {
        const c = document.getElementById('end')
        if (c && window.__lenis) window.__lenis.scrollTo(c, { duration: 1.6 })
        else if (c) c.scrollIntoView({ behavior: 'smooth' })
      }, 600)
      return ['[sudo] permission granted.', 'membuka pintu kontak... silakan email saya.']
    }
    return ['[sudo] password salah. coba: sudo hire-me']
  },
  ular: (args, ctx) => {
    ctx.openSnake()
    return ['meluncurkan U L A R ...']
  },
  snake: (args, ctx) => CMDS.ular(args, ctx),
  game: (args, ctx) => CMDS.ular(args, ctx),
  clear: () => null
}

export default function TerminalSection({ onSnakeGame }) {
  const [lines, setLines] = useState([])
  const [input, setInput] = useState('')
  const [history, setHistory] = useState([])
  const hIndex = useRef(-1)
  const bodyRef = useRef(null)
  const inputRef = useRef(null)
  const winRef = useRef(null)
  const inView = useInView(winRef, { once: true, margin: '-25%' })
  const bootRef = useRef(false)

  const ctx = { openSnake: onSnakeGame }

  /* boot sequence saat terminal terlihat */
  useEffect(() => {
    if (!inView || bootRef.current) return
    bootRef.current = true
    let i = 0
    const step = () => {
      if (i >= TERMINAL_BOOT.length) return
      setLines((ls) => [...ls, { text: TERMINAL_BOOT[i], cls: i === 1 ? 't-ok' : i === 2 ? 't-hint' : '' }])
      i++
      setTimeout(step, 300)
    }
    setTimeout(step, 350)
  }, [inView])

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight
  }, [lines])

  const run = (raw) => {
    const cmd = raw.trim()
    const echo = { text: cmd, cmd: true }
    if (!cmd) {
      setLines((ls) => [...ls, echo])
      return
    }
    setHistory((h) => [...h, cmd])
    hIndex.current = history.length + 1

    const parts = cmd.split(/\s+/)
    const name = parts[0].toLowerCase()
    const fn = CMDS[name]
    let out
    if (fn) out = fn(parts.slice(1), ctx)
    else out = ['command not found: ' + name + ' — ketik "help"']
    if (out) {
      const newLines = [echo, ...out.map((text, k) => ({ text, delay: k * 55 }))]
      setLines((ls) => [...ls, ...newLines])
    } else {
      setLines((ls) => [...ls, echo]) // clear
    }
  }

  const onKey = (e) => {
    if (e.key === 'Enter') {
      run(input)
      setInput('')
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (hIndex.current > 0) {
        hIndex.current--
        setInput(history[hIndex.current] || '')
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (hIndex.current < history.length - 1) {
        hIndex.current++
        setInput(history[hIndex.current] || '')
      } else {
        hIndex.current = history.length
        setInput('')
      }
    }
  }

  return (
    <section className="termsec sec--light" id="terminal">
      {/* garis ular pembatas — di dalam section, tertutup tirai zip */}
      <WaveDivider theme="light" accent="#0F7B6C" />

      <div className="sec-head">
        {/* v44: sec-tag "intermezzo — masih penasaran?" DIHAPUS
            (revisi user: hilangkan teks bab/label di setiap halaman) */}
        <h2 className="sec-title">
          <TitleMask>ask the <em>terminal.</em></TitleMask>
        </h2>
      </div>

      <motion.div
        className="terminal"
        ref={winRef}
        onClick={() => inputRef.current && inputRef.current.focus()}
        initial={{ opacity: 0, y: 46, scale: 0.95, filter: 'blur(10px)' }}
        whileInView={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
        viewport={{ once: true, margin: '-10%' }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="terminal-bar">
          <span className="t-dot" /><span className="t-dot" /><span className="t-dot" />
          <span className="t-title">dhama@portfolio: ~</span>
        </div>
        <div className="terminal-body" ref={bodyRef} aria-live="polite">
          {lines.map((l, i) => (
            <div key={i} className={'t-line' + (l.cls ? ' ' + l.cls : '') + (l.cmd ? ' t-cmd' : '')}>
              {l.cmd && <span className="t-prompt">dhama@portfolio:~$</span>} {l.text}
            </div>
          ))}
        </div>
        <div className="terminal-input-row">
          <span className="t-prompt" aria-hidden="true">dhama@portfolio:~$</span>
          <input
            id="terminalInput"
            ref={inputRef}
            type="text"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck="false"
            aria-label="Perintah terminal"
            placeholder="type help and press Enter"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKey}
          />
        </div>
        <div className="terminal-chips">
          {[['whoami'], ['projects'], ['skills'], ['sudo hire-me'], ['ular']].map(([c]) => (
            <button key={c} type="button" className={'t-chip' + (c === 'ular' ? ' t-chip-egg' : '')} onClick={(e) => { e.stopPropagation(); run(c) }}>
              {c}
            </button>
          ))}
        </div>
      </motion.div>
    </section>
  )
}

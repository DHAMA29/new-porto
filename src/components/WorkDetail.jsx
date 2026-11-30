import React, { useEffect } from 'react'
import { motion } from 'framer-motion'
import { PROJECTS } from '../data/content.js'
import { useSmooth } from '../hooks/SmoothScroll.jsx'

/* ==========================================================================
   WORK DETAIL — halaman proyek (overlay zoom). Isi lengkap ada di sini
   (di luar section, jadi prinsip "teks minimal" tetap terjaga).
   ========================================================================== */

export default function WorkDetail({ project, onClose, onNavigate }) {
  const { lenisRef } = useSmooth()
  const idx = PROJECTS.findIndex((p) => p.id === project.id)
  const prev = PROJECTS[(idx - 1 + PROJECTS.length) % PROJECTS.length]
  const next = PROJECTS[(idx + 1) % PROJECTS.length]

  /* kunci scroll + esc */
  useEffect(() => {
    const lenis = lenisRef.current
    lenis && lenis.stop()
    document.body.style.overflow = 'hidden'
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      lenis && lenis.start()
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [lenisRef, onClose])

  return (
    <motion.div
      className="pdeta"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      role="dialog"
      aria-modal="true"
      aria-label={'Detail proyek ' + project.title}
    >
      <div className="pdeta-veil" onClick={onClose} />

      <motion.article
        className="pdeta-page"
        style={{ '--acc': project.accent }}
        initial={{ scale: 0.88, y: 40, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.92, y: 24, opacity: 0 }}
        transition={{ type: 'spring', mass: 0.85, stiffness: 130, damping: 17 }}
      >
        <div className="pdeta-scroll">
          <header className="pdeta-head">
            <span className="pdeta-cat">{project.catLabel}</span>
            <h3 className="pdeta-title">{project.title}</h3>
            <div className="pdeta-tags">
              {project.tags.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          </header>

          <div className="pdeta-body">
            <p className="pdeta-desc">{project.desc}</p>
            <h4 className="pdeta-subhead">isi di dalamnya</h4>
            <ul className="pdeta-list">
              {project.list.map((li) => (
                <li key={li}>{li}</li>
              ))}
            </ul>
            <p className="pdeta-stack">{project.stack}</p>
            <div className="pdeta-actions">
              <a className="pdeta-btn pdeta-btn--main" href={project.repo} target="_blank" rel="noopener">
                buka repo github
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M9 7h8v8" /></svg>
              </a>
              <button type="button" className="pdeta-btn pdeta-btn--ghost" onClick={onClose}>
                tutup halaman
              </button>
            </div>
          </div>

          <footer className="pdeta-nav">
            <button type="button" className="pdeta-navbtn" onClick={() => onNavigate(prev)}>
              <b>← sebelumnya</b>
              <i>{prev.title}</i>
            </button>
            <span className="pdeta-count">{idx + 1} / {PROJECTS.length}</span>
            <button type="button" className="pdeta-navbtn pdeta-navbtn--next" onClick={() => onNavigate(next)}>
              <b>berikutnya →</b>
              <i>{next.title}</i>
            </button>
          </footer>
        </div>
      </motion.article>

      <button type="button" className="pdeta-close" onClick={onClose} aria-label="Tutup halaman proyek">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </motion.div>
  )
}

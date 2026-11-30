import React, { useEffect, useState } from 'react'
import { useOfficeStore } from './store'
import { CHARACTERS } from './constants'
import { isRealNight } from './night'

/* ==========================================================================
   OfficeHud — HUD kantor 3D VERSI PORTFOLIO (v46)
   Rewrite dari src/components/hud/Hud.tsx (kantor-ai-3d v9) ke gaya
   portfolio: murni JSX + CSS (tanpa tailwind/shadcn/lucide), font mono,
   panel gelap SOLID (tanpa backdrop-blur — aturan ketat portfolio),
   aksen kuning #ffd400.

   Fitur v9 yang dipertahankan penuh:
   - preset kamera (kantor/rapat/dhama/ps5/server/atas)
   - mode lampu auto/siang/malam + putar otomatis + reset kamera
   - panel tim: fokus kamera ke karakter, robot OB, kucing mochi
   - feed aktivitas kantor + jam dinding + indikator siang/malam auto
   - banner "mengikuti …" + hint kontrol

   Fitur yang TIDAK disertakan (tidak bisa jalan di situs statis Vite):
   panel API key + gerbang sandi manager (butuh server Next.js; di v9
   pun belum terhubung ke simulasi apa pun).

   Baru khusus portfolio: tombol TUTUP (pojok kanan atas) — menutup
   overlay dan kembali ke halaman peta akhir.
   ========================================================================== */

/* ---- ikon inline (gaya lucide, stroke 2, viewBox 24) ---- */
const SW = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }
const Cube = () => (
  <svg viewBox="0 0 24 24" {...SW} aria-hidden="true">
    <path d="M4 7.2 12 2.8l8 4.4v9.6L12 21.2 4 16.8V7.2z" />
    <path d="M4 7.2l8 4.4 8-4.4" /><path d="M12 11.6v9.6" />
  </svg>
)
const Sun = () => (
  <svg viewBox="0 0 24 24" {...SW} aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </svg>
)
const Moon = () => (
  <svg viewBox="0 0 24 24" {...SW} aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" /></svg>
)
const ClockI = () => (
  <svg viewBox="0 0 24 24" {...SW} aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
)
const RotateCw = () => (
  <svg viewBox="0 0 24 24" {...SW} aria-hidden="true"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /></svg>
)
const RotateCcw = () => (
  <svg viewBox="0 0 24 24" {...SW} aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9c-2.52 0-4.93 1-6.74 2.74L3 8" /><path d="M3 3v5h5" /></svg>
)
const Crosshair = () => (
  <svg viewBox="0 0 24 24" {...SW} aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M22 12h-4M6 12H2M12 6V2M12 22v-4" /></svg>
)
const X = () => (
  <svg viewBox="0 0 24 24" {...SW} aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
)
const Users = () => (
  <svg viewBox="0 0 24 24" {...SW} aria-hidden="true">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
)
const Activity = () => (
  <svg viewBox="0 0 24 24" {...SW} aria-hidden="true"><path d="M22 12h-4l-3 9L9 3l-3 9H2" /></svg>
)
const Bot = () => (
  <svg viewBox="0 0 24 24" {...SW} aria-hidden="true">
    <path d="M12 8V4H8v4" /><rect x="4" y="8" width="16" height="12" rx="2" /><path d="M9 13v2M15 13v2" />
  </svg>
)
const CatI = () => (
  <svg viewBox="0 0 24 24" {...SW} aria-hidden="true">
    <path d="M5 4l2.6 3.4h8.8L19 4v6.2a7 7 0 1 1-14 0V4z" /><path d="M9.6 12h.01M14.4 12h.01" />
  </svg>
)

/* ---- preset kamera (kunci VIEWS di OfficeScene) ---- */
const VIEW_BTNS = [
  { k: 'overview', label: 'kantor' },
  { k: 'meeting', label: 'rapat' },
  { k: 'manager', label: 'dhama' },
  { k: 'ps5', label: 'ps5' },
  { k: 'server', label: 'server' },
  { k: 'top', label: 'atas' },
]
const LIGHT_BTNS = [
  { k: 'auto', label: 'auto' },
  { k: 'day', label: 'siang' },
  { k: 'night', label: 'malam' },
]

/* ========================================================================== */
export default function OfficeHud({ onClose }) {
  const lightMode = useOfficeStore((s) => s.lightMode)
  const setLightMode = useOfficeStore((s) => s.setLightMode)
  const autoRotate = useOfficeStore((s) => s.autoRotate)
  const setAutoRotate = useOfficeStore((s) => s.setAutoRotate)
  const resetCamera = useOfficeStore((s) => s.resetCamera)
  const view = useOfficeStore((s) => s.view)
  const setView = useOfficeStore((s) => s.setView)
  const focus = useOfficeStore((s) => s.focus)
  const clearFocus = useOfficeStore((s) => s.clearFocus)
  const wallClock = useOfficeStore((s) => s.wallClock)
  const [isNight, setIsNight] = useState(isRealNight())

  /* cek siang/malam tiap 30 dtk (mode auto mengikuti jam dunia nyata) */
  useEffect(() => {
    const iv = window.setInterval(() => setIsNight(isRealNight()), 30000)
    return () => window.clearInterval(iv)
  }, [])

  const focusName =
    focus?.kind === 'robot' ? 'ob'
      : focus?.kind === 'cat' ? 'mochi'
        : focus?.id ? (CHARACTERS.find((c) => c.id === focus.id)?.name ?? '') : null

  return (
    <div className="ofh">
      {/* ---- header kiri atas ---- */}
      <header className="ofh-head ofh-panel">
        <span className="ofh-logo" aria-hidden="true"><Cube /></span>
        <span className="ofh-head-txt">
          <span className="ofh-title">
            ai office 3d
            <em className="ofh-live"><i aria-hidden="true" />live</em>
          </span>
          <span className="ofh-sub">kantor tim ai — dhama, claude, z.ai &amp; chatgpt</span>
        </span>
        <span className="ofh-clock" title={isNight ? 'Malam (jam dunia nyata)' : 'Siang (jam dunia nyata)'}>
          {wallClock}
          {lightMode === 'auto' && (isNight ? <Moon /> : <Sun />)}
        </span>
      </header>

      {/* ---- banner fokus ---- */}
      {focusName && (
        <div className="ofh-focus ofh-panel">
          <Crosshair />
          <span>mengikuti <b>{focusName}</b></span>
          <button type="button" onClick={clearFocus} aria-label="Berhenti mengikuti"><X /></button>
        </div>
      )}

      {/* ---- tombol tutup (kembali ke portfolio) ---- */}
      <button type="button" className="ofh-close" onClick={onClose} aria-label="Tutup 3D office dan kembali ke portfolio">
        <X />
        <span>tutup</span>
        <em>esc</em>
      </button>

      {/* ---- panel kanan (desktop) ---- */}
      <aside className="ofh-side">
        <TeamPanel />
        <FeedPanel />
      </aside>

      {/* ---- toolbar kiri bawah ---- */}
      <div className="ofh-bar ofh-panel">
        <div className="ofh-seg">
          {VIEW_BTNS.map((v) => (
            <button
              key={v.k} type="button"
              className={view === v.k ? 'is-on' : ''}
              onClick={() => setView(v.k)}
            >{v.label}</button>
          ))}
        </div>
        <i className="ofh-sep" aria-hidden="true" />
        <div className="ofh-seg">
          {LIGHT_BTNS.map((m) => (
            <button
              key={m.k} type="button"
              className={lightMode === m.k ? 'is-on' : ''}
              onClick={() => setLightMode(m.k)}
              title={m.k === 'auto' ? 'Otomatis: lampu menyala saat malam (jam dunia nyata)' : m.k === 'day' ? 'Paksa lampu mati (siang)' : 'Paksa lampu menyala (malam)'}
            >{m.label}</button>
          ))}
        </div>
        <i className="ofh-sep" aria-hidden="true" />
        <button
          type="button"
          className={'ofh-tool' + (autoRotate ? ' is-on' : '')}
          onClick={() => setAutoRotate(!autoRotate)}
          title="Putar otomatis" aria-label="Putar otomatis"
        ><RotateCw /></button>
        <button type="button" className="ofh-tool" onClick={resetCamera} title="Reset kamera" aria-label="Reset kamera">
          <RotateCcw />
        </button>
      </div>

      {/* ---- petunjuk bawah tengah ---- */}
      <p className="ofh-hint">
        geser untuk memutar&nbsp;·&nbsp;scroll untuk zoom&nbsp;·&nbsp;klik karakter &amp; objek untuk interaksi
      </p>

      {/* ---- panel mobile ---- */}
      <MobilePanel />
    </div>
  )
}

/* ==========================================================================
   Panel Tim AI + robot OB + kucing mochi — klik baris = fokus kamera
   ========================================================================== */
function TeamPanel() {
  const statuses = useOfficeStore((s) => s.statuses)
  const setFocus = useOfficeStore((s) => s.setFocus)
  const robotStatus = useOfficeStore((s) => s.robotStatus)

  return (
    <section className="ofh-panel ofh-card">
      <h2 className="ofh-card-h"><Users />tim ai<span className="ofh-chip">4 + ob &amp; mochi</span></h2>
      <div className="ofh-team">
        {CHARACTERS.map((c) => (
          <button key={c.id} type="button" className="ofh-member" onClick={() => setFocus({ kind: 'char', id: c.id })}>
            <span className="ofh-avatar" aria-hidden="true">{c.name.slice(0, 2)}</span>
            <span className="ofh-member-txt">
              <b>{c.name}</b>
              <small>{c.role}</small>
            </span>
            <span className="ofh-status">{statuses[c.id] ?? '...'}</span>
          </button>
        ))}
        <button type="button" className="ofh-member" onClick={() => setFocus({ kind: 'robot' })}>
          <span className="ofh-avatar ofh-avatar--ico" aria-hidden="true"><Bot /></span>
          <span className="ofh-member-txt"><b>ob</b><small>robot pembersih</small></span>
          <span className="ofh-status">{robotStatus}</span>
        </button>
        <button type="button" className="ofh-member" onClick={() => setFocus({ kind: 'cat' })}>
          <span className="ofh-avatar ofh-avatar--ico" aria-hidden="true"><CatI /></span>
          <span className="ofh-member-txt"><b>mochi</b><small>kucing kantor</small></span>
          <span className="ofh-status">tidur / berjalan</span>
        </button>
      </div>
    </section>
  )
}

/* ==========================================================================
   Panel feed aktivitas kantor
   ========================================================================== */
function FeedPanel() {
  const feed = useOfficeStore((s) => s.feed)
  return (
    <section className="ofh-panel ofh-card">
      <h2 className="ofh-card-h"><Activity />aktivitas<span className="ofh-chip">{feed.length}</span></h2>
      {feed.length === 0 ? (
        <p className="ofh-feed-empty">belum ada aktivitas...</p>
      ) : (
        <div className="ofh-feed">
          {feed.map((f) => (
            <div key={f.id} className="ofh-feed-row">
              <time>{f.time}</time>
              <span>{f.text}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

/* ==========================================================================
   Panel mobile — tombol bawah kanan membuka sheet berisi tim + feed
   ========================================================================== */
function MobilePanel() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  return (
    <>
      <button type="button" className="ofh-mob-btn" onClick={() => setOpen(true)} aria-label="Buka panel tim & aktivitas">
        <Users /><span>panel</span>
      </button>
      {open && (
        <div className="ofh-sheet" role="dialog" aria-label="Panel tim & aktivitas" onClick={() => setOpen(false)}>
          <div className="ofh-sheet-in" onClick={(e) => e.stopPropagation()}>
            <div className="ofh-sheet-bar">
              <span>panel kantor</span>
              <button type="button" onClick={() => setOpen(false)} aria-label="Tutup panel"><X /></button>
            </div>
            <TeamPanel />
            <FeedPanel />
          </div>
        </div>
      )}
    </>
  )
}

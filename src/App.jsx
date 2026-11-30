import React, { useState, useCallback, useRef, Suspense, lazy } from 'react'
import { AnimatePresence } from 'framer-motion'

import { SmoothProvider } from './hooks/SmoothScroll.jsx'

import Splash from './components/Splash.jsx'
import IslandNav from './components/IslandNav.jsx'
import ScrollRail from './components/ScrollRail.jsx'
import Hero from './components/Hero.jsx'
import PageFX from './components/PageFX.jsx'
import Works from './components/Works.jsx'
import Journey from './components/Journey.jsx'
import Mind from './components/Mind.jsx'
import TerminalSection from './components/TerminalSection.jsx'
import BookSection from './components/BookSection.jsx'
import About from './components/About.jsx'
import LetsMake from './components/LetsMake.jsx'
import MapEnding from './components/MapEnding.jsx'
import Toast from './components/Toast.jsx'

/* v41 PERF: overlay berat di-CODE-SPLIT (dimuat hanya saat dibuka) —
   WorkDetail (modal proyek), SnakeGame (game ular) & OfficeOverlay
   (kantor AI 3D v46). three.js ikut terpisah ke chunk async-nya lewat
   Walker3D (lihat Journey.jsx); dunia kantor 3D + drei + R3F ada di
   chunk OfficeExperience (lihat office/OfficeExperience.jsx).
   Tidak ada elemen/animasi yang berubah — hanya cara memuatnya. */
const WorkDetail = lazy(() => import('./components/WorkDetail.jsx'))
const SnakeGame = lazy(() => import('./components/SnakeGame.jsx'))
const OfficeOverlay = lazy(() => import('./components/OfficeOverlay.jsx'))

/* ==========================================================================
   APP (v46) — urutan halaman:
     01 hero · 02 about (v42: jarak lega ke works) · 03 selected work ·
     04 road · 05 skills (ular; v42: delay 1.25s ke halaman berikutnya) ·
     06 terminal · 07 BOOK = HIGHLIGHT (v44: selesai membuka lebih awal,
     sisa scroll = jarak lega ke halaman kontak) · 08 LET'S MAKE
     SOMETHING (v44: pegas + easing lebih halus, judul finale jauh lebih
     besar tanpa ruang kosong, jarak judul↔email lega) · 09 PETA AKHIR
     "Damn You…" (v42: teks & tombol SEE ME NOW besar + terpusat).

   v46 (revisi user: "masukkan 3d ini ketika klik see me now"):
   - Tombol SEE ME NOW di peta akhir kini membuka KANTOR AI 3D
     (kantor-ai-3d v9 — kantor isometrik interaktif: tim AI dhama /
     claude / z.ai / chatgpt, robot OB, kucing mochi, sudut PS5, ruang
     server, rapat & presentasi TV, mode siang/malam) sebagai overlay
     layar penuh. Seluruh dunia 3D di-load LAZY (OfficeOverlay →
     office/OfficeExperience → OfficeScene) — bundel utama tak berat.
   - Scroll portfolio dikunci saat overlay terbuka; tombol TUTUP /
     Esc kembali ke peta akhir.

   v44 (revisi user):
   - LABEL BAB DIHAPUS di semua halaman: label tirai PageFX
     ("03 / selected work" dll.), kicker "bab 03 — kontak" (LetsMake),
     "intermezzo…" (terminal) & "sisipan…" (buku).
   - Jarak lega: "more soon" & tombol arsip github jauh dari baris
     proyek / halaman berikutnya (Works); buku jauh dari slide kontak.
   - ScrollRail (v43) diredesain bersih: titik bulat polos, tanpa
     cincin, label hanya saat hover, transisi lembut (lihat
     ScrollRail.jsx + main.css).
   ========================================================================== */

/* ==========================================================================
   RIWAYAT REVISI SEBELUM v44:

   v43 (revisi user): menu nav "head" → "skills"; kotak sketsa kontak
   membesar memenuhi layar; ScrollRail menggantikan scrollbar native.

   v42 (revisi user): jarak lega about→works; delay 1.25s halaman ular;
   judul & kontak lebih besar; pill navigasi benar-benar di tengah.

   v40 (revisi user):
   - "stickman hanya 1 karakter saja yang terjun payung membawa huruf
     lalu menjatuhkannya — realistis dan menarik" → LetsMake = SATU
     kurir payung: meluncur masuk membawa huruf di kait muatan, melepas
     tepat di atas slot (jatuh gravitasi t² + undakan mendarat), lalu
     ditarik naik — satu per satu huruf hingga judul utuh.
   - "tulisan damn really terlalu mepet batas bawah halaman dan tidak
     ada tombol restart" → MapEnding: band terpusat top 36svh – bottom
     4svh (tak pernah mepet) + TOMBOL RESTART ↻ "restart".

   v39 (revisi user):
   - "redesain halaman kontak, animasi terjun payung stickman tidak
     sesuai" → LetsMake = kru kerja bersih (dorong-kipas-balik-pulang).
   - "damn you really want to know me buat lebih besar dan sesuaikan
     muncul serta tata letaknya" → MapEnding: clamp 42–96px, panah ↓ +
     tiap baris naik dari balik mask (nol blur).
   - "halaman BOOK redesain — foto sesuaikan agar pas + bisa di click
     untuk memperbesar" → BookSection: foto rasio tetap mengarah wajah +
     lightbox (←/→, Esc; lenis dikunci).
   - "halaman lebih ringan tanpa kurangi animasi/element" → Mind/Book:
     blok p-gated + cache DOM (frame idle = nol penulisan DOM), chipW
     di-cache, foto di-recompress; animasi & elemen UTUH.

   v34: SEMUA tirai PageFX hanya #121212 / #ffffff (ritme zebra).
   ========================================================================== */

export default function App() {
  const [opened, setOpened] = useState(false)          // splash sudah terbelah?
  const [detail, setDetail] = useState(null)           // proyek yang dibuka (WorkDetail)
  const [snakeOpen, setSnakeOpen] = useState(false)    // game ular
  const [officeOpen, setOfficeOpen] = useState(false)  // v46: kantor AI 3D (SEE ME NOW)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)

  const showToast = useCallback((msg) => {
    setToast(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 2400)
  }, [])

  return (
    <SmoothProvider ready={opened}>
      <div className="app">
        <Splash onOpened={() => setOpened(true)} />

        <IslandNav visible={opened} />

        {/* v43: rail scroll custom di tepi kanan — scrollbar native
            disembunyikan (lihat ScrollRail.jsx + main.css) */}
        <ScrollRail visible={opened} />

        <main>
          {/* 01 — hero (halaman pertama: pesawat melintas) */}
          <Hero opened={opened} />

          {/* 02 — about (HALAMAN KEDUA) — transisi PITA silang, bukan halaman sendiri.
             v34: pita hitam × putih (dulu biru × oranye) */}
          <PageFX variant="ribbon" color="#121212" colorB="#ffffff">
            <About />
          </PageFX>

          {/* 03 — works: v27 "SELECTED WORK" (redesain ala johnbolster.design).
             v34: tirai hitam (dulu biru). v44: label bab tirai DIHAPUS
             (revisi user: hilangkan teks bab di setiap halaman) */}
          <PageFX variant="lift" color="#121212">
            <Works onOpen={setDetail} />
          </PageFX>

          {/* 04 — road: peta perjalanan panjang. v34: tirai hitam (dulu biru).
              v44: label bab tirai DIHAPUS */}
          <PageFX variant="split" color="#121212">
            <Journey />
          </PageFX>

          {/* 05 — skills. v43 (revisi user): menu nav "head" → "skills".
              v34: tirai PUTIH membuka ke halaman hitam (dulu ungu).
              v44: label bab tirai DIHAPUS */}
          <PageFX variant="blinds" color="#ffffff">
            <Mind onSnakeGame={() => setSnakeOpen(true)} />
          </PageFX>

          {/* 06 — terminal — v27: TANPA tirai; v39: halaman terminal naik
             MENUTUP DI ATAS halaman kepala yang sedang JATUH ke
             belakang/ke bawah (efek cover, lihat .mind zona cover + .term-cover) */}
          <div className="term-cover">
            <TerminalSection onSnakeGame={() => setSnakeOpen(true)} />
          </div>

          {/* 07 — BOOK = HIGHLIGHT (v39). v34: tirai PUTIH.
              Buku foto hidup: tiap halaman 1 foto asli (PAS di halamannya)
              + desk singkat; foto H-P → berwarna disorot; zoom ken-burns
              ikut scroll; KLIK foto → diperbesar (lightbox).
              v41 FIX BUG "halaman kepala muncul di halaman buku": .mind
              punya z-index 1 (untuk zona JATUH) sedangkan .pfs z-auto —
              pada jendela tumpang indah kepala jatuh masih mengecat DI ATAS
              halaman buku. hostClass pfx--book (z-index 2) menaikkan buku
              di atas kepala (z1) & tetap di bawah terminal (z3). */}
          <PageFX hostClass="pfx--book" variant="iris" color="#ffffff">
            <BookSection />
          </PageFX>

          {/* 08 — LET'S MAKE SOMETHING (v39: adegan terjun payung DIHAPUS —
              kru: dorong huruf → berdiri + kipas tangan → berbalik →
              JALAN PULANG keluar layar; panggung selalu bersih) — putih
              polos; kontak + footer naik ke ZONA TENANG tanpa tabrakan;
              ujung section memudar ke hitam */}
          <LetsMake onToast={showToast} />

          {/* 09 — PETA AKHIR (v32: HALAMAN TERAKHIR) — garis digambar
             scroll; begitu garis full, teks "Damn You Really Want To
             Know Me" muncul (v39: LEBIH BESAR, tiap baris naik dari balik
             mask); garis TETAP terlihat; tombol ↗ kembali ke halaman awal.
             v46: tombol SEE ME NOW membuka overlay kantor AI 3D. */}
          <MapEnding onOpenOffice={() => setOfficeOpen(true)} />
        </main>

        {/* --- overlay --- */}
        <AnimatePresence>
          {detail && (
            <Suspense fallback={null}>
              <WorkDetail
                key="wdetail"
                project={detail}
                onClose={() => setDetail(null)}
                onNavigate={setDetail}
              />
            </Suspense>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {snakeOpen && (
            <Suspense fallback={null}>
              <SnakeGame key="snake" onClose={() => setSnakeOpen(false)} />
            </Suspense>
          )}
        </AnimatePresence>

        {/* v46 — overlay KANTOR AI 3D (SEE ME NOW): layar penuh, scroll
            dikunci, ditutup via tombol TUTUP / Esc. Loader internal
            muncul saat chunk 3D (three + R3F + dunia kantor) diunduh. */}
        {officeOpen && (
          <Suspense fallback={null}>
            <OfficeOverlay key="office" onClose={() => setOfficeOpen(false)} />
          </Suspense>
        )}

        <Toast msg={toast} />
      </div>
    </SmoothProvider>
  )
}

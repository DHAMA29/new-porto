// ============================================================
// State presentasi rapat — dibaca oleh tekstur TV (slide) dan
// ditulis oleh Director. Modul terpisah agar tidak ada import
// melingkar antara textures.ts dan sim.ts.
// ============================================================

export const SLIDE_TITLES = [
  'Roadmap Sprint 2026',
  'Target Latensi −30%',
  'Rilis Agent Tools',
  'Benchmark Model',
  'Deploy ke Vercel',
]

export const SLIDE_SECONDS = 7

export const presentation = {
  active: false,
  startAt: 0,   // elapsed clock saat rapat dimulai
  slide: -1,    // slide saat ini (-1 = tidak aktif)
}

// index slide saat ini berdasarkan waktu; -1 saat tidak rapat
export function currentSlide(t: number): number {
  if (!presentation.active) return -1
  const elapsed = Math.max(0, t - presentation.startAt)
  return Math.floor(elapsed / SLIDE_SECONDS) % SLIDE_TITLES.length
}

// ============================================================
// State konsol PS5 — dibaca oleh tekstur TV (layar game) dan
// ditulis oleh Director. Modul terpisah agar tidak ada import
// melingkar antara textures.ts dan sim.ts (pola presentation.ts).
// ============================================================

export const ps5 = {
  active: false,   // true = ada yang sedang main (TV menampilkan game)
  sessionAt: 0,    // elapsed clock saat sesi game dimulai
}

// skor game berjalan (naik saat sesi aktif, tampil di TV)
export function gameScore(t: number): number {
  if (!ps5.active) return 0
  return Math.max(0, Math.floor((t - ps5.sessionAt) * 41.7))
}

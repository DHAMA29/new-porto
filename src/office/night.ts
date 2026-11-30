// Helper siang/malam berbasis WAKTU NYATA dunia (jam komputer user).
// Malam = jam >= 18:00 atau < 06:00 -> lampu menyala.
// Selain itu siang -> lampu mati.
// Transisi dihaluskan; mode bisa dioverride dari HUD (auto/siang/malam).
//
// v8 (optimasi): objek Date & string jam TIDAK dialokasi per frame lagi.
// useFrame memanggil helper ini ratusan kali per detik — sekarang semua
// membaca cache yang hanya diperbarui sekali per detik.

export type LightMode = 'auto' | 'day' | 'night'

let mode: LightMode = 'auto'
let current = 0 // 0 = siang penuh, 1 = malam penuh

export function setLightMode(m: LightMode) {
  mode = m
}

export function getLightMode(): LightMode {
  return mode
}

// ---------- Cache tanggal: satu alokasi Date per detik ----------
let _cached: Date | null = null
let _cachedAt = 0
let _cachedClock = '--:--'

export function cachedNow(): Date {
  const t = performance.now()
  if (!_cached || t - _cachedAt >= 1000) {
    _cached = new Date()
    _cachedAt = t
    const h = _cached.getHours()
    const m = _cached.getMinutes()
    _cachedClock = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  }
  return _cached
}

// String jam untuk HUD — dibuat ulang HANYA sekali per detik (bukan per frame)
export function realClockString(): string {
  cachedNow()
  return _cachedClock
}

// Apakah sekarang malam menurut jam dunia nyata?
// (default membaca cache — bebas alokasi saat dipanggil tiap frame)
export function isRealNight(d: Date = cachedNow()): boolean {
  const h = d.getHours() + d.getMinutes() / 60
  return h >= 18 || h < 6
}

export function updateNight(delta: number): number {
  const desired = mode === 'day' ? 0 : mode === 'night' ? 1 : isRealNight() ? 1 : 0
  const speed = 1 - Math.exp(-2.6 * Math.min(delta, 0.15))
  current += (desired - current) * speed
  return current
}

export function getNight(): number {
  return current
}

export function lerpDayNight(day: number, night: number): number {
  return day + (night - day) * current
}

// ---------- Jam dinding real-time ----------
// (versi alokasi manual, dipakai di luar useFrame)
export function formatRealClock(d: Date = new Date()): string {
  const h = d.getHours()
  const m = d.getMinutes()
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

// sudut jam untuk WallClock 3D (radian, rotasi -z)
export function realClockAngles(d: Date = cachedNow()): { hour: number; min: number } {
  const h = (d.getHours() % 12) + d.getMinutes() / 60
  const m = d.getMinutes() + d.getSeconds() / 60
  return { hour: (h / 12) * Math.PI * 2, min: (m / 60) * Math.PI * 2 }
}

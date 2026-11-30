import * as THREE from 'three'
import { currentSlide, SLIDE_TITLES, SLIDE_SECONDS, presentation } from './presentation'
import { ps5, gameScore } from './ps5'

// ============================================================
// Tekstur kantor AI v6 — layar PC animatif, label nama monokrom,
// karpet, poster, whiteboard, uap kopi, layar game PS5.
// ============================================================

// ---------- PRNG deterministik ----------
export function mulberry(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

// ============================================================
// Layar PC animatif (kode editor / chat / terminal / chart /
// email / slide presentasi). Redraw dipanggil dari ScreenUpdater.
// ============================================================

export type ScreenKind = 'code' | 'chat' | 'terminal' | 'chart' | 'email' | 'slide' | 'game'

const SCREEN_KINDS: ScreenKind[] = ['code', 'chat', 'terminal', 'chart', 'email', 'slide', 'game']

const TOKEN_COLORS = ['#7ee787', '#ffa657', '#d2a8ff', '#79c0ff', '#ff7b72', '#e3b341']
const CHAT_COLORS = ['#8ab4f8', '#81c995', '#fdd663']

const registry = new Map<number, ScreenTexture>()
let nextScreenId = 1

export function registerScreen(s: ScreenTexture): number {
  const id = nextScreenId++
  registry.set(id, s)
  return id
}

export function unregisterScreen(id: number) {
  registry.delete(id)
}

export function cycleScreen(id: number) {
  const s = registry.get(id)
  if (!s) return
  const i = SCREEN_KINDS.indexOf(s.kind)
  s.setKind(SCREEN_KINDS[(i + 1) % SCREEN_KINDS.length])
}

export function updateAllScreens(t: number) {
  registry.forEach((s) => s.update(t))
}

export class ScreenTexture {
  tex: THREE.CanvasTexture
  kind: ScreenKind
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private rng: () => number
  private lines: number[] = []       // jumlah "token" per baris untuk code
  private chatN = 0
  private termLines: string[] = []
  private chartData: number[] = []
  private mailN = 3
  private lastUpdate = -1
  // Skala resolusi fisik canvas → ruang koordinat logis 288×180
  private static readonly S = 512 / 288
  private static readonly LW = 288
  private static readonly LH = 180

  constructor(kind: ScreenKind, seed = 1) {
    const c = document.createElement('canvas')
    // v8-sharp: resolusi FISIK 512×320 (1.78× lebih padat) sementara ruang
    // koordinat LOGIS tetap 288×180 — semua painter tak perlu diubah,
    // setTransform() di draw() yang melakukan penskalaan.
    c.width = 512
    c.height = 320
    this.canvas = c
    this.ctx = c.getContext('2d')!
    this.kind = kind
    this.rng = mulberry(seed * 1013 + 77)
    for (let i = 0; i < 14; i++) this.lines.push(2 + Math.floor(this.rng() * 9))
    this.chartData = Array.from({ length: 40 }, () => 0.3 + this.rng() * 0.55)
    this.termLines = ['$ npm run dev', '', '  ready in 412 ms']
    this.tex = new THREE.CanvasTexture(c)
    this.tex.colorSpace = THREE.SRGBColorSpace
    this.tex.anisotropy = 8
    this.draw(0)
  }

  setKind(k: ScreenKind) {
    this.kind = k
    this.draw(this.lastUpdate < 0 ? 0 : this.lastUpdate)
  }

  update(t: number) {
    if (t - this.lastUpdate < 0.3) return
    this.lastUpdate = t
    this.draw(t)
  }

  // ---------- per-kind painters ----------
  private draw(t: number) {
    const ctx = this.ctx
    // Skala fisik→logis: painter menggambar pada ruang 288×180,
    // output di-render 512×320 (teks & garis otomatis lebih tajam).
    // setTransform bersifat idempotent — aman dipanggil tiap update.
    ctx.setTransform(ScreenTexture.S, 0, 0, ScreenTexture.S, 0, 0)
    const w = ScreenTexture.LW
    const h = ScreenTexture.LH
    ctx.fillStyle = '#0d1117'
    ctx.fillRect(0, 0, w, h)

    // chrome jendela
    ctx.fillStyle = '#161b22'
    ctx.fillRect(0, 0, w, 20)
    const dots = ['#ff5f57', '#febc2e', '#28c840']
    dots.forEach((c, i) => {
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.arc(12 + i * 13, 10, 4, 0, Math.PI * 2)
      ctx.fill()
    })
    ctx.fillStyle = 'rgba(230,237,243,0.55)'
    ctx.font = '9px monospace'
    ctx.fillText(this.kind.toUpperCase() + ' — tim-ai.local', 52, 14)

    switch (this.kind) {
      case 'code': this.drawCode(t, w, h); break
      case 'chat': this.drawChat(t, w, h); break
      case 'terminal': this.drawTerminal(t, w, h); break
      case 'chart': this.drawChart(t, w, h); break
      case 'email': this.drawEmail(t, w, h); break
      case 'slide': this.drawSlide(t, w, h); break
      case 'game': this.drawGame(t, w, h); break
    }
    this.tex.needsUpdate = true
  }

  private drawCode(t: number, w: number, h: number) {
    const ctx = this.ctx
    // sidebar file
    ctx.fillStyle = '#10151c'
    ctx.fillRect(0, 20, 44, h - 20)
    ctx.fillStyle = 'rgba(139,148,158,0.35)'
    for (let i = 0; i < 8; i++) ctx.fillRect(8, 32 + i * 16, 28 - (i % 3) * 6, 5)
    // nomor baris + kode token
    const tick = Math.floor(t / 0.5)
    for (let i = 0; i < 10; i++) {
      const y = 34 + i * 14
      ctx.fillStyle = 'rgba(139,148,158,0.4)'
      ctx.font = '8px monospace'
      ctx.fillText(String(12 + ((tick + i) % 60)), 6, y + 7)
      const tokens = 2 + ((this.lines[i] + tick) % 7)
      let x = 52 + (i % 3) * 10
      for (let k = 0; k < tokens; k++) {
        const wd = 12 + Math.floor(this.rng() * 26)
        ctx.fillStyle = TOKEN_COLORS[(i * 3 + k) % TOKEN_COLORS.length]
        ctx.globalAlpha = 0.85
        ctx.fillRect(x, y, Math.min(wd, w - x - 8), 6)
        ctx.globalAlpha = 1
        x += wd + 7
        if (x > w - 30) break
      }
    }
    // kursor berkedip
    if (Math.floor(t * 2.2) % 2 === 0) {
      ctx.fillStyle = '#e6edf3'
      ctx.fillRect(58, 34 + 9 * 14, 6, 10)
    }
    // status bar
    ctx.fillStyle = '#1f6feb'
    ctx.fillRect(0, h - 14, w, 14)
    ctx.fillStyle = '#e6edf3'
    ctx.font = '8px monospace'
    ctx.fillText('main.tsx  •  TypeScript  •  Ln ' + (12 + (Math.floor(t / 0.5) % 60)), 8, h - 4)
  }

  private drawChat(t: number, w: number, h: number) {
    const ctx = this.ctx
    ctx.fillStyle = '#111318'
    ctx.fillRect(0, 20, w, h - 20)
    // header percakapan
    ctx.fillStyle = '#1a1f27'
    ctx.fillRect(0, 20, w, 22)
    ctx.fillStyle = '#e6edf3'
    ctx.font = 'bold 10px sans-serif'
    ctx.fillText('AI Assistant', 12, 35)
    ctx.fillStyle = '#4dab6d'
    ctx.beginPath()
    ctx.arc(w - 16, 31, 4, 0, Math.PI * 2)
    ctx.fill()

    const n = 3 + Math.floor(t / 2.6) % 3
    let y = 54
    for (let i = 0; i < n; i++) {
      const mine = i % 2 === 0
      const bw = 90 + Math.floor(this.rng() * 90)
      const bh = 24
      const bx = mine ? w - bw - 12 : 12
      ctx.fillStyle = mine ? '#2b6cb0' : '#232a33'
      roundRect(ctx, bx, y, bw, bh, 8)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.75)'
      for (let l = 0; l < 2; l++) ctx.fillRect(bx + 10, y + 7 + l * 7, bw - 22 - l * 14, 4)
      y += bh + 8
    }
    // indikator mengetik
    if (Math.floor(t * 1.6) % 2 === 0) {
      ctx.fillStyle = '#232a33'
      roundRect(ctx, 12, y, 44, 20, 8)
      ctx.fill()
      ctx.fillStyle = '#8a94a3'
      for (let d = 0; d < 3; d++) {
        ctx.beginPath()
        ctx.arc(24 + d * 10, y + 10, 2.4, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  private drawTerminal(t: number, w: number, h: number) {
    const ctx = this.ctx
    ctx.fillStyle = '#0a0d10'
    ctx.fillRect(0, 20, w, h - 20)
    ctx.font = '9px monospace'
    const out = [
      ['$ bun run dev', '#7ee787'],
      ['$ ready 412 ms', '#8a94a3'],
      ['  → local: 3000', '#79c0ff'],
      ['$ bun test', '#7ee787'],
      ['  42 pass  0 fail', '#8a94a3'],
      ['$ git push origin main', '#7ee787'],
      ['  → deployed', '#e3b341'],
      ['$ tail -f logs', '#7ee787'],
    ]
    const tick = Math.floor(t / 1.4)
    const lines = out.length
    for (let i = 0; i < Math.min(9, lines); i++) {
      const [txt, col] = out[(tick + i) % lines]
      ctx.fillStyle = col
      ctx.fillText('> ' + txt, 10, 40 + i * 15)
    }
    if (Math.floor(t * 2.4) % 2 === 0) {
      ctx.fillStyle = '#7ee787'
      ctx.fillRect(12, 40 + 8 * 15 - 7, 6, 10)
    }
  }

  // ---------- TV PS5: dashboard saat idle, game balap saat ada pemain ----------
  private drawGame(t: number, w: number, h: number) {
    const ctx = this.ctx
    if (!ps5.active) {
      // dashboard PS5 — gelap elegan, kartu game
      const g = ctx.createLinearGradient(0, 20, 0, h)
      g.addColorStop(0, '#101722')
      g.addColorStop(1, '#0a0f16')
      ctx.fillStyle = g
      ctx.fillRect(0, 20, w, h - 20)
      ctx.fillStyle = '#e6edf3'
      ctx.font = 'bold 13px sans-serif'
      ctx.fillText('Game Home', 14, 40)
      ctx.fillStyle = 'rgba(230,237,243,0.35)'
      ctx.font = '8px sans-serif'
      ctx.fillText('Pilih kartu untuk mulai bermain', 14, 52)
      const cards = ['#2b6cb0', '#8250df', '#1a7f64', '#b3593a']
      cards.forEach((col, i) => {
        const cy = 62 + (i % 2) * 52
        const cx = 14 + (i % 3) * 86
        ctx.fillStyle = col
        roundRect(ctx, cx, cy, 78, 46, 7)
        ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,0.18)'
        ctx.beginPath()
        ctx.arc(cx + 62, cy + 12, 9, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = 'rgba(0,0,0,0.28)'
        ctx.fillRect(cx, cy + 34, 78, 12)
        ctx.fillStyle = 'rgba(255,255,255,0.7)'
        ctx.font = '7px sans-serif'
        ctx.fillText(['Tur Neo Drift', 'Space Farm', 'Rally Kart'][i] ?? 'Puzzle Quest', cx + 6, cy + 43)
      })
      return
    }

    // game balap — jalan, garis, mobil pemain, skor
    const sky = ctx.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#1d2b53')
    sky.addColorStop(0.55, '#e2574c')
    sky.addColorStop(0.75, '#f2a65a')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, h)
    // matahari
    ctx.fillStyle = '#ffd98a'
    ctx.beginPath()
    ctx.arc(w * 0.72, 62, 18, 0, Math.PI * 2)
    ctx.fill()
    // jalan horizontal perspektif
    ctx.fillStyle = '#3a4150'
    ctx.fillRect(0, 96, w, h - 96)
    ctx.strokeStyle = '#f2f2ef'
    ctx.lineWidth = 2
    ctx.setLineDash([16, 12])
    ctx.lineDashOffset = -((t * 130) % 28)
    ctx.beginPath()
    ctx.moveTo(0, 118)
    ctx.lineTo(w, 118)
    ctx.stroke()
    ctx.setLineDash([])
    // pinggir jalan
    ctx.fillStyle = '#e6edf3'
    for (let i = 0; i < 6; i++) {
      const px = ((i * 64 + (t * 90) % 64) % (w + 32)) - 16
      ctx.fillRect(px, 100, 14, 3)
    }
    // mobil pemain (sedikit goyang)
    const carX = w / 2 - 22 + Math.sin(t * 3.1) * 7
    ctx.fillStyle = '#2e90fa'
    roundRect(ctx, carX, h - 38, 44, 20, 6)
    ctx.fill()
    ctx.fillStyle = '#10151c'
    roundRect(ctx, carX + 9, h - 33, 26, 9, 3)
    ctx.fill()
    ctx.fillStyle = '#1a1f2c'
    ctx.fillRect(carX + 4, h - 20, 9, 6)
    ctx.fillRect(carX + 31, h - 20, 9, 6)
    // lawan lewat
    const oppX = ((t * 170) % (w + 120)) - 60
    ctx.fillStyle = '#e2574c'
    roundRect(ctx, w - oppX - 20, 150, 40, 18, 5)
    ctx.fill()
    // HUD skor
    ctx.fillStyle = 'rgba(10,13,18,0.72)'
    roundRect(ctx, 10, 12, 120, 26, 6)
    ctx.fill()
    ctx.fillStyle = '#e6edf3'
    ctx.font = 'bold 13px monospace'
    ctx.fillText(`SKOR ${gameScore(t)}`, 18, 30)
    ctx.fillStyle = '#6bd4a8'
    ctx.font = 'bold 10px monospace'
    ctx.fillText('RACING NEO', w - 96, 30)
  }

  private drawChart(t: number, w: number, h: number) {
    const ctx = this.ctx
    ctx.fillStyle = '#0f1420'
    ctx.fillRect(0, 20, w, h - 20)
    // KPI cards
    const kpis = [['TOKENS/s', '48.2K'], ['P95', '312ms'], ['UPTIME', '99.9%']]
    kpis.forEach((k, i) => {
      const bx = 10 + i * 92
      ctx.fillStyle = '#171d2c'
      roundRect(ctx, bx, 30, 84, 40, 6)
      ctx.fill()
      ctx.fillStyle = 'rgba(200,210,225,0.5)'
      ctx.font = '7px sans-serif'
      ctx.fillText(k[0], bx + 8, 44)
      ctx.fillStyle = '#e6edf3'
      ctx.font = 'bold 13px monospace'
      ctx.fillText(k[1], bx + 8, 60)
    })
    // grafik garis bergerak
    const shift = Math.floor(t * 3)
    ctx.strokeStyle = '#39d353'
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let i = 0; i < 38; i++) {
      const v = this.chartData[(i + shift) % this.chartData.length]
      const x = 10 + i * 7
      const y = 120 - v * 55
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
    ctx.strokeStyle = 'rgba(140,150,170,0.25)'
    ctx.lineWidth = 1
    for (let gy = 0; gy < 4; gy++) {
      const y = 70 + gy * 25
      ctx.beginPath()
      ctx.moveTo(10, y)
      ctx.lineTo(w - 10, y)
      ctx.stroke()
    }
    ctx.fillStyle = 'rgba(200,210,225,0.5)'
    ctx.font = '7px monospace'
    ctx.fillText('throughput — realtime', 12, h - 8)
  }

  private drawEmail(t: number, w: number, h: number) {
    const ctx = this.ctx
    ctx.fillStyle = '#10141b'
    ctx.fillRect(0, 20, w, h - 20)
    const mails = [
      ['dhama', 'Review roadmap Q1', '#fdd663'],
      ['vercel', 'Deploy sukses ✦', '#28c840'],
      ['ci-bot', 'Build #231 passed', '#28c840'],
      ['z.ai', 'Hasil eksperimen RLHF', '#8ab4f8'],
      ['claude', 'PR: refactor agent', '#ff7b72'],
      ['design', 'Mockup dashboard v3', '#d2a8ff'],
    ]
    const n = 3 + (Math.floor(t / 3) % 3)
    for (let i = 0; i < n; i++) {
      const y = 32 + i * 24
      if (i === 0) {
        ctx.fillStyle = 'rgba(59,130,246,0.12)'
        ctx.fillRect(6, y - 10, w - 12, 22)
      }
      ctx.fillStyle = mails[i % mails.length][2]
      ctx.beginPath()
      ctx.arc(16, y, 5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#e6edf3'
      ctx.font = 'bold 9px sans-serif'
      ctx.fillText(mails[i % mails.length][0], 28, y - 1)
      ctx.fillStyle = 'rgba(200,210,225,0.55)'
      ctx.font = '8px sans-serif'
      ctx.fillText(mails[i % mails.length][1], 28, y + 8)
    }
  }

  private drawSlide(t: number, w: number, h: number) {
    const idx = currentSlide(t)
    if (idx < 0) {
      // layar lobby — menunggu rapat dimulai
      const ctx = this.ctx
      ctx.fillStyle = '#0d1424'
      ctx.fillRect(0, 20, w, h - 20)
      ctx.fillStyle = 'rgba(46,144,250,0.14)'
      ctx.beginPath(); ctx.arc(w / 2, h / 2 + 4, 56, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#e6edf3'
      ctx.textAlign = 'center'
      ctx.font = 'bold 20px sans-serif'
      ctx.fillText('AI OFFICE', w / 2, h / 2 - 4)
      ctx.fillStyle = 'rgba(230,237,243,0.55)'
      ctx.font = '9px sans-serif'
      ctx.fillText('Menunggu rapat dimulai...', w / 2, h / 2 + 16)
      ctx.textAlign = 'left'
      // titik berkedip
      if (Math.floor(t * 1.4) % 2 === 0) {
        ctx.fillStyle = '#2e90fa'
        ctx.beginPath(); ctx.arc(w / 2, h - 30, 3.5, 0, Math.PI * 2); ctx.fill()
      }
      return
    }

    const ctx = this.ctx
    ctx.fillStyle = '#101828'
    ctx.fillRect(0, 20, w, h - 20)
    // aksen garis + nomor slide
    ctx.fillStyle = '#2e90fa'
    ctx.fillRect(16, 34, 46, 4)
    ctx.fillStyle = 'rgba(230,237,243,0.4)'
    ctx.font = '10px monospace'
    ctx.fillText(`${idx + 1} / ${SLIDE_TITLES.length}`, w - 56, 44)

    // judul slide
    ctx.fillStyle = '#e6edf3'
    ctx.font = 'bold 17px sans-serif'
    ctx.fillText(SLIDE_TITLES[idx], 16, 62)

    if (idx === 0) {
      // agenda
      const items = ['Review sprint lalu', 'Roadmap bulan depan', 'Benchmark & riset', 'Rencana deploy']
      ctx.font = '10px sans-serif'
      items.forEach((s, i) => {
        const y = 90 + i * 20
        ctx.fillStyle = '#2e90fa'
        ctx.beginPath(); ctx.arc(24, y - 3, 3, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = 'rgba(230,237,243,0.85)'
        ctx.fillText(s, 36, y)
      })
    } else if (idx === 1) {
      // angka besar target
      ctx.fillStyle = 'rgba(230,237,243,0.5)'
      ctx.font = '10px sans-serif'
      ctx.fillText('Rata-rata latency inference', 16, 88)
      ctx.fillStyle = '#e6edf3'
      ctx.font = 'bold 30px monospace'
      ctx.fillText('−30%', 16, 122)
      ctx.fillStyle = 'rgba(230,237,243,0.55)'
      ctx.font = '9px sans-serif'
      ctx.fillText('412ms → 288ms (P95)', 16, 140)
      // mini bar
      ctx.fillStyle = '#2e90fa'
      ctx.fillRect(16, 150, (w - 32) * 0.55, 6)
      ctx.fillStyle = 'rgba(255,255,255,0.12)'
      ctx.fillRect(16 + (w - 32) * 0.55, 150, (w - 32) * 0.45, 6)
    } else if (idx === 2) {
      // bullets fitur
      const items = ['Tool calling v2', 'Streaming respons', 'Memory agent', 'Multi-model router']
      ctx.font = '10px sans-serif'
      items.forEach((s, i) => {
        const y = 90 + i * 20
        ctx.strokeStyle = '#2e90fa'
        ctx.lineWidth = 1.5
        ctx.strokeRect(18, y - 9, 10, 10)
        ctx.fillStyle = 'rgba(230,237,243,0.85)'
        ctx.fillText(s, 36, y)
      })
    } else if (idx === 3) {
      // bar chart benchmark
      const bars = [0.62, 0.78, 0.55, 0.86, 0.7]
      const colors = ['#2e90fa', '#6bd4a8', '#f5b04c', '#e26b6b', '#a78bfa']
      const base = 152
      bars.forEach((v, i) => {
        const bh = v * 66
        ctx.fillStyle = colors[i]
        ctx.fillRect(28 + i * 40, base - bh, 22, bh)
      })
      ctx.strokeStyle = 'rgba(230,237,243,0.3)'
      ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(20, base); ctx.lineTo(w - 20, base); ctx.stroke()
      ctx.fillStyle = 'rgba(230,237,243,0.5)'
      ctx.font = '8px monospace'
      ctx.fillText('GLM   Claude  GPT   Gemini  Llama', 24, 164)
    } else {
      // checklist deploy
      const items = [['Build produksi', true], ['Preview Vercel', true], ['Domain live', false], ['Monitoring', false]] as [string, boolean][]
      ctx.font = '10px sans-serif'
      items.forEach(([s, done], i) => {
        const y = 90 + i * 20
        ctx.strokeStyle = done ? '#3cd67f' : 'rgba(230,237,243,0.4)'
        ctx.lineWidth = 1.5
        ctx.strokeRect(18, y - 9, 10, 10)
        if (done) {
          ctx.beginPath()
          ctx.moveTo(20, y - 4); ctx.lineTo(23, y - 1); ctx.lineTo(27, y - 8)
          ctx.stroke()
        }
        ctx.fillStyle = done ? 'rgba(230,237,243,0.85)' : 'rgba(230,237,243,0.45)'
        ctx.fillText(s, 36, y)
      })
    }

    // progress slide
    const elapsed = presentation.active ? Math.max(0, t - presentation.startAt) : 0
    const p = (elapsed % SLIDE_SECONDS) / SLIDE_SECONDS
    ctx.fillStyle = 'rgba(255,255,255,0.12)'
    ctx.fillRect(16, h - 16, w - 32, 5)
    ctx.fillStyle = '#2e90fa'
    ctx.fillRect(16, h - 16, (w - 32) * p, 5)
  }
}

// ============================================================
// Label nama di atas kepala — pill gelap clean & rapih
// (teks putih, titik status kecil — gaya gambar referensi)
// ============================================================
export function makeNameLabelTexture(name: string, isManager: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 448
  c.height = 112
  const ctx = c.getContext('2d')!

  const font = '600 44px -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
  ctx.font = font
  const nameW = ctx.measureText(name).width

  let subW = 0
  let sub = ''
  if (isManager) {
    sub = 'MANAGER'
    ctx.font = '500 22px -apple-system, "Segoe UI", Roboto, Arial, sans-serif'
    subW = ctx.measureText(sub).width
  }

  const dotGap = 26
  const dotW = dotGap + 12
  const gap = 18
  const padX = 26
  const innerW = nameW + (isManager ? gap + subW + gap : 0) + dotW
  const w = innerW + padX * 2
  const x0 = (448 - w) / 2

  // pill gelap rapi dengan border tipis netral (gaya gambar referensi)
  roundRect(ctx, x0, 12, w, 88, 44)
  ctx.fillStyle = 'rgba(17,19,23,0.78)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.26)'
  ctx.lineWidth = 2.5
  ctx.stroke()

  // nama — putih bersih
  ctx.font = font
  ctx.fillStyle = '#ffffff'
  ctx.textBaseline = 'middle'
  ctx.fillText(name, x0 + padX, 58)

  // sub-label MANAGER — abu terang monokrom
  let afterNameX = x0 + padX + nameW
  if (isManager) {
    const lx = afterNameX + gap
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(lx - gap / 2, 36)
    ctx.lineTo(lx - gap / 2, 80)
    ctx.stroke()
    ctx.font = '500 22px -apple-system, "Segoe UI", Roboto, Arial, sans-serif'
    ctx.fillStyle = 'rgba(255,255,255,0.62)'
    ctx.fillText(sub, lx, 58)
    afterNameX = lx + subW + gap
  }

  // titik status kecil hangat (aksen gaya referensi, tetap minimalis)
  const dotX = afterNameX + dotGap
  ctx.beginPath()
  ctx.arc(dotX, 56, 6.5, 0, Math.PI * 2)
  ctx.fillStyle = '#e8a33d'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'
  ctx.lineWidth = 2
  ctx.stroke()

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// ---------- Nameplate di meja — monokrom ----------
export function makeNameplateTexture(name: string, role: string): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 64
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#1b1e25'
  ctx.fillRect(0, 0, 256, 64)
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'
  ctx.lineWidth = 2
  ctx.strokeRect(3, 3, 250, 58)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 24px -apple-system, "Segoe UI", Arial, sans-serif'
  ctx.textBaseline = 'middle'
  ctx.fillText(name, 14, 24)
  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.font = '13px -apple-system, "Segoe UI", Arial, sans-serif'
  ctx.fillText(role, 14, 46)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// ---------- Speech bubble — putih bersih, clean ----------
export function makeBubbleTexture(text: string): { tex: THREE.CanvasTexture; lines: number } {
  const w = 448
  const h = 200
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!

  ctx.font = '26px -apple-system, "Segoe UI", Arial, sans-serif'
  const maxWidth = 370
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  const n = Math.min(lines.length, 3)

  const pad = 20
  const lineH = 32
  const bh = n * lineH + pad * 2
  const bw = Math.min(
    w - 24,
    Math.max(150, Math.ceil(Math.max(...lines.map((l) => ctx.measureText(l).width))) + pad * 2)
  )
  const bx = 16
  const by = h - bh - 26

  roundRect(ctx, bx, by, bw, bh, 18)
  ctx.fillStyle = 'rgba(250,250,252,0.96)'
  ctx.fill()
  // ekor
  ctx.beginPath()
  ctx.moveTo(bx + 40, by + bh - 1)
  ctx.lineTo(bx + 20, h - 6)
  ctx.lineTo(bx + 74, by + bh - 1)
  ctx.closePath()
  ctx.fillStyle = 'rgba(250,250,252,0.96)'
  ctx.fill()

  ctx.fillStyle = '#20242c'
  ctx.font = '26px -apple-system, "Segoe UI", Arial, sans-serif'
  ctx.textBaseline = 'middle'
  lines.slice(0, 3).forEach((l, i) => {
    ctx.fillText(l, bx + pad, by + pad + 10 + i * lineH)
  })

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return { tex, lines: n }
}

// ---------- Lantai kayu krem terang (gaya gambar referensi) ----------
export function makeFloorTexture(): THREE.CanvasTexture {
  const w = 512
  const h = 512
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#ecd9b4'
  ctx.fillRect(0, 0, w, h)
  const rng = mulberry(42)
  const rows = 8
  for (let i = 0; i < rows; i++) {
    const y = (i * h) / rows
    const shade = 226 + Math.floor(rng() * 18)
    ctx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.9)}, ${Math.floor(shade * 0.74)})`
    ctx.fillRect(0, y, w, h / rows - 2)
    ctx.strokeStyle = 'rgba(150,110,60,0.16)'
    ctx.lineWidth = 1.4
    for (let k = 0; k < 4; k++) {
      const yy = y + 6 + rng() * (h / rows - 12)
      ctx.beginPath()
      ctx.moveTo(0, yy)
      ctx.bezierCurveTo(w * 0.3, yy + rng() * 6 - 3, w * 0.6, yy + rng() * 6 - 3, w, yy)
      ctx.stroke()
    }
    const sx = rng() * w
    ctx.fillStyle = 'rgba(140,100,55,0.28)'
    ctx.fillRect(sx, y, 2, h / rows - 2)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(6, 4.6)
  tex.anisotropy = 8
  return tex
}

// ---------- Karpet area (ruang rapat / kantor manager) ----------
export function makeCarpetTexture(base: string, seed = 7): THREE.CanvasTexture {
  const w = 256
  const h = 256
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)
  const rng = mulberry(seed)
  for (let i = 0; i < 2400; i++) {
    const a = 0.05 + rng() * 0.09
    ctx.fillStyle = rng() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`
    ctx.fillRect(rng() * w, rng() * h, 2, 2)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3, 2)
  tex.anisotropy = 8
  return tex
}

// ---------- Poster ----------
export function makePosterTexture(title: string, colorA: string, colorB: string): THREE.CanvasTexture {
  const w = 256
  const h = 340
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  const grad = ctx.createLinearGradient(0, 0, w, h)
  grad.addColorStop(0, colorA)
  grad.addColorStop(1, colorB)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = 'rgba(255,255,255,0.18)'
  ctx.beginPath(); ctx.arc(200, 70, 80, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(50, 280, 60, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 50px Arial'
  ctx.fillText(title, 24, 150)
  ctx.font = '20px Arial'
  ctx.fillText('BUILD THE FUTURE', 24, 190)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// ---------- Pita logo dinding (panel branding, monokrom elegan) ----------
export function makeLogoBandTexture(text: string): THREE.CanvasTexture {
  const w = 1024
  const h = 96
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  ctx.clearRect(0, 0, w, h)

  ctx.fillStyle = '#33383f'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 54px Arial'
  ctx.fillText(text, w / 2, h / 2 - 2)

  // garis aksen kiri & kanan
  ctx.strokeStyle = 'rgba(51,56,63,0.55)'
  ctx.lineWidth = 3
  const mid = w / 2
  const half = ctx.measureText(text).width / 2
  ctx.beginPath(); ctx.moveTo(40, h / 2); ctx.lineTo(mid - half - 28, h / 2); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(mid + half + 28, h / 2); ctx.lineTo(w - 40, h / 2); ctx.stroke()

  // titik kecil di ujung garis
  ctx.fillStyle = 'rgba(51,56,63,0.75)'
  ctx.beginPath(); ctx.arc(40, h / 2, 5, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(w - 40, h / 2, 5, 0, Math.PI * 2); ctx.fill()

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

// ---------- Whiteboard ----------
export function makeWhiteboardTexture(): THREE.CanvasTexture {
  const w = 512
  const h = 384
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!

  ctx.fillStyle = '#f6f5f1'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = 'rgba(0,0,0,0.04)'
  ctx.lineWidth = 1
  for (let x = 0; x < w; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke()
  }
  for (let y = 0; y < h; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke()
  }
  ctx.fillStyle = '#23303f'
  ctx.font = 'bold 44px Arial'
  ctx.fillText('ROADMAP AI', 36, 62)
  ctx.fillStyle = '#e2574c'
  ctx.font = 'bold 30px Arial'
  ctx.fillText('Sprint 2026', 36, 100)
  const items = ['Rapat harian', 'Deploy ke Vercel', 'Latihan model']
  ctx.font = '26px Arial'
  items.forEach((t, i) => {
    const y = 150 + i * 40
    ctx.strokeStyle = '#23303f'
    ctx.lineWidth = 3
    ctx.strokeRect(38, y - 20, 22, 22)
    ctx.fillStyle = '#23303f'
    ctx.fillText(t, 72, y)
    if (i < 2) {
      ctx.strokeStyle = '#2f9e6e'
      ctx.beginPath()
      ctx.moveTo(41, y - 10); ctx.lineTo(48, y - 3); ctx.lineTo(60, y - 19)
      ctx.stroke()
    }
  })
  const bx = 320
  const base = 340
  const bars = [60, 95, 80, 130, 110]
  const colors = ['#e8825c', '#2f9e6e', '#e2b23c', '#9b6fe0', '#4aa5d8']
  bars.forEach((bhh, i) => {
    ctx.fillStyle = colors[i]
    ctx.fillRect(bx + i * 32, base - bhh, 22, bhh)
  })
  ctx.strokeStyle = '#23303f'
  ctx.lineWidth = 3
  ctx.beginPath(); ctx.moveTo(bx - 8, base); ctx.lineTo(bx + 5 * 32, base); ctx.stroke()
  ctx.strokeStyle = '#e2574c'
  ctx.lineWidth = 4
  ctx.beginPath(); ctx.ellipse(250, 82, 130, 34, -0.08, 0, Math.PI * 2); ctx.stroke()

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// ---------- Tekstur "Zzz" (kucing tidur) ----------
export function makeZzzTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const ctx = c.getContext('2d')!
  ctx.clearRect(0, 0, 128, 128)
  ctx.fillStyle = 'rgba(240,242,246,0.9)'
  ctx.font = 'italic bold 44px Georgia, serif'
  ctx.fillText('z', 8, 96)
  ctx.font = 'italic bold 34px Georgia, serif'
  ctx.fillText('z', 52, 62)
  ctx.font = 'italic bold 26px Georgia, serif'
  ctx.fillText('z', 88, 34)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// ---------- Tekstur uap (untuk mesin kopi) ----------
export function makeSteamTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30)
  g.addColorStop(0, 'rgba(255,255,255,0.55)')
  g.addColorStop(0.6, 'rgba(255,255,255,0.22)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

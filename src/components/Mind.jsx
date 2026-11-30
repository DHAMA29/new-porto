import React, { useEffect, useRef } from 'react'
import { SKILLS } from '../data/content.js'
import WaveDivider from './WaveDivider.jsx'
import { useSmooth } from '../hooks/SmoothScroll.jsx'

/* ==========================================================================
   MIND v42 — "what's inside my head?"
   - v42 (revisi user: "setelah animasi selesai dan users scroll ke next
     halaman ada delay 1-1,5 detik"): GERBANG DELAY — tepat setelah
     animasi ular selesai (p≥0.72, ular keluar p≤0.68) dan user menggulir
     menuju halaman berikutnya, gulir DITAHAN 1.25 detik (lenis.stop →
     timeout → lenis.start) — sekali per lintasan, re-arm saat menggulir
     balik (p<0.62). Selama tertahan scene tetap hidup (ular bergoyang).
   - v39 (revisi user: "ketika animasi habis jangan langsung ke halaman
     selanjutnya walau di-scroll — buat agak tertahan dengan cara animasi
     JATUH halaman tersebut ke bawah/ke belakang dan halaman selanjutnya
     DI ATAS halaman tersebut"):
     * Setelah ular selesai (±0.68) scene DITAHAN penuh warna sampai 0.86.
     * Memucat 0.86–0.92, panel terang 0.90–0.96 (lebih cepat siap).
     * Zona COVER DIPANJANG 120vh → 150vh: halaman kepala kini JATUH ke
       belakang + ke bawah (rotateX −30° + translateY 9vh, gravitasi
       ease-in kuadrat, memudar di ujung) sementara halaman TERMINAL
       naik menutup DI ATASNYA (z lebih tinggi) — bukan lagi sekadar
       "terangkat sedikit".
     * Gulir BERAT (wheel ×0.55) bertahan SAMPAI JATUH SELESAI (cover=1)
       — halaman benar-benar terasa TERTAHAN sebelum menyerah.
     * v39 perf: blok p-gated (viewBox, filter, panel, kubah…) hanya
       ditulis saat p/cover berubah; ular rebuild hanya saat bergerak /
       lidah menjulur / tiap frame ke-3 (sway & napas tetap hidup).
   - v38: hold panjang setelah animasi ular selesai; gray/blur ditunda.
   - v32 (revisi user: "svg kepala sering bug kelebihan scroll" + "ketika
     memucat/blur, tulisan di kepala ular jangan hilang"):
     dinding scroll dihapus, zona mati dipendekkan, chip tetap berwarna.
   ========================================================================== */

/* PRNG deterministik (mulberry32) — acak tapi stabil antar render */
const mulberry32 = (seed) => () => {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const VBW = 1000
const VBH = 780
/* tiga "shot" kamera: badan penuh → close-up kepala → lebar (kabel) */
const VB_START = { x: 130, y: -10, w: 740, h: 820 }
/* v26: close-up dipusatkan di kepala bentuk awal (pusat ~500,300) */
const VB_ZOOM = { x: 300, y: 100, w: 400, h: 400 }
const VB_END = { x: 30, y: -80, w: 940, h: 590 }

const OX = 500 // pangkal ular: rongga di puncak kepala (bentuk awal)
const OY = 272
const N = 26 // sampel per ular

/* jangkar tiap ular (fraksi dari VB_END) — v27: DITURUNKAN & DIJARAKKAN
   agar kepala ular tidak menumpuk di tepi atas layar (revisi:
   "terlalu ke atas dan bertabrakan") */
const ANCH = [
  [0.055, 0.33], // Python        → kiri, menengah
  [0.925, 0.31], // Dart          → kanan, menengah
  [0.19, 0.165], // JavaScript    → atas kiri (diturunkan)
  [0.8, 0.185],  // Flutter       → atas kanan (diturunkan)
  [0.03, 0.52],  // HTML & CSS    → kiri, menggantung
  [0.97, 0.5],   // PHP & Laravel → kanan, menggantung
  [0.36, 0.15],  // Git & GitHub  → atas tengah-kiri
  [0.64, 0.17],  // MikroTik      → atas tengah-kanan
  [0.5, 0.22]    // Keep Learning → puncak tengah (bintang)
]

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smooth = (t) => t * t * (3 - 2 * t)
const lerp = (a, b, t) => a + (b - a) * t

/* ---- v32: zona GULIR BERAT — lebih lembut, tanpa dinding/teleport ---- */

/* ---- v45 (revisi user: "ubah logo disamping tulisan python dan lainnya
   menjadi logo asli") — LOGO ASLI: ikon chip kini logo RESMI tiap
   teknologi, path SVG resmi + warna brand asli, FLAT tanpa gradasi
   (sesuai aturan desain situs). Python = ular dua-warna resmi
   (#306998 / #FFD43B). Chip teknologi ganda (HTML & CSS, PHP & Laravel,
   Git & GitHub) memakai pasangan logo berdampingan (.mc-pair). ---- */
const LOGOS = {
  Python: (
    <svg className="mc-logo mc-logo--py" viewBox="0 0 128 128" aria-hidden="true">
      <path fill="#306998" transform="translate(0 10.26)" d="M63.391 1.988c-4.222.02-8.252.379-11.8 1.007-10.45 1.846-12.346 5.71-12.346 12.837v9.411h24.693v3.137H29.977c-7.176 0-13.46 4.313-15.426 12.521-2.268 9.405-2.368 15.275 0 25.096 1.755 7.311 5.947 12.519 13.124 12.519h8.491V67.234c0-8.151 7.051-15.34 15.426-15.34h24.665c6.866 0 12.346-5.654 12.346-12.548V15.833c0-6.693-5.646-11.72-12.346-12.837-4.244-.706-8.645-1.027-12.866-1.008zM50.037 9.557c2.55 0 4.634 2.117 4.634 4.721 0 2.593-2.083 4.69-4.634 4.69-2.56 0-4.633-2.097-4.633-4.69-.001-2.604 2.073-4.721 4.633-4.721z" />
      <path fill="#FFD43B" transform="translate(0 10.26)" d="M91.682 28.38v10.966c0 8.5-7.208 15.655-15.426 15.655H51.591c-6.756 0-12.346 5.783-12.346 12.549v23.515c0 6.691 5.818 10.628 12.346 12.547 7.816 2.297 15.312 2.713 24.665 0 6.216-1.801 12.346-5.423 12.346-12.547v-9.412H63.938v-3.138h37.012c7.176 0 9.852-5.005 12.348-12.519 2.578-7.735 2.467-15.174 0-25.096-1.774-7.145-5.161-12.521-12.348-12.521h-9.268zM77.809 87.927c2.561 0 4.634 2.097 4.634 4.692 0 2.602-2.074 4.719-4.634 4.719-2.55 0-4.633-2.117-4.633-4.719 0-2.595 2.083-4.692 4.633-4.692z" />
    </svg>
  ),
  Dart: (
    <svg className="mc-logo" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#0175C2" d="M4.105 4.105S9.158 1.58 11.684.316a3.079 3.079 0 0 1 1.481-.315c.766.047 1.677.788 1.677.788L24 9.948v9.789h-4.263V24H9.789l-9-9C.303 14.5 0 13.795 0 13.105c0-.319.18-.818.316-1.105l3.789-7.895zm.679.679v11.787c.002.543.021 1.024.498 1.508L10.204 23h8.533v-4.263L4.784 4.784zm12.055-.678c-.899-.896-1.809-1.78-2.74-2.643-.302-.267-.567-.468-1.07-.462-.37.014-.87.195-.87.195L6.341 4.105l10.498.001z" />
    </svg>
  ),
  JavaScript: (
    <svg className="mc-logo" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#F7DF1E" d="M0 0h24v24H0V0zm22.034 18.276c-.175-1.095-.888-2.015-3.003-2.873-.736-.345-1.554-.585-1.797-1.14-.091-.33-.105-.51-.046-.705.15-.646.915-.84 1.515-.66.39.12.75.42.976.9 1.034-.676 1.034-.676 1.755-1.125-.27-.42-.404-.601-.586-.78-.63-.705-1.469-1.065-2.834-1.034l-.705.089c-.676.165-1.32.525-1.71 1.005-1.14 1.291-.811 3.541.569 4.471 1.365 1.02 3.361 1.244 3.616 2.205.24 1.17-.87 1.545-1.966 1.41-.811-.18-1.26-.586-1.755-1.336l-1.83 1.051c.21.48.45.689.81 1.109 1.74 1.756 6.09 1.666 6.871-1.004.029-.09.24-.705.074-1.65l.046.067zm-8.983-7.245h-2.248c0 1.938-.009 3.864-.009 5.805 0 1.232.063 2.363-.138 2.711-.33.689-1.18.601-1.566.48-.396-.196-.597-.466-.83-.855-.063-.105-.11-.196-.127-.196l-1.825 1.125c.305.63.75 1.172 1.324 1.517.855.51 2.004.675 3.207.405.783-.226 1.458-.691 1.811-1.411.51-.93.402-2.07.397-3.346.012-2.054 0-4.109 0-6.179l.004-.056z" />
    </svg>
  ),
  Flutter: (
    <svg className="mc-logo" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#54C5F8" d="M14.314 0L2.3 12 6 15.7 21.684.013h-7.357z" />
      <path fill="#02569B" d="M14.328 11.072L7.857 17.53l6.47 6.47H21.7l-6.46-6.468 6.46-6.46h-7.37z" />
    </svg>
  ),
  'HTML & CSS': (
    <span className="mc-pair" aria-hidden="true">
      <svg className="mc-logo" viewBox="0 0 24 24">
        <path fill="#E34F26" d="M1.5 0h21l-1.91 21.563L11.977 24l-8.564-2.438L1.5 0zm7.031 9.75l-.232-2.718 10.059.003.23-2.622L5.412 4.41l.698 8.01h9.126l-.326 3.426-2.91.804-2.955-.81-.188-2.11H6.248l.33 4.171L12 19.351l5.379-1.443.744-8.157H8.531z" />
      </svg>
      <svg className="mc-logo" viewBox="0 0 24 24">
        <path fill="#1572B6" d="M1.5 0h21l-1.91 21.563L11.977 24l-8.565-2.438L1.5 0zm17.09 4.413L5.41 4.41l.213 2.622 10.125.002-.255 2.716h-6.64l.24 2.573h6.182l-.366 3.523-2.91.804-2.956-.81-.188-2.11h-2.61l.29 3.855L12 19.288l5.373-1.53L18.59 4.414z" />
      </svg>
    </span>
  ),
  'PHP & Laravel': (
    <span className="mc-pair" aria-hidden="true">
      <svg className="mc-logo" viewBox="0 0 24 24">
        <path fill="#777BB4" d="M7.01 10.207h-.944l-.515 2.648h.838c.556 0 .97-.105 1.242-.314.272-.21.455-.559.55-1.049.092-.47.05-.802-.124-.995-.175-.193-.523-.29-1.047-.29zM12 5.688C5.373 5.688 0 8.514 0 12s5.373 6.313 12 6.313S24 15.486 24 12c0-3.486-5.373-6.312-12-6.312zm-3.26 7.451c-.261.25-.575.438-.917.551-.336.108-.765.164-1.285.164H5.357l-.327 1.681H3.652l1.23-6.326h2.65c.797 0 1.378.209 1.744.628.366.418.476 1.002.33 1.752a2.836 2.836 0 0 1-.305.847c-.143.255-.33.49-.561.703zm4.024.715l.543-2.799c.063-.318.039-.536-.068-.651-.107-.116-.336-.174-.687-.174H11.46l-.704 3.625H9.388l1.23-6.327h1.367l-.327 1.682h1.218c.767 0 1.295.134 1.586.401s.378.7.263 1.299l-.572 2.944h-1.389zm7.597-2.265a2.782 2.782 0 0 1-.305.847c-.143.255-.33.49-.561.703a2.44 2.44 0 0 1-.917.551c-.336.108-.765.164-1.286.164h-1.18l-.327 1.682h-1.378l1.23-6.326h2.649c.797 0 1.378.209 1.744.628.366.417.477 1.001.331 1.751zM17.766 10.207h-.943l-.516 2.648h.838c.557 0 .971-.105 1.242-.314.272-.21.455-.559.551-1.049.092-.47.049-.802-.125-.995s-.524-.29-1.047-.29z" />
      </svg>
      <svg className="mc-logo" viewBox="0 0 24 24">
        <path fill="#FF2D20" d="M23.642 5.43a.364.364 0 01.014.1v5.149c0 .135-.073.26-.189.326l-4.323 2.49v4.934a.378.378 0 01-.188.326L9.93 23.949a.316.316 0 01-.066.027c-.008.002-.016.008-.024.01a.348.348 0 01-.192 0c-.011-.002-.02-.008-.03-.012-.02-.008-.042-.014-.062-.025L.533 18.755a.376.376 0 01-.189-.326V2.974c0-.033.005-.066.014-.098.003-.012.01-.02.014-.032a.369.369 0 01.023-.058c.004-.013.015-.022.023-.033l.033-.045c.012-.01.025-.018.037-.027.014-.012.027-.024.041-.034H.53L5.043.05a.375.375 0 01.375 0L9.93 2.647h.002c.015.01.027.021.04.033l.038.027c.013.014.02.03.033.045.008.011.02.021.025.033.01.02.017.038.024.058.003.011.01.021.013.032.01.031.014.064.014.098v9.652l3.76-2.164V5.527c0-.033.004-.066.013-.098.003-.01.01-.02.013-.032a.487.487 0 01.024-.059c.007-.012.018-.02.025-.033.012-.015.021-.03.033-.043.012-.012.025-.02.037-.028.014-.01.026-.023.041-.032h.001l4.513-2.598a.375.375 0 01.375 0l4.513 2.598c.016.01.027.021.042.031.012.01.025.018.036.028.013.014.022.03.034.044.008.012.019.021.024.033.011.02.018.04.024.06.006.01.012.021.015.032zm-.74 5.032V6.179l-1.578.908-2.182 1.256v4.283zm-4.51 7.75v-4.287l-2.147 1.225-6.126 3.498v4.325zM1.093 3.624v14.588l8.273 4.761v-4.325l-4.322-2.445-.002-.003H5.04c-.014-.01-.025-.021-.04-.031-.011-.01-.024-.018-.035-.027l-.001-.002c-.013-.012-.021-.025-.031-.04-.01-.011-.021-.022-.028-.036h-.002c-.008-.014-.013-.031-.02-.047-.006-.016-.014-.027-.018-.043a.49.49 0 01-.008-.057c-.002-.014-.006-.027-.006-.041V5.789l-2.18-1.257zM5.23.81L1.47 2.974l3.76 2.164 3.758-2.164zm1.956 13.505l2.182-1.256V3.624l-1.58.91-2.182 1.255v9.435zm11.581-10.95l-3.76 2.163 3.76 2.163 3.759-2.164zm-.376 4.978L16.21 7.087 14.63 6.18v4.283l2.182 1.256 1.58.908zm-8.65 9.654l5.514-3.148 2.756-1.572-3.757-2.163-4.323 2.489-3.941 2.27z" />
      </svg>
    </span>
  ),
  'Git & GitHub': (
    <span className="mc-pair" aria-hidden="true">
      <svg className="mc-logo" viewBox="0 0 24 24">
        <path fill="#F05032" d="M13.09 23.549a1.54 1.54 0 0 1-2.18 0L.451 13.089a1.54 1.54 0 0 1 0-2.179l7.191-7.19 2.733 2.733a1.85 1.85 0 0 0 .964 2.326v6.66a1.849 1.849 0 1 0 1.54 0V8.957l2.508 2.508a1.85 1.85 0 1 0 1.09-1.09l-2.634-2.634a1.85 1.85 0 0 0-2.378-2.377L8.73 2.63 10.91.451a1.54 1.54 0 0 1 2.179 0l10.459 10.46a1.54 1.54 0 0 1 0 2.179z" />
      </svg>
      <svg className="mc-logo" viewBox="0 0 24 24">
        <path fill="#181717" d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
      </svg>
    </span>
  ),
  MikroTik: (
    <svg className="mc-logo" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#291D20" d="M23.041 6.188a1.404 1.404 0 0 0-.218-.36c-.24-.296-.634-.586-1.14-.864l-4.052-2.22L13.576.519C13.074.243 12.61.065 12.22.013A1.772 1.772 0 0 0 12 0c-.432 0-.974.192-1.576.52L6.37 2.74 2.317 4.96c-.504.279-.9.569-1.14.867a1.59 1.59 0 0 0-.122.17 1.654 1.654 0 0 0-.096.19c-.15.348-.22.816-.22 1.368v8.887c0 .66.1 1.2.316 1.558.216.356.66.706 1.262 1.036l4.054 2.22 4.053 2.223c.504.276.966.456 1.36.506.145.02.291.02.436 0 .39-.05.852-.228 1.356-.506l8.107-4.443c.6-.33 1.046-.68 1.262-1.036.036-.06.068-.123.096-.188.15-.348.22-.818.22-1.37V7.556c0-.552-.07-1.02-.22-1.368zM7.233 16.618c0 .2-.218.33-.396.233l-1.45-.796a1.066 1.066 0 0 1-.552-.934v-4.296c0-.2.216-.33.394-.235l1.728.947a.53.53 0 0 1 .276.468v4.612zm11.934-1.497c0 .39-.213.748-.554.936l-1.45.794a.266.266 0 0 1-.394-.234v-5.692c0-.2-.217-.33-.395-.232l-2.62 1.434c-.34.187-.552.545-.552.934v5.646a.532.532 0 0 1-.278.468l-.41.224c-.32.176-.707.176-1.026 0l-.408-.224a.532.532 0 0 1-.278-.468v-5.646c0-.389-.212-.747-.552-.934L4.835 9.16v-.28c0-.388.212-.746.552-.934l.6-.328a1.064 1.064 0 0 1 1.022 0l4.48 2.452c.318.176.704.176 1.021 0l2.07-1.134a.266.266 0 0 0 0-.468L9.932 5.922a.266.266 0 0 1 0-.468l1.556-.852c.32-.176.707-.176 1.026 0l6.1 3.34c.342.188.554.547.553.936v6.243z" />
    </svg>
  ),
  'Keep Learning': (
    <svg className="mc-logo" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#FFD400" d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" />
    </svg>
  )
}

/* kata-kata 2 baris berjalan (muncul bersama ular) */
const MQ_A = ['FRONT END', 'BACKEND', 'SOFTWARE ENGINEER', 'MOBILE DEV', 'AI & ML']
const MQ_B = ['NETWORK ENGINEER', 'UI/UX', 'DEVOPS', 'OPEN SOURCE', 'KEEP LEARNING']

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16)
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255
  if (amt < 0) { const k = 1 + amt; r *= k; g *= k; b *= k }
  else { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt }
  return '#' + ((1 << 24) + (Math.round(r) << 16) + (Math.round(g) << 8) + Math.round(b)).toString(16).slice(1)
}

function MarqueeRow({ words, rev }) {
  return (
    <span className={'mq-track' + (rev ? ' mq-track--rev' : '')}>
      {Array.from({ length: 4 }).map((_, k) => (
        <span className="mq-seq" key={k}>
          {words.map((w) => (
            <React.Fragment key={w}>
              <span className="mq-w">{w}</span>
              <i className="mq-star" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" /></svg>
              </i>
            </React.Fragment>
          ))}
        </span>
      ))}
    </span>
  )
}

/* v42: GERBANG DELAY — setelah animasi ular selesai (p ≥ GATE_ON),
   gulir ke halaman berikutnya DITAHAN 1.25 detik (revisi user: "setelah
   animasi selesai dan users scroll ke next halaman ada delay 1-1,5
   detik"). Lenis di-stop sejenak → timeout → start. Terpicu SEKALI per
   lintasan; re-arm saat menggulir balik (p < GATE_OFF). Lewat pada
   prefers-reduced-motion (tanpa lenis pun aman). */
const GATE_ON = 0.72
const GATE_OFF = 0.62
const GATE_MS = 1250

export default function Mind() {
  const { scrollToId } = useSmooth()
  const secRef = useRef(null)
  const stageRef = useRef(null)
  const svgRef = useRef(null)
  const bgRef = useRef(null)
  const charRef = useRef(null)
  const lidLRef = useRef(null)
  const lidRRef = useRef(null)
  const brainRef = useRef(null)
  const holeRef = useRef(null)
  const mouthSmileRef = useRef(null)
  const mouthORef = useRef(null)
  const marARef = useRef(null)
  const marBRef = useRef(null)
  const snakesGRef = useRef(null)
  const chipsWrapRef = useRef(null)
  const exitRef = useRef(null)
  const snakeRefs = useRef([])
  const chipRefs = useRef([])
  const stateRef = useRef({
    prog: 0,
    cover: 0,
    intro: 0,
    visible: false,
    reduced: false,
    heavy: false,
    scrollMode: 'base',
    /* v42: gerbang delay 1.25s menuju halaman berikutnya */
    gateDone: false,
    gateLock: false,
    gateTimer: null,
    /* v39 perf — penanda "kotor" (dirty) supaya frame idle gratis */
    lastP: -1,
    lastCover: -1,
    lastIntro: -1,
    mapScale: 1,
    offX: 0,
    offY: 0,
    geomDirty: true,
    snakeFast: false,
    vb: { ...VB_START },
    rect: { w: 1, h: 1, sw: 1, sh: 1 },
    snakes: SKILLS.map((sk, i) => {
      const r = mulberry32(9127 + i * 977)
      const cl01 = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
      /* v27: jitter DIPERKECIL supaya jangkar tidak saling menabrak */
      const jx = (r() - 0.5) * 36
      const jy = (r() - 0.5) * 22
      return {
        ...sk,
        i,
        emerge: 0,
        boost: 0,
        boostT: 0,
        amp: 3.4 + r() * 3.4,
        omega: 0.14 + r() * 0.12,
        loops: 0.5 + r() * 0.9,
        phase: r() * Math.PI * 2,
        swaySeed: r() * 10,
        flickUntil: 0,
        nextFlick: 2000 + r() * 3400,
        /* pangkal menyebar di LEBAR lubang atap (seperti gambar) */
        x0: OX + (i - 4) * 26 + (r() - 0.5) * 14,
        y0: OY + (r() - 0.5) * 10,
        x3: VB_END.x + cl01(ANCH[i][0], 0.02, 0.98) * VB_END.w + jx,
        y3: VB_END.y + cl01(ANCH[i][1], 0.14, 0.96) * VB_END.h + jy,
        sgn: r() > 0.5 ? 1 : -1,
        perp: 70 + r() * 84,
        f1: 0.12 + r() * 0.18,
        f2: 0.55 + r() * 0.3,
        g1: 0.25 + r() * 0.45,
        g2: 0.7 + r() * 0.5,
        c: {}
      }
    })
  })

  /* v27: progres TIDAK lagi pakai useScroll — dihitung langsung di rAF
     dari posisi section. v39: zona cover DIPANJANG 120vh → 150vh untuk
     animasi JATUH halaman ini ke belakang; rentang drive TETAP 520vh
     (fase awal tidak bergeser). */
  const COVER_VH = 1.5

  useEffect(() => {
    const st = stateRef.current
    st.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const io = new IntersectionObserver(
      (entries) => { st.visible = entries[0].isIntersecting },
      { threshold: 0.02 }
    )
    if (stageRef.current) io.observe(stageRef.current)

    const refreshRect = () => {
      const svg = svgRef.current
      const stage = stageRef.current
      if (!svg || !stage) return
      const r = svg.getBoundingClientRect()
      st.rect.w = r.width
      st.rect.h = r.height
      st.rect.sw = stage.clientWidth
      st.rect.sh = stage.clientHeight
    }
    refreshRect()
    window.addEventListener('resize', refreshRect)

    let raf = null
    let lastT = 0
    let frames = 0

    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min((now - lastT) / 1000 || 0.016, 0.05)
      lastT = now
      if (!st.visible) {
        /* v39: keluar layar — pastikan gulir kembali normal (bug lama:
           mode berat bisa nyangkut bila section dilewati sekaligus) */
        if (st.scrollMode !== 'base') {
          st.scrollMode = 'base'
          st.heavy = false
          const lenis = window.__lenis
          if (lenis) {
            lenis.options.wheelMultiplier = 0.88
            lenis.options.touchMultiplier = 1.15
          }
        }
        return
      }
      frames++
      if (frames % 30 === 0) refreshRect()

      const t = now / 1000
      const timeMs = now
      /* --- v27: p (drive) + cover dihitung dari geometri section --- */
      let p = st.prog
      let cover = st.cover
      {
        const sec = secRef.current
        if (sec) {
          const rect = sec.getBoundingClientRect()
          const vh = window.innerHeight || 1
          const coverPx = COVER_VH * vh
          const drive = Math.max(1, rect.height - vh - coverPx)
          p = clamp01(-rect.top / drive)
          cover = clamp01((-rect.top - drive) / coverPx)
          st.prog = p
          st.cover = cover
        }
      }
      const red = st.reduced

      /* --- v39: zona GULIR BERAT — mulai SEJAK ATAP TERBELAH (p 0.42)
             dan bertahan SAMPAI HALAMAN SELESAI JATUH (cover = 1) —
             revisi user: "setelah animasi selesai jangan langsung pindah
             halaman walau di-scroll, buat agak TERTAHAN". --- */
      {
        const heavy = !red && p > 0.42 && cover < 1
        const mode = heavy ? 'heavy' : 'base'
        if (mode !== st.scrollMode) {
          st.scrollMode = mode
          st.heavy = mode !== 'base'
          const lenis = window.__lenis
          if (lenis) {
            if (mode === 'heavy') {
              lenis.options.wheelMultiplier = 0.55
              lenis.options.touchMultiplier = 0.85
            } else {
              lenis.options.wheelMultiplier = 0.88
              lenis.options.touchMultiplier = 1.15
            }
          }
        }
      }
      /* --- v42: GERBANG DELAY 1.25s — setelah animasi ular SELESAI
             (ular keluar p≤0.68; gerbang p≥0.72 = user mulai menggulir
             MENUJU halaman berikutnya), gulir DITAHAN dulu 1.25 detik
             (lenis.stop → timeout → lenis.start), lalu bebas lagi menuju
             memucat → panel → JATUH → terminal. Sekali per lintasan;
             re-arm bila menggulir balik di atas GATE_OFF. --- */
      if (!red && st.visible) {
        if (p >= GATE_ON && !st.gateDone && !st.gateLock) {
          st.gateDone = true
          /* v43 FIX NAV/RAIL: bila ini LOMPATAN PROGRAMATIK (menu nav /
             rail scroll memakai scrollToId → window.__lenisJump), gerbang
             cukup DITANDAI selesai TANPA menahan — tanpa ini lompatan
             yang melintasi zona gerbang terdampar di tengah kepala
             (lenis.stop membatalkan animasinya). Gulir USER tetap
             ditahan 1.25s persis seperti v42. */
          if (window.__lenisJump) {
            /* lewati: tahan hanya untuk gulir user */
          } else {
            const lenis = window.__lenis
            if (lenis && typeof lenis.stop === 'function') {
              st.gateLock = true
              lenis.stop()
              st.gateTimer = setTimeout(() => {
                st.gateTimer = null
                st.gateLock = false
                const l2 = window.__lenis
                if (l2 && typeof l2.start === 'function') l2.start()
              }, GATE_MS)
            }
          }
        } else if (p < GATE_OFF && st.gateDone && !st.gateLock) {
          st.gateDone = false /* re-arm: boleh delay lagi di lintasan berikut */
        }
      }
      /* --- v27: intro berbasis VISIBILITAS (bukan scroll) — karakter +
             marquee SUDAH TAMPIL begitu halaman kepala tiba, sebelum
             scroll dimulai (revisi: teks muncul saat kepala belum zoom) --- */
      if (red) st.intro = 1
      else st.intro += ((st.visible ? 1 : 0) - st.intro) * (1 - Math.exp(-dt * 2.4))
      const intro = clamp01(st.intro)

      /* --- v39 perf: bendera KOTOR — blok di bawah yang murni fungsi
             p/cover/intro dilewati utuh bila nilainya tidak berubah
             (frame idle = nol penulisan DOM; animasi tetap utuh) --- */
      const pChanged = Math.abs(p - st.lastP) > 0.0005
      const coverChanged = Math.abs(cover - st.lastCover) > 0.0005
      const introChanged = Math.abs(intro - st.lastIntro) > 0.0015
      const pDirty = frames === 1 || pChanged || coverChanged
      const introDirty = frames === 1 || introChanged
      st.lastP = p
      st.lastCover = cover
      st.lastIntro = intro
      if (pChanged) st.geomDirty = true /* ular ikut kamera saat scroll */

      /* ---- fase (semua dari p langsung) — v39: HOLD tetap panjang
         0.10–0.36 zoom ke kepala · 0.34–0.52 atap terbelah ·
         0.48–0.68 kamera melebar · 0.50–0.68 ular keluar (pelan) ·
         0.68–0.86 HOLD PANJANG (scene diam penuh warna — pengguna
         membaca isi kepala, ular masih hidup kecil-kecilan) ·
         0.86–0.92 kepala+ular MEMUCAT · 0.90–0.96 panel terang naik ·
         lalu 150vh terakhir: halaman JATUH (blok pDirty di bawah) ---- */
      const zoom1 = red ? 1 : smooth(clamp01((p - 0.1) / 0.26))   // badan → kepala
      const zoom2 = red ? 1 : smooth(clamp01((p - 0.48) / 0.2))   // kepala → lebar (kabel)
      const split = red ? 1 : clamp01((p - 0.34) / 0.18)          // atap kepala terbelah
      const gray = red ? 0 : smooth(clamp01((p - 0.86) / 0.06))    // kepala+ular memucat (v39: 0.86–0.92)
      const exitP = red ? 1 : smooth(clamp01((p - 0.90) / 0.06))  // panel terang naik (v39: 0.90–0.96)

      if (pDirty) {
      /* --- kamera: 2 tahap lerp viewBox --- */
      const vb = st.vb
      vb.x = lerp(lerp(VB_START.x, VB_ZOOM.x, zoom1), VB_END.x, zoom2)
      vb.y = lerp(lerp(VB_START.y, VB_ZOOM.y, zoom1), VB_END.y, zoom2)
      vb.w = lerp(lerp(VB_START.w, VB_ZOOM.w, zoom1), VB_END.w, zoom2)
      vb.h = lerp(lerp(VB_START.h, VB_ZOOM.h, zoom1), VB_END.h, zoom2)
      if (svgRef.current) {
        svgRef.current.setAttribute(
          'viewBox',
          `${vb.x.toFixed(1)} ${vb.y.toFixed(1)} ${vb.w.toFixed(1)} ${vb.h.toFixed(1)}`
        )
      }
      /* pemetaan viewBox → layar (di-cache di st — dipakai blok ular) */
      {
        const { w, h } = st.rect
        st.mapScale = Math.min(w / vb.w, h / vb.h)
        st.offX = (w - vb.w * st.mapScale) / 2
        st.offY = (h - vb.h * st.mapScale) / 2
      }

      /* --- latar HITAM SOLID (v27) — tetap di-zoom ringan oleh scroll --- */
      if (bgRef.current) {
        const s = 1.02 + 0.17 * zoom1 + 0.12 * zoom2
        bgRef.current.style.transform = `scale(${s.toFixed(4)})`
      }

      /* --- v39 zona COVER: halaman JATUH ke belakang + ke bawah (gravitasi
             ease-in kuadrat; memudar di ujung) sementara halaman terminal
             naik MENUTUP dari bawah DI ATAS halaman ini — menggantikan
             "angkat kecil" v27. Revisi user: "animasi jatuh halaman tersebut
             kebawah/kebelakang dan halaman selanjutnya diatas halaman
             tersebut". --- */
      if (stageRef.current) {
        const fe = cover * cover
        stageRef.current.style.transform = fe > 0.0005
          ? `perspective(1500px) translateY(${(9 * fe).toFixed(2)}vh) rotateX(${(-30 * fe).toFixed(2)}deg) scale(${(1 - 0.1 * fe).toFixed(4)})`
          : ''
        stageRef.current.style.opacity = (1 - 0.3 * clamp01((cover - 0.82) / 0.18)).toFixed(3)
      }

      /* v26: lid kubah bentuk awal — belah + angkat + miring */
      if (lidLRef.current) {
        lidLRef.current.setAttribute(
          'transform',
          `translate(${(-178 * split).toFixed(1)} ${(-84 * split).toFixed(1)}) rotate(${(-15 * split).toFixed(1)} 430 250)`
        )
        lidLRef.current.style.opacity = (1 - clamp01(split * 1.15)).toFixed(2)
      }
      if (lidRRef.current) {
        lidRRef.current.setAttribute(
          'transform',
          `translate(${(178 * split).toFixed(1)} ${(-84 * split).toFixed(1)}) rotate(${(15 * split).toFixed(1)} 570 250)`
        )
        lidRRef.current.style.opacity = (1 - clamp01(split * 1.15)).toFixed(2)
      }
      /* otak merah muda menghilang saat rongga terbuka (bentuk awal) */
      if (brainRef.current) brainRef.current.style.opacity = (1 - clamp01(split * 1.5)).toFixed(2)
      if (holeRef.current) holeRef.current.style.opacity = clamp01(split * 1.4).toFixed(2)
      if (mouthSmileRef.current) mouthSmileRef.current.style.opacity = (1 - split).toFixed(2)
      if (mouthORef.current) mouthORef.current.style.opacity = split.toFixed(2)

      /* --- after-effect v26: KEPALA + ULAR memucat abu-abu.
         v32: chip/label kepala ular TIDAK ikut memucat — tetap berwarna
         & terbaca (revisi: "tulisan di kepala ular jangan hilang") --- */
      const gfilter = gray > 0.01
        ? `grayscale(${gray.toFixed(3)}) brightness(${(1 + gray * 0.1).toFixed(3)})`
        : ''
      if (snakesGRef.current) snakesGRef.current.style.filter = gfilter
      if (charRef.current) charRef.current.style.filter = gfilter

      /* --- panel terang + tombol kuning panah-bawah (after_kepala 4) --- */
      if (exitRef.current) {
        const k = (1 - exitP) * 104
        exitRef.current.style.transform = `translateY(${k.toFixed(2)}%)`
        exitRef.current.style.pointerEvents = exitP > 0.85 ? 'auto' : 'none'
      }
      } /* --- akhir blok pDirty --- */

      /* --- karakter — opasitas mengikuti intro (visibilitas) --- */
      if (charRef.current && introDirty) {
        charRef.current.style.opacity = (0.3 + 0.7 * intro).toFixed(2)
      }

      /* --- 2 baris teks berjalan — v27: tampil SEJAK AWAL (kepala belum
             di-zoom), FADE OUT ketika kepala mulai MEMBESAR --- */
      if (pDirty || introDirty) {
        const mqOut = smooth(clamp01((p - 0.08) / 0.16))
        const mqO = ((1 - mqOut) * intro).toFixed(2)
        if (marARef.current) marARef.current.style.opacity = mqO
        if (marBRef.current) marBRef.current.style.opacity = mqO
      }

      /* --- ular/kabel — keluar SETELAH atap terbelah, jalur ke ATAS.
           v30: muncul lebih dini + jendela lebih pendek per ular tapi
           lerp LEBIH PELAN (2.0) → merangkak keluar, tidak menyentak;
           selesai di p≈0.68 → sisa scroll = HOLD membaca isi kepala.
           v39 perf DUA TAHAP: (1) MATH selalu (murah); (2) penulisan
           DOM hanya bila p berubah / ular masih menyusul target / lidah
           sedang menjulur / boost aktif / tiap frame ke-3 — gerak pelan
           sway & napas ular tetap hidup saat idle, sisanya gratis. --- */
      st.snakes.forEach((s) => {
        const targetE = red ? 1 : smooth(clamp01((p - 0.5 - s.i * 0.014) / 0.18))
        s.emerge += (targetE - s.emerge) * (1 - Math.exp(-dt * 2.0))
        s.boost += ((s.boostT > timeMs ? 1 : 0) - s.boost) * (1 - Math.exp(-dt * 6))
        if (Math.abs(targetE - s.emerge) > 0.0015) st.geomDirty = true
        if (s.boost > 0.03) { st.geomDirty = true; st.snakeFast = true }
      })

      if (st.geomDirty || st.snakeFast || frames % 3 === 0) {
        st.geomDirty = false
        st.snakeFast = false
        const scale = st.mapScale
        const offX = st.offX
        const offY = st.offY
        const vb = st.vb
      st.snakes.forEach((s) => {
        const els = snakeRefs.current[s.i]
        const e = s.emerge

        if (!els || e < 0.02 || split < 0.3) {
          if (els && els.g.style.display !== 'none') els.g.style.display = 'none'
          /* v25 FIX bug: label jangan tampil sebelum ular keluar */
          const chipOff = chipRefs.current[s.i]
          if (chipOff) {
            chipOff.style.opacity = '0'
            chipOff.style.pointerEvents = 'none'
          }
          return
        }
        {
          if (!s.c.x1) {
            const dx = s.x3 - s.x0, dy = s.y3 - s.y0
            const len = Math.hypot(dx, dy) || 1
            const px = (-dy / len) * s.perp * s.sgn
            const py = (dx / len) * s.perp * s.sgn
            const clX = (v) => Math.max(VB_END.x + 30, Math.min(VB_END.x + VB_END.w - 30, v))
            const clY = (v) => Math.max(VB_END.y + 22, Math.min(VB_END.y + VB_END.h - 22, v))
            s.c.x1 = clX(s.x0 + dx * s.f1 + px * (0.3 + s.g1 * 0.6))
            s.c.y1 = clY(s.y0 + dy * s.f1 * 0.85 + py * (0.3 + s.g1 * 0.6))
            s.c.x2 = clX(s.x0 + dx * s.f2 + px * (0.6 + s.g2 * 0.45))
            s.c.y2 = clY(s.y0 + dy * s.f2 + py * (0.6 + s.g2 * 0.45))
            s.c.x3 = s.x3
            s.c.y3 = s.y3
          }
          const amp = s.amp * (1 + s.boost * 0.5)
          const omega = s.omega * (1 + s.boost * 0.3)
          const swayX = Math.sin(t * 0.18 + s.swaySeed) * 2.2
          const swayY = Math.cos(t * 0.15 + s.swaySeed * 0.8) * 1.6
          const c = { x0: s.x0, y0: s.y0, x1: s.c.x1, y1: s.c.y1, x2: s.c.x2, y2: s.c.y2, x3: s.c.x3 + swayX, y3: s.c.y3 + swayY }

          const pts = []
          for (let i = 0; i < N; i++) {
            const tt = (i / (N - 1)) * e
            const mt = 1 - tt
            const x = mt * mt * mt * c.x0 + 3 * mt * mt * tt * c.x1 + 3 * mt * tt * tt * c.x2 + tt * tt * tt * c.x3
            const y = mt * mt * mt * c.y0 + 3 * mt * mt * tt * c.y1 + 3 * mt * tt * tt * c.y2 + tt * tt * tt * c.y3
            const ddx = 3 * mt * mt * (c.x1 - c.x0) + 6 * mt * tt * (c.x2 - c.x1) + 3 * tt * tt * (c.x3 - c.x2)
            const ddy = 3 * mt * mt * (c.y1 - c.y0) + 6 * mt * tt * (c.y2 - c.y1) + 3 * tt * tt * (c.y3 - c.y2)
            const dl = Math.hypot(ddx, ddy) || 1
            const nx = -ddy / dl, ny = ddx / dl
            const w = Math.sin(tt * s.loops * Math.PI * 2 - t * omega + s.phase) * amp * (0.2 + 0.8 * tt)
            /* v27: badan sedikit LEBIH RAMPING (revisi tabrakan) */
            const h = 4 + 13.6 * Math.pow(tt, 1.15)
            pts.push({ x: x + nx * w, y: y + ny * w, nx, ny, h, tx: ddx / dl, ty: ddy / dl })
          }

          let dBody = ''
          for (let i = 0; i < N; i++) {
            const q = pts[i]
            dBody += (i ? 'L' : 'M') + (q.x + q.nx * q.h).toFixed(1) + ' ' + (q.y + q.ny * q.h).toFixed(1) + ' '
          }
          for (let i = N - 1; i >= 0; i--) {
            const q = pts[i]
            dBody += 'L' + (q.x - q.nx * q.h).toFixed(1) + ' ' + (q.y - q.ny * q.h).toFixed(1) + ' '
          }
          dBody += 'Z'
          let dBelly = ''
          for (let i = 0; i < N; i++) {
            const q = pts[i]
            const sd = q.ny > 0 ? 1 : -1
            dBelly += (i ? 'L' : 'M') + (q.x + q.nx * sd * q.h * 0.34).toFixed(1) + ' ' + (q.y + q.ny * sd * q.h * 0.34).toFixed(1) + ' '
          }
          for (let i = N - 1; i >= 0; i--) {
            const q = pts[i]
            const sd = q.ny > 0 ? 1 : -1
            dBelly += 'L' + (q.x + q.nx * sd * q.h * 0.06).toFixed(1) + ' ' + (q.y + q.ny * sd * q.h * 0.06).toFixed(1) + ' '
          }
          dBelly += 'Z'

          const tip = pts[N - 1]
          const hx = tip.x + tip.tx * tip.h * 0.55
          const hy = tip.y + tip.ty * tip.h * 0.55
          const breathe = 1 + Math.sin(t * 1.7 + s.i * 0.9) * 0.035 * clamp01((e - 0.82) / 0.18)
          const hr = Math.max(tip.h * 1.2, 6.5) * breathe

          const flicking = timeMs < s.flickUntil || s.boost > 0.5
          if (timeMs > s.flickUntil + 1100 && timeMs > s.nextFlick) {
            s.flickUntil = timeMs + 380
            s.nextFlick = timeMs + 2300 + ((s.i * 971) % 2600)
          }
          let dTongue = ''
          if (flicking) {
            const remain = Math.max(0, s.flickUntil - timeMs)
            const ext = remain > 0 ? Math.sin(Math.min(1, remain / 380) * Math.PI) : 0.6
            const bx = hx + tip.tx * hr * 0.9, by = hy + tip.ty * hr * 0.9
            const ex = bx + tip.tx * hr * 0.95 * ext, ey = by + tip.ty * hr * 0.95 * ext
            dTongue =
              'M' + bx.toFixed(1) + ' ' + by.toFixed(1) + ' L' + ex.toFixed(1) + ' ' + ey.toFixed(1) +
              ' M' + (bx + tip.tx * hr * 0.5).toFixed(1) + ' ' + (by + tip.ty * hr * 0.5).toFixed(1) +
              ' L' + (ex - tip.ty * 3).toFixed(1) + ' ' + (ey + tip.tx * 3).toFixed(1)
          }

          if (els.g.style.display === 'none') els.g.style.display = ''
          els.body.setAttribute('d', dBody)
          els.belly.setAttribute('d', dBelly)
          els.tongue.setAttribute('d', dTongue)
          if (els.spots) {
            for (let k = 0; k < els.spots.length; k++) {
              const tt = 0.34 + k * 0.24
              const q2 = pts[Math.min(N - 1, Math.round(tt * (N - 1)))]
              const sp = els.spots[k]
              const sd = q2.ny > 0 ? 1 : -1
              sp.setAttribute('cx', (q2.x + q2.nx * sd * q2.h * 0.3).toFixed(1))
              sp.setAttribute('cy', (q2.y + q2.ny * sd * q2.h * 0.3).toFixed(1))
              sp.setAttribute('r', (q2.h * 0.2).toFixed(1))
            }
          }
          els.head.setAttribute('cx', hx.toFixed(1))
          els.head.setAttribute('cy', hy.toFixed(1))
          els.head.setAttribute('r', hr.toFixed(1))
          const nx2 = -tip.ty, ny2 = tip.tx
          const eySide = hr * 0.44
          const exL = hx + tip.tx * hr * 0.22 + nx2 * eySide
          const eyL = hy + tip.ty * hr * 0.22 + ny2 * eySide
          const exR = hx + tip.tx * hr * 0.22 - nx2 * eySide
          const eyR = hy + tip.ty * hr * 0.22 - ny2 * eySide
          const er = Math.max(hr * 0.33, 2), pr = er * 0.52
          els.eyeL.setAttribute('cx', exL.toFixed(1)); els.eyeL.setAttribute('cy', eyL.toFixed(1)); els.eyeL.setAttribute('r', er.toFixed(1))
          els.eyeR.setAttribute('cx', exR.toFixed(1)); els.eyeR.setAttribute('cy', eyR.toFixed(1)); els.eyeR.setAttribute('r', er.toFixed(1))
          els.pupL.setAttribute('cx', (exL + tip.tx * er * 0.35).toFixed(1)); els.pupL.setAttribute('cy', (eyL + tip.ty * er * 0.35).toFixed(1)); els.pupL.setAttribute('r', pr.toFixed(1))
          els.pupR.setAttribute('cx', (exR + tip.tx * er * 0.35).toFixed(1)); els.pupR.setAttribute('cy', (eyR + tip.ty * er * 0.35).toFixed(1)); els.pupR.setAttribute('r', pr.toFixed(1))

          /* label (chip) — baru NAMPAK saat ular hampir penuh (e > 0.9).
             v39 perf: lebar chip di-CACHE sekali (offsetWidth = layout
             read — dulu 9× per frame) */
          const chip = chipRefs.current[s.i]
          if (chip) {
            if (!s.chipW) s.chipW = chip.offsetWidth || 100
            const chipW = s.chipW
            const halfW = chipW / 2 + 8
            let cx = offX + (hx + tip.tx * (hr + 16) - vb.x) * scale
            let cy = offY + (hy + tip.ty * (hr + 16) - vb.y) * scale
            const sw = st.rect.sw
            const sh = st.rect.sh
            cx = Math.max(halfW, Math.min(sw - halfW, cx))
            cy = Math.max(86, Math.min(sh - 40, cy))
            const on = e > 0.9
            chip.style.transform = `translate(${cx.toFixed(0)}px, ${cy.toFixed(0)}px) translate(-50%, -50%)`
            chip.style.opacity = on ? '1' : '0'
            chip.style.pointerEvents = on ? 'auto' : 'none'
            if (on && !chip.classList.contains('is-in')) chip.classList.add('is-in')
          }
        }
      })
      } /* --- akhir gate DOM ular (v39 perf) --- */
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('resize', refreshRect)
      /* pastikan multiplier Lenis kembali normal saat unmount */
      const st = stateRef.current
      if (st.scrollMode !== 'base') {
        st.scrollMode = 'base'
        st.heavy = false
        const lenis = window.__lenis
        if (lenis) {
          lenis.options.wheelMultiplier = 0.88
          lenis.options.touchMultiplier = 1.15
        }
      }
      /* v42: gerbang delay — buang timer & pastikan lenis menyala lagi */
      if (st.gateTimer) {
        clearTimeout(st.gateTimer)
        st.gateTimer = null
      }
      if (st.gateLock) {
        st.gateLock = false
        const lg = window.__lenis
        if (lg && typeof lg.start === 'function') lg.start()
      }
    }
  }, [])

  const goNext = () => scrollToId('terminal')

  return (
    <section className="mind sec--dark" id="mind" ref={secRef}>
      {/* garis ular pembatas — di dalam section hitam, tertutup tirai blinds */}
      <WaveDivider theme="dark" accent="#FFD400" />

      <div className="mind-sticky" ref={stageRef}>
        {/* latar HITAM SOLID (v27) — tanpa titik/kilau/gradasi */}
        <div className="mind-bg" ref={bgRef} aria-hidden="true" />

        {/* 2 baris teks berjalan — v27: di belakang svg, TAMPAK SEJAK AWAL,
            memudar saat kepala membesar (1 ke kanan, 1 ke kiri) */}
        <div className="mind-mq" aria-hidden="true">
          <div className="mq-row mq-row--a" ref={marARef}>
            <MarqueeRow words={MQ_A} />
          </div>
          <div className="mq-row mq-row--b" ref={marBRef}>
            <MarqueeRow words={MQ_B} rev />
          </div>
        </div>

        <svg
          className="mind-svg"
          ref={svgRef}
          viewBox={`${VB_START.x} ${VB_START.y} ${VB_START.w} ${VB_START.h}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="Kepala dengan atap terbuka, ular keahlian menyembul seperti kabel"
        >
          {/* ornamen tinta kecil (v27: cincin berputar DIHAPUS) */}
          <g className="mm-sparks">
            <path style={{ '--sd': '0s' }} d="M300 130 v22 M289 141 h22" />
            <path style={{ '--sd': '.7s' }} d="M700 118 v22 M689 129 h22" />
            <path style={{ '--sd': '1.3s' }} d="M232 300 v18 M223 309 h18" />
            <path style={{ '--sd': '1.9s' }} d="M768 292 v18 M759 301 h18" />
          </g>

          <g ref={charRef}>
            {/* badan — kemeja putih memanjang ke bawah */}
            <g className="mm-body">
              <path d="M500 492 C 344 492 262 546 228 624 C 196 698 188 774 186 1100 L 814 1100 C 812 774 804 698 772 624 C 738 546 656 492 500 492 Z" />
              <rect className="mm-neck" x="452" y="430" width="96" height="76" rx="26" />
              <path className="mm-collar" d="M500 492 L 450 526 L 500 586 L 550 526 Z" />
              <text className="mm-chest-l1" x="500" y="650" textAnchor="middle">what&rsquo;s inside</text>
              <text className="mm-chest-l2" x="500" y="724" textAnchor="middle">my <tspan className="mm-chest-acc">head?</tspan></text>
            </g>

            {/* kepala — v26 KEMBALI SEPERTAI AWAL: muka krem lonjong,
                rongga + otak, tutup kubah bergerigi */}
            <g className="mm-head">
              {/* telinga */}
              <ellipse className="mm-ear" cx="352" cy="345" rx="17" ry="22" />
              <ellipse className="mm-ear-in" cx="355" cy="345" rx="8" ry="12" />
              <ellipse className="mm-ear" cx="648" cy="345" rx="17" ry="22" />
              <ellipse className="mm-ear-in" cx="645" cy="345" rx="8" ry="12" />
              {/* muka krem lonjong (bentuk awal) */}
              <ellipse className="mm-face" cx="500" cy="330" rx="128" ry="136" />
              {/* rongga + lubang gelap di puncak kepala */}
              <ellipse className="mm-cavity" cx="500" cy="272" rx="95" ry="58" />
              <ellipse ref={holeRef} className="mm-hole" cx="500" cy="272" rx="95" ry="58" style={{ opacity: 0 }} />
              {/* otak merah muda — hilang saat rongga terbuka */}
              <g ref={brainRef} className="mm-brain">
                <path className="mm-brain-blob" d="M444 286 C 428 252 454 220 490 228 C 502 204 546 210 556 236 C 584 242 588 278 564 292 C 558 312 512 318 496 306 C 472 320 436 310 444 286 Z" />
                <path className="mm-brain-fold" d="M478 248 q 16 12 34 3" />
                <path className="mm-brain-fold" d="M508 278 q 18 10 34 -3" />
              </g>
              {/* fitur wajah (bentuk awal: mata lurus, senyum → O) */}
              <g className="mm-features">
                <path className="mm-brow" d="M420 306 q 18 -13 40 -5" />
                <path className="mm-brow" d="M540 302 q 20 -8 40 5" />
                <g className="mm-eye">
                  <ellipse cx="447" cy="338" rx="14" ry="17" />
                  <circle className="mm-pupil" cx="447" cy="338" r="6" />
                </g>
                <g className="mm-eye">
                  <ellipse cx="553" cy="338" rx="14" ry="17" />
                  <circle className="mm-pupil" cx="553" cy="338" r="6" />
                </g>
                <ellipse className="mm-blush" cx="396" cy="392" rx="15" ry="9" />
                <ellipse className="mm-blush" cx="604" cy="392" rx="15" ry="9" />
                {/* mulut: senyum → O kaget saat rongga terbuka */}
                <path ref={mouthSmileRef} className="mm-mouth-smile" d="M452 396 Q 500 418 548 396" />
                <circle ref={mouthORef} className="mm-mouth-o" cx="500" cy="404" r="12" style={{ opacity: 0 }} />
                {/* v28: tanda X di samping wajah DIHAPUS (bagian kepala terlalu penuh) */}
              </g>
            </g>

            {/* tutup kepala — membelah jadi dua kubah (bentuk awal) */}
            <g ref={lidLRef} className="mm-lid">
              <path d="M366 292 C 368 218 428 194 500 194 L 500 292 L 474 275 L 448 294 L 422 275 L 396 294 Z" />
            </g>
            <g ref={lidRRef} className="mm-lid">
              <path d="M634 292 C 632 218 572 194 500 194 L 500 292 L 526 275 L 552 294 L 578 275 L 604 294 Z" />
            </g>
          </g>

          {/* ular keahlian — keluar ke atas seperti kabel pada gambar */}
          <g ref={snakesGRef} className="mm-snakes">
            {SKILLS.map((sk, i) => {
              const bellyC = shade(sk.color, -0.28)
              return (
                <g key={sk.name} ref={(el) => { if (el) snakeRefs.current[i] = {
                  g: el,
                  body: el.querySelector('.ms-body'),
                  belly: el.querySelector('.ms-belly'),
                  tongue: el.querySelector('.ms-tongue'),
                  head: el.querySelector('.ms-head'),
                  eyeL: el.querySelector('.ms-eye-l'),
                  eyeR: el.querySelector('.ms-eye-r'),
                  pupL: el.querySelector('.ms-pup-l'),
                  pupR: el.querySelector('.ms-pup-r'),
                  spots: el.querySelectorAll('.ms-spot')
                } }} style={{ display: 'none' }}>
                  <path className="ms-body" fill={sk.color} />
                  <path className="ms-belly" fill={bellyC} opacity="0.85" />
                  <circle className="ms-spot" fill="#121212" opacity="0.22" />
                  <circle className="ms-spot" fill="#121212" opacity="0.22" />
                  <circle className="ms-spot" fill="#121212" opacity="0.22" />
                  <path className="ms-tongue" fill="none" stroke="#FF5A5F" strokeWidth="2.4" strokeLinecap="round" />
                  <circle className="ms-head" fill={sk.color} />
                  <circle className="ms-eye-l" fill="#fff" />
                  <circle className="ms-eye-r" fill="#fff" />
                  <circle className="ms-pup-l" fill="#121212" />
                  <circle className="ms-pup-r" fill="#121212" />
                </g>
              )
            })}
          </g>
        </svg>

        {/* label keahlian — mengikuti kepala ular (v32: TETAP berwarna,
            tidak ikut memucat saat gray-out) */}
        <div className="mind-chips" ref={chipsWrapRef} aria-hidden="true">
          {SKILLS.map((sk, i) => (
            <button
              key={sk.name}
              type="button"
              className="mchip"
              style={{ '--c': sk.color }}
              ref={(el) => (chipRefs.current[i] = el)}
              title={sk.desc}
              onMouseEnter={() => { const s = stateRef.current.snakes[i]; s.boostT = performance.now() + 1100 }}
              onClick={() => { const s = stateRef.current.snakes[i]; s.boostT = performance.now() + 1100 }}
            >
              <span className="mc-in">
                {LOGOS[sk.name]}
                <span>{sk.name}</span>
              </span>
            </button>
          ))}
        </div>

        {/* after-effect after_kepala 4: panel terang + tombol kuning panah-bawah */}
        <div className="mind-exit" ref={exitRef}>
          <button type="button" className="mind-exit-btn" onClick={goNext} aria-label="Lanjut ke halaman berikutnya">
            <svg viewBox="0 0 24 24" fill="none" stroke="#121212" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 4v16M6 14l6 6 6-6" />
            </svg>
          </button>
          <span className="mind-exit-txt">lanjut — masuk ke terminal ↓</span>
        </div>
      </div>
    </section>
  )
}

// ============================================================
// Konstanta & tipe untuk simulasi Kantor AI 3D — v6
// Layout open-office isometrik (referensi gambar user):
//   - utara (z-)  : meja rapat bulat + TV + server rack
//   - tengah      : pasangan meja kerja berhadap-hadapan
//   - timur       : pantry/espresso bar + kantor privat dhama
//   - selatan (z+): sudut PS5 + lounge sofa + tempat kucing
// Tanpa dinding kaca, tanpa lampu gantung — pandangan kamera bebas.
// ============================================================

export type CharacterId = 'dhama' | 'claude' | 'zai' | 'chatgpt'

export type ActivityType =
  | 'working'      // duduk di kursi, bekerja di PC
  | 'walking'      // berjalan menuju tujuan
  | 'meeting'      // duduk di meja rapat bulat
  | 'presenting'   // presenter berdiri depan TV
  | 'coffee'       // berdiri di espresso bar
  | 'patrolling'   // manager berkeliling area
  | 'thinking'     // berdiri sebentar, berpikir
  | 'gaming'       // duduk di beanbag, main PS5
  | 'watching'     // menonton teman bermain PS5
  | 'petting'      // mengelus kucing
  | 'window'       // berdiri menatap jendela

export interface CharacterInfo {
  id: CharacterId
  name: string
  role: string
  shirt: string
  pants: string
  hair: string
  skin: string
  accent: string      // hanya detail kecil kostum; label tetap monokrom
  scale: number
  manager: boolean
  accessory: 'tie' | 'glasses' | 'headphones' | 'none'
}

export const CHARACTERS: CharacterInfo[] = [
  {
    id: 'dhama',
    name: 'dhama',
    role: 'Manager',
    shirt: '#3a4152',
    pants: '#2b2f3a',
    hair: '#231c15',
    skin: '#f0c49a',
    accent: '#f0b429',
    scale: 1.06,
    manager: true,
    accessory: 'tie',
  },
  {
    id: 'claude',
    name: 'claude',
    role: 'AI Engineer',
    shirt: '#d97757',
    pants: '#4d4653',
    hair: '#33241c',
    skin: '#f3cba4',
    accent: '#e8825c',
    scale: 1.0,
    manager: false,
    accessory: 'none',
  },
  {
    id: 'zai',
    name: 'z.ai',
    role: 'ML Researcher',
    shirt: '#8b5cf6',
    pants: '#3d3a47',
    hair: '#1f1a24',
    skin: '#e8b98d',
    accent: '#c084fc',
    scale: 0.97,
    manager: false,
    accessory: 'glasses',
  },
  {
    id: 'chatgpt',
    name: 'chatgpt',
    role: 'Prompt Specialist',
    shirt: '#159d76',
    pants: '#43414b',
    hair: '#2d2118',
    skin: '#f5d0ad',
    accent: '#34c78f',
    scale: 0.99,
    manager: false,
    accessory: 'headphones',
  },
]

// ---------- Dimensi ruangan ----------
export const ROOM = {
  W: 26,      // sumbu x: -13 .. 13
  D: 20,      // sumbu z: -10 .. 10
  H: 3.6,
}

// ---------- Posisi kerja (x, z) ----------
export interface Workspot {
  desk: [number, number]
  seat: [number, number]
  yaw: number // arah hadap saat duduk (yaw 0 = menghadap +z)
}

// Pasangan meja saling berhadapan di tengah ruangan (gaya gambar referensi)
export const WORKSPOTS: Record<CharacterId, Workspot> = {
  claude: { desk: [-6.0, -2.3], seat: [-6.0, -3.25], yaw: 0 },
  zai: { desk: [-6.0, -0.7], seat: [-6.0, 0.25], yaw: Math.PI },
  chatgpt: { desk: [-2.4, -2.3], seat: [-2.4, -3.25], yaw: 0 },
  dhama: { desk: [10.9, 8.6], seat: [10.9, 9.55], yaw: Math.PI },
}

// Meja kosong (hanya dekorasi, tetap punya PC animatif)
export const DECOR_DESKS: { desk: [number, number]; yaw: number; kind: 'chart' | 'email' }[] = [
  { desk: [-2.4, -0.7], yaw: Math.PI, kind: 'email' },
  { desk: [-9.6, -2.3], yaw: 0, kind: 'chart' },
]

// ---------- Kantor privat dhama (dinding pendek, tak menghalangi kamera) ----------
export const MANAGER_ROOM = {
  minX: 7.4, maxX: 13, minZ: 3.0, maxZ: 10,
  wallH: 1.15,
  doorOut: [9.5, 2.1] as [number, number],
  doorIn: [9.5, 4.0] as [number, number],
}

export function inManagerRoom(x: number, z: number): boolean {
  return x > MANAGER_ROOM.minX && z > MANAGER_ROOM.minZ
}

// ---------- Ruang server khusus (sudut barat-laut) ----------
export const SERVER_ROOM = {
  minX: -12.85, maxX: -9.35, minZ: -9.75, maxZ: -6.45,
  wallH: 1.6,
  // pintu di dinding timur (celah z -8.6 .. -7.4), menghadap koridor
  door: [-9.35, -8.0] as [number, number],
}

export function inServerRoom(x: number, z: number): boolean {
  return x < SERVER_ROOM.maxX && z < SERVER_ROOM.maxZ
}

// ---------- Ruang rapat (meja bulat besar, utara) ----------
export const MEETING = {
  tableCenter: [7.5, -5.2] as [number, number],
  tableR: 2.05,
  seats: {
    // sisi selatan meja, menghadap utara ke TV
    // (posisi kursi HARUS di luar collider meja: jarak dari pusat > 2.43)
    claude: { pos: [5.6, -3.4] as [number, number], yaw: 2.33 },
    zai: { pos: [7.5, -2.6] as [number, number], yaw: Math.PI },
    chatgpt: { pos: [9.4, -3.4] as [number, number], yaw: -2.33 },
  },
  // presenter di sisi utara meja, menghadap selatan ke tim
  present: { pos: [7.5, -7.75] as [number, number], yaw: 0 },
  // kursi dekorasi mengelilingi meja
  decorChairs: (() => {
    const angles = [0.5, -0.5, 2.6] // radian dari utara
    const cx = 7.5, cz = -5.2, r = 2.75
    return angles.map((a) => ({
      pos: [cx + r * Math.sin(a), cz - r * Math.cos(a)] as [number, number],
      yaw: -a,
    }))
  })(),
}

// TV presentasi di dinding belakang (utara)
export const MEETING_TV = { pos: [7.5, 2.55, -9.62] as [number, number, number] }

// ---------- Sudut PS5 (selatan-tengah) ----------
// TV besar di atas meja media menempel dinding selatan,
// dua beanbag menghadap TV, konsol PS5 berdiri di samping TV.
export const PS5 = {
  tv: { pos: [-5.4, 9.42] as [number, number] },
  gamer: { pos: [-5.95, 7.5] as [number, number], yaw: 0.06 },
  watcher: { pos: [-4.35, 7.42] as [number, number], yaw: 0.15 },
}

// ---------- Kucing kantor ("mochi") ----------
export const CAT = {
  home: [-2.4, 9.0] as [number, number],   // tempat tidur kucing
  yarn: [-3.15, 8.25] as [number, number], // bola benang mainan
  petSpot: [-2.4, 8.28] as [number, number], // spot karakter mengelus
  speed: 1.15,
  roam: [
    [-1.0, 6.3], [1.2, 2.0], [-4.5, 3.2],
    [-6.0, 2.0], [-1.0, 4.5], [0.5, 7.8],
  ] as [number, number][],
}

// ---------- Espresso bar / pantry (timur-tengah) ----------
export const COFFEE = {
  stand: { pos: [11.4, 0.15] as [number, number], yaw: Math.PI / 2 },
  machine: [12.42, 0.1] as [number, number],
}

// Spot dhama menatap jendela belakang
export const WINDOW_SPOT = { pos: [0.5, -8.6] as [number, number], yaw: Math.PI }

// Titik patroli manager
export const PATROL_POINTS: [number, number][] = [
  [-6.0, -3.6],
  [-2.4, -3.6],
  [3.4, 2.0],
  [-5.5, 3.9],
  [9.5, 2.1],
  [11.3, 0.5],
]

// ---------- COLLIDERS: hambatan fisik untuk pathfinding & dorongan tabrakan ----------
export type Collider =
  | { kind: 'rect'; x: number; z: number; hx: number; hz: number }
  | { kind: 'circle'; x: number; z: number; r: number }

const rect = (x: number, z: number, hx: number, hz: number): Collider => ({ kind: 'rect', x, z, hx, hz })
const circ = (x: number, z: number, r: number): Collider => ({ kind: 'circle', x, z, r })

export const COLLIDERS: Collider[] = [
  // meja kerja (5)
  rect(-6.0, -2.3, 0.85, 0.45),
  rect(-6.0, -0.7, 0.85, 0.45),
  rect(-2.4, -2.3, 0.85, 0.45),
  rect(-2.4, -0.7, 0.85, 0.45),
  rect(-9.6, -2.3, 0.85, 0.45),
  // meja rapat bulat + kursi dekorasi
  // (kursi rapat TANPA collider: posisi tersebut adalah titik duduk karakter)
  circ(7.5, -5.2, 2.15),
  ...MEETING.decorChairs.map((c) => circ(c.pos[0], c.pos[1], 0.34)),
  // meja media PS5 (TV) menempel dinding selatan
  rect(-5.4, 9.5, 1.3, 0.34),
  // konsol PS5 berdiri di lantai samping meja media
  circ(-3.95, 9.62, 0.2),
  // tempat tidur kucing
  circ(-2.4, 9.0, 0.42),
  // lounge
  rect(-11.9, 5.2, 0.55, 1.1),
  rect(-8.2, 9.3, 1.05, 0.5),
  rect(-11.0, 7.7, 0.5, 0.5),
  circ(-10.2, 6.1, 0.5),
  // ruang server: dinding (celah pintu di dinding timur z -8.6..-7.4)
  rect(-12.85, -8.1, 0.1, 1.75),      // barat
  rect(-11.1, -9.75, 1.85, 0.1),      // utara
  rect(-11.1, -6.45, 1.85, 0.1),      // selatan
  rect(-9.35, -9.175, 0.1, 0.575),    // timur segmen A (utara pintu)
  rect(-9.35, -6.925, 0.1, 0.475),    // timur segmen B (selatan pintu)
  // rak server di dalam ruangan
  rect(-12.35, -9.1, 0.45, 0.46),
  rect(-12.35, -8.0, 0.45, 0.46),
  rect(-12.35, -6.9, 0.45, 0.46),
  // pantry
  rect(12.45, 0.6, 0.55, 1.45),
  rect(12.55, 2.35, 0.42, 0.42),
  rect(12.55, -1.6, 0.32, 0.32),
  circ(10.55, 1.9, 0.62),
  circ(10.55, 1.12, 0.34),
  circ(10.55, 2.68, 0.34),
  // kantor dhama (collider pas dengan visual: koridor belakang meja tetap lewat)
  rect(10.9, 8.6, 1.05, 0.42),
  rect(12.4, 6.4, 0.5, 0.8),
  rect(8.3, 9.6, 0.72, 0.18),
  rect(12.55, 3.6, 0.4, 0.42),
  // tanaman & lampu berdiri
  circ(3.4, -9.15, 0.36),
  circ(-3.4, 9.3, 0.36),
  circ(12.6, -8.9, 0.36),
  circ(-12.4, 2.8, 0.36),
  circ(-3.9, -8.7, 0.36),
  circ(-10.7, 1.1, 0.3),
  circ(4.3, 8.9, 0.3),
]

// ---------- GRAPH node untuk pathfinding (BFS) ----------
export const NAV_NODES: [number, number][] = [
  // koridor utama barat-timur (z = 2.0)
  [-11.0, 2.0], [-8.6, 2.0], [-6.0, 2.0], [-2.0, 2.0], [1.2, 2.0], [3.4, 2.0], [6.6, 2.0], [9.5, 2.0],
  // pintu kantor dhama
  [9.5, 4.0], [9.3, 6.6], [9.4, 9.4], [11.6, 9.38],
  // jalur utara (jendela, z = -4.3)
  [-11.0, -4.3], [-8.6, -4.3], [-4.0, -4.3], [0.5, -4.3], [3.6, -4.3],
  // ruang server (masuk lewat pintu timur)
  [-11.0, -7.9], [-11.2, -7.2],
  // jalur jendela & sisi utara meja rapat
  [0.5, -6.6], [0.5, -8.4], [-4.0, -8.0], [-8.6, -8.0],
  [3.6, -7.0], [3.6, -8.5], [5.6, -8.5], [6.2, -8.3],
  // pendekatan kursi rapat
  [4.7, -2.6], [6.6, -2.3], [9.7, -2.5],
  // selatan: lounge & sudut PS5
  [-11.0, 3.3], [-9.0, 4.6], [-8.6, 7.9], [-5.6, 3.5], [-2.6, 4.6], [-1.0, 6.3],
  [-1.4, 8.4], [1.4, 8.4], [4.0, 7.6], [6.4, 7.4], [6.4, 4.6], [6.4, 3.0],
  [-3.2, 6.4], [-4.2, 8.3],
  // pantry
  [9.5, 0.0], [8.0, 0.0],
]

// ---------- Frasa dialog (Bahasa Indonesia) ----------
export const PHRASES = {
  meetingStart: [
    'Ayo rapat! Kita bahas progress minggu ini.',
    'Semua ke meja rapat, yuk!',
    'Waktunya sync hasil mingguan.',
  ],
  presenting: [
    'Ini roadmap kita bulan depan.',
    'Target sprint: latency turun 30%!',
    'Fitur baru harus rilis minggu ini.',
    'Lihat grafik di TV — pertumbuhan solid.',
    'Ada pertanyaan soal arsitekturnya?',
  ],
  meetingReply: [
    'Siap, saya handle modul reasoning.',
    'Progress saya sudah 80% nih.',
    'Setuju, tapi perlu cek benchmark dulu.',
    'Ide bagus! Saya catat ya.',
    'Latensi inference sudah turun kok.',
  ],
  working: [
    'Ketik... ketik... kode harus jalan.',
    'Hmm, bug ini tricky sekali.',
    'Push dulu ke branch baru.',
    'Prompt ini harus lebih efisien.',
    'Deadline besok, semangat!',
  ],
  coffee: [
    'Kopi dulu, biar fokus.',
    'Espresso terbaik di kantor ini.',
    'Recharge dulu 5 menit.',
    'Butuh kafein untuk debugging.',
  ],
  patrol: [
    'Kerja bagus, tim!',
    'Semangat, jangan lupa push ya.',
    'Ada kendala apa-apa hari ini?',
    'Meja kalian rapi semua, mantap.',
  ],
  window: [
    '...ide untuk produk berikutnya...',
    'Cuaca bagus buat shipping fitur.',
    'Tim tahun ini luar biasa.',
  ],
  gaming: [
    'Momen ini, momen ini...',
    'Aduh, salah gerak!',
    'Satu ronde lagi, serius!',
    'Rekor baruku hancur...',
  ],
  watching: [
    'Wah, bagus gerakannya!',
    'Gantian dong, aku pengen main!',
    'Awas, ada musuh di belakang!',
  ],
  petting: [
    'Mochi kalian gemuk sekali...',
    'Bulunya lembut banget.',
    'Siapa yang ngasih makan siang tadi?',
    'Kucing paling santai di kantor ini.',
  ],
  pardon: [
    'Permisi, lewat dulu ya!',
    'Oops, maaf!',
    'Izin sebentar...'
  ],
}

export function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

// ---------- Label status untuk HUD ----------
export const STATUS_LABEL: Record<ActivityType, string> = {
  working: 'Bekerja di PC',
  walking: 'Sedang berjalan...',
  meeting: 'Ikut rapat tim',
  presenting: 'Memimpin rapat',
  coffee: 'Ngopi di espresso bar',
  patrolling: 'Mengawasi area',
  thinking: 'Berpikir...',
  gaming: 'Main PS5',
  watching: 'Nonton teman main',
  petting: 'Mengelus kucing',
  window: 'Menatap jendela',
}

export const WALKING_LABEL: Record<ActivityType, string> = {
  working: 'Kembali ke meja...',
  walking: 'Sedang berjalan...',
  meeting: 'Menuju meja rapat...',
  presenting: 'Menuju meja rapat...',
  coffee: 'Menuju espresso bar...',
  patrolling: 'Berjalan keliling...',
  thinking: 'Berjalan sebentar...',
  gaming: 'Menuju sudut PS5...',
  watching: 'Mengajak nonton...',
  petting: 'Menuju kucing...',
  window: 'Menuju jendela...',
}

// ---------- Jalur robot pembersih (OB) ----------
export const OB = {
  speed: 0.8,
  start: [-10.9, 2.0] as [number, number],
}

export const OB_WAYPOINTS: [number, number][] = [
  [-10.9, 2.0], [-8.6, 2.0], [-6.0, 2.0], [-2.0, 2.0], [1.2, 2.0], [3.4, 2.0],
  [3.6, -1.0], [3.6, -4.3], [0.5, -4.3], [0.5, -6.6], [0.5, -8.4],
  [-4.0, -8.0], [-8.6, -8.0],
  // masuk ruang server lewat pintu lalu keluar lagi
  [-11.0, -7.9], [-11.2, -7.2], [-11.0, -7.9], [-8.6, -8.0],
  [-8.6, -4.3], [-11.0, -4.3], [-11.0, -1.2],
  [-11.0, 2.0], [-11.0, 3.3], [-9.0, 4.6], [-8.6, 7.9], [-5.0, 8.5],
  [-1.4, 8.4], [1.4, 8.4], [4.0, 7.6], [6.4, 7.4], [6.4, 4.6], [6.4, 3.0],
  [-3.2, 6.4], [-4.2, 8.3],
  [9.5, 2.6], [9.5, 4.0],
  // sisi barat kantor dhama (koridor bebas, hindari meja & rak buku)
  [8.6, 5.4], [8.6, 7.2], [8.6, 8.6], [9.5, 4.0], [9.5, 2.0], [6.6, 2.0],
  [9.6, 0.3], [8.0, 0.0], [3.4, 2.0], [1.2, 2.0], [-2.0, 2.0], [-6.0, 2.0],
]

export function obZoneName(x: number, z: number): string {
  if (x > 7.4 && z > 3.0) return 'kantor dhama'
  if (x < -9.2 && z < -6.3) return 'ruang server'
  if (z < -3.0) return 'area rapat & jendela'
  if (z > 3.0) return 'lounge & sudut PS5'
  return 'area kerja'
}

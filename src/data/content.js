/* ==========================================================================
   DHAMA — content data (diport dari portfolio v14, disusun ulang untuk v18)
   ========================================================================== */

export const PERSON = {
  name: 'Dhama Shidqi Putra',
  first: 'DHAMA',
  roles: [
    'crafting smart interfaces',
    'building AI things in python',
    'flutter ui experiments',
    'fixing networks @ fisipol ugm'
  ],
  location: 'Yogyakarta, ID',
  school: 'Universitas Gadjah Mada',
  email: 'dhama@gmail.com',
  github: 'https://github.com/DHAMA29',
  instagram: 'https://instagram.com/dhamzka_',
  cv: 'https://github.com/DHAMA29/CV'
}

/* ---------- 8 proyek pilihan ---------- */
export const PROJECTS = [
  {
    id: 'gamaspace',
    cat: 'web',
    catLabel: 'WEB APP',
    title: 'Gamaspace',
    desc: 'Sistem peminjaman fasilitas kampus — static site (HTML, CSS, vanilla JS) dengan data di online database.',
    tags: ['JavaScript', 'HTML', 'CSS'],
    stack: 'HTML · CSS · Vanilla JavaScript · Online DB',
    list: [
      'Campus facility listing & booking flow',
      'Data persisted to an online database',
      'Ships as a pure static site — no backend framework'
    ],
    repo: 'https://github.com/DHAMA29/booking_room',
    dev: 'laptop',
    visual: 'gamaspace',
    accent: '#FFD400'
  },
  {
    id: 'future-journal',
    cat: 'web',
    catLabel: 'WEB APP',
    title: 'Future Journal',
    desc: 'Trading journal untuk Crypto Futures & Forex, dengan ticker harga real-time dari TradingView.',
    tags: ['HTML', 'JavaScript', 'TradingView'],
    stack: 'HTML · JavaScript · TradingView',
    list: [
      'Trade journaling for Crypto Futures & Forex',
      'Real-time price ticker via TradingView widget',
      'Position notes & trade history in one dashboard'
    ],
    repo: 'https://github.com/DHAMA29/Future-Journal',
    dev: 'laptop',
    visual: 'journal',
    accent: '#06B6D4'
  },
  {
    id: 'mexc-bot',
    cat: 'ai',
    catLabel: 'AI & PYTHON',
    title: 'MEXC Trading Bot',
    desc: 'Backend service untuk trading otomatis di MEXC Futures dengan machine learning real-time & eksekusi order otomatis.',
    tags: ['Python', 'Machine Learning', 'API'],
    stack: 'Python · Machine Learning · MEXC API',
    list: [
      'Real-time machine learning trading signals',
      'Automated order execution on MEXC Futures',
      'Runs as a persistent Python backend service'
    ],
    repo: 'https://github.com/DHAMA29/algorithm',
    dev: 'terminal',
    visual: 'bot',
    accent: '#1E45FC'
  },
  {
    id: 'lirik',
    cat: 'ai',
    catLabel: 'AI & PYTHON',
    title: 'Lirik Animator',
    desc: 'Lirik animasi untuk file MP3 dengan efek visual menarik — menyinkronkan suara dan gerak dalam Python.',
    tags: ['Python', 'Audio', 'Animation'],
    stack: 'Python · Audio Processing',
    list: [
      'Loads MP3 files & syncs lyrics to audio',
      'Animated, attractive visual effects',
      'Sound and motion combined — all in Python'
    ],
    repo: 'https://github.com/DHAMA29/lirik-python',
    dev: 'phone',
    visual: 'lirik',
    accent: '#DB2777'
  },
  {
    id: 'lonika',
    cat: 'web',
    catLabel: 'WEB APP',
    title: 'Project Lonika',
    desc: 'Aplikasi web full-feature dengan Laravel & Blade — penyelaman terdalamku ke backend PHP.',
    tags: ['Laravel', 'Blade', 'PHP'],
    stack: 'PHP · Laravel · Blade',
    list: [
      'Full-stack web app with Laravel & Blade',
      'Routing, migrations & Blade templating',
      'My deepest dive into PHP backends'
    ],
    repo: 'https://github.com/DHAMA29/project-lonika',
    dev: 'laptop',
    visual: 'lonika',
    accent: '#F97316'
  },
  {
    id: 'orders',
    cat: 'cpp',
    catLabel: 'C++',
    title: 'Orders On Table',
    desc: 'Sistem pemesanan makanan & minuman restoran — mini project tim C++ dengan nomor meja dan billing live.',
    tags: ['C++', 'OOP', 'Team Project'],
    stack: 'C++ · OOP · Team Project',
    list: [
      'Table numbers & F&B menu ordering flow',
      'Live billing calculation per table',
      'Built as a team C++ mini project'
    ],
    repo: 'https://github.com/DHAMA29/mini-project',
    dev: 'laptop',
    visual: 'orders',
    accent: '#0F7B6C'
  },
  {
    id: 'mikrotik',
    cat: 'network',
    catLabel: 'NETWORKING',
    title: 'MikroTik Hotspot Login',
    desc: 'Halaman login hotspot MikroTik kustom (login & alogin) — mempersonalisasi pengalaman masuk jaringan.',
    tags: ['MikroTik', 'Hotspot', 'HTML'],
    stack: 'MikroTik · Hotspot · HTML',
    list: [
      'Custom login & alogin hotspot pages',
      'Personalized network entry branding',
      'Deployable to MikroTik routers'
    ],
    repo: 'https://github.com/DHAMA29/MIKROTIK',
    dev: 'phone',
    visual: 'mikrotik',
    accent: '#C2410C'
  },
  {
    id: 'helpage',
    cat: 'web',
    catLabel: 'WEB APP',
    title: 'Helpage + Chatbot',
    desc: 'Landing page help-center yang di-upgrade dengan chatbot terintegrasi — front-end JavaScript dengan styling SCSS.',
    tags: ['JavaScript', 'Chatbot', 'SCSS'],
    stack: 'JavaScript · Chatbot · SCSS',
    list: [
      'Help-center landing page',
      'Integrated chatbot widget',
      'Styled with SCSS'
    ],
    repo: 'https://github.com/DHAMA29/Helpage',
    dev: 'phone',
    visual: 'helpage',
    accent: '#7C3AED'
  }
]

export const FILTERS = [
  { key: 'all', label: 'all', count: 8 },
  { key: 'web', label: 'web', count: 4 },
  { key: 'ai', label: 'ai & python', count: 2 },
  { key: 'cpp', label: 'c++', count: 1 },
  { key: 'network', label: 'networking', count: 1 }
]

/* ---------- journey — 6 pemberhentian ---------- */
export const JOURNEY = [
  {
    step: '01',
    flag: 'Start',
    icon: 'spark',
    title: 'The First Spark',
    desc: 'IT student di SMKN 2 Pengasih, Yogyakarta — rasa penasaran pada cara kerja komputer berubah menjadi baris kode pertama.',
    tag: 'IT Major · Yogyakarta',
    accent: '#1E45FC'
  },
  {
    step: '02',
    icon: 'code',
    title: 'Web Foundations',
    desc: 'Situs statis dengan HTML, CSS & vanilla JS di GitHub Pages — termasuk situs booking ruang kampus dan help-center.',
    tag: 'HTML · CSS · JavaScript',
    accent: '#06B6D4'
  },
  {
    step: '03',
    icon: 'server',
    title: 'Into the Backend',
    desc: 'Project Lonika — aplikasi Laravel & Blade penuh dan penyelaman terdalamku ke PHP — plus sistem pemesanan restoran C++ bareng tim.',
    tag: 'PHP · Laravel · C++',
    accent: '#DB2777'
  },
  {
    step: '04',
    icon: 'brain',
    title: 'Python & AI',
    desc: 'Trading MEXC futures otomatis dengan machine learning real-time, dan animator lirik audio-visual — keduanya dalam Python.',
    tag: 'Python · Machine Learning',
    accent: '#FFD400'
  },
  {
    step: '05',
    icon: 'wrench',
    title: 'Real-World IT',
    desc: 'Magang IT Support di FISIPOL UGM — troubleshooting, instalasi software & jaringan MikroTik, plus halaman login hotspot kustom.',
    tag: 'Internship · MikroTik',
    accent: '#F97316'
  },
  {
    step: '06',
    flag: 'Now',
    icon: 'flag',
    title: 'You Are Here',
    desc: '20 public repo sejak 2025 — dan portofolio ini sendiri. Pemberhentian berikutnya: AI & Flutter lebih dalam. Jalannya masih panjang.',
    tag: 'Open to internship',
    accent: '#FF3B30'
  }
]

/* ---------- skill ular (mind) — urutan kemunculan ----------
   anchor (a) = posisi kepala ular sebagai fraksi dari viewBox ZOOM.
   v22: kepala kini jauh LEBIH BESAR (zoom lebih dekat) — anchor pita
   ular disesuaikan: digeser keluar supaya tidak menimpa wajah. */
export const SKILLS = [
  { name: 'Python',       color: '#1E45FC', a: [0.06, 0.10], desc: 'ML & otomatisasi' },
  { name: 'Dart',         color: '#7C3AED', a: [0.94, 0.09], desc: 'bahasa di balik Flutter' },
  { name: 'JavaScript',   color: '#F5C518', a: [0.03, 0.34], desc: 'web interaktif' },
  { name: 'Flutter',      color: '#06B6D4', a: [0.99, 0.34], desc: 'UI lintas platform' },
  { name: 'HTML & CSS',   color: '#FF5A5F', a: [0.03, 0.58], desc: 'fondasi tampilan' },
  { name: 'PHP & Laravel',color: '#DB2777', a: [0.97, 0.60], desc: 'backend & API' },
  { name: 'Git & GitHub', color: '#F97316', a: [0.14, 0.87], desc: 'version control' },
  { name: 'MikroTik',     color: '#C2410C', a: [0.86, 0.88], desc: 'jaringan & routing' },
  { name: 'Keep Learning',color: '#FFD400', a: [0.52, 0.035], desc: 'selalu belajar', star: true }
]

/* ---------- my little book — v38: BERUBAH FUNGSI jadi HALAMAN HIGHLIGHT:
     buku foto hidup — tiap halaman = 1 foto + desk singkat (revisi user:
     "hapus highlight, halaman buku berganti fungsi jadi highlight, buku
     berisi foto dan desk singkat, animasi seperti zoom") ---------- */
export const BOOK_PAGES = {
  cover: { title: 'My Little\nBook', vol: 'highlight — foto & cerita' },
  pages: [
    { num: '01', photo: 'k1', title: 'juara 1 — cbki', text: 'Bisnis digital SMK 2025. Dari kelas ke panggung: trofi pertama turun ke tangan.' },
    { num: '02', photo: 'k2', title: 'trofi di tangan', text: 'SMKN 2 Pengasih · 2025 — capek latihan, hasilnya manis.' },
    { num: '03', photo: 'k3', title: 'pialanya aman', text: 'CBKI · bisnis digital — bukti kerja tim tidak sia-sia.' },
    { num: '04', photo: 'sim', title: 'dhama shidqi putra', text: 'Yogyakarta — 2026. Gulat backend & jaringan; magang it support @ fisipol ugm.' }
  ],
  last: {
    num: '05',
    title: 'Now —\nyou know me.',
    text: 'Thinks in code, dreams in UI. Always learning — always building.',
    hint: 'lanjut gulir — ajak aku bikin sesuatu ↓'
  }
}

/* ---------- terminal ---------- */
export const TERMINAL_BOOT = [
  'connecting to dhama-os v18.0 ...',
  'access granted.',
  'siapa sih saya? ketik "help" untuk membongkar misterinya.'
]

export const TERMINAL_PROJECTS = PROJECTS.map((p) => [
  p.title,
  p.desc.split('—')[0].trim().toLowerCase().replace(/\.$/, '')
])

/* ---------- marquee ---------- */
export const MARQUEE_A = {
  top: ['CRAFTING SMART INTERFACES', 'AI & ML', 'FLUTTER UI', 'WEB DEVELOPMENT', 'IT SUPPORT', 'MIKROTIK'],
  bottom: ['DHAMA SHIDQI PUTRA', 'YOGYAKARTA', 'OPEN TO INTERNSHIP', 'KEEP LEARNING', '20+ PUBLIC REPOS']
}

export const MARQUEE_B = {
  top: ["LET'S WORK TOGETHER", 'SAY HI', "LET'S BUILD SOMETHING", 'JUST SCROLL'],
  bottom: ['GITHUB @DHAMA29', 'OPEN TO INTERNSHIP', 'DHAMA SHIDQI PUTRA', 'YOGYAKARTA']
}

export const MARQUEE_MIND = {
  top: ['PYTHON', 'DART', 'JAVASCRIPT', 'FLUTTER', 'LARAVEL', 'MIKROTIK'],
  bottom: ['GIT & GITHUB', 'HTML & CSS', 'KEEP LEARNING', 'AI & ML', 'NETWORKING']
}

/* ---------- about me (v23 — teks baru, gaya banner + dunia bawah laut) ---------- */
export const ABOUT = {
  line: {
    aria: "Hi! I'm a Software Engineering student at Gadjah Mada University.",
    lead: "Hi! I'm a",
    key: 'Software Engineering',
    mid: 'student at',
    it: 'Gadjah Mada University',
    end: '.'
  }
  /* v32: stats (20 repos / 6 languages / 4 focus areas) DIHAPUS dari
     halaman about atas permintaan user */
}

/* ---------- highlight (v37 — PENERBANGAN MALAM: pesawat men-towing
   "foto hidup saya" melintasi langit malam; foto berkembang jadi
   BERWARNA saat pesawat melintasinya; akhir: landing → fajar putih) ---------- */
export const HIGHLIGHTS = {
  tag: 'bab 02 — highlight',
  hint: 'gulir — pesawat men-towing fotonya →',
  intro: 'foto hidup saya — ditowing lewat malam',
  frames: [
    {
      kind: 'photo',
      src: 'k1',
      frame: 'f.01',
      caption: 'juara 1 — cbki smk 2025',
      note: 'bisnis digital · 2025',
      rot: -2.4
    },
    {
      kind: 'photo',
      src: 'k2',
      frame: 'f.02',
      caption: 'trofi di tangan',
      note: 'smkn 2 pengasih · 2025',
      rot: 2
    },
    {
      kind: 'photo',
      src: 'k3',
      frame: 'f.03',
      caption: 'pialanya aman',
      note: 'cbki · bisnis digital',
      rot: -1.6
    },
    {
      kind: 'icon',
      icon: 'code',
      frame: 'f.04',
      caption: '20+ public repos',
      note: 'github @dhama29 · 2025',
      rot: 2.2
    },
    {
      kind: 'icon',
      icon: 'wrench',
      frame: 'f.05',
      caption: 'magang it support',
      note: 'fisipol ugm · mikrotik',
      rot: -2
    },
    {
      kind: 'meta',
      frame: 'f.06',
      caption: 'this site',
      note: 'kamu sedang menontonnya',
      rot: 1.8
    }
  ],
  tail: 'penerbangan berikutnya — bareng kamu?',
  endNote: 'landing · terus gulir — fajar menjelang ↓'
}

/* ---------- sim card — template SIM Bikini Bottom (v18; v26 layout
   meniru kartu lisensi pada gambar referensi: strip oranye di atas,
   foto + tanda tangan kiri, baris field kanan) ---------- */
export const SIM = {
  titleTop: 'BIKINI BOTTOM',
  titleSub: 'DRIVER LICENSE',
  classVal: 'S',
  expires: '02-29-28',
  dob: '07-14-86',
  licNo: 'A 292026',
  name: 'DHAMA SHIDQI PUTRA',
  addr: 'SMKN 2 PENGASIH',
  city: 'YOGYAKARTA, INDONESIA',
  sex: 'M',
  hair: 'BLACK',
  eyes: 'BROWN',
  ht: '0-04',
  wt: '1 OZ',
  contacts: [
    ['IG:', 'dhamzka_', 'Mail:', 'dhama@gmail.com'],
    ['GitHub:', 'DHAMA29', 'CV:', 'DHAMA29/CV']
  ],
  sign: 'SpongeBob SquarePants',
  stampArc: 'BIKINI BOTTOM · DMV ·',
  stampMid: 'BB'
}

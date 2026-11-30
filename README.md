# DHAMA — Interactive Portfolio (v47)

Portofolio interaktif milik **Dhama Shidqi Putra** (DHAMA29).
React 18 + Vite 5 + Framer Motion + Lenis + three.js (lazy) +
React Three Fiber/drei/zustand (hanya di chunk kantor 3D).

## Perubahan v47 (revisi user: "super ringan, jangan pangkas apapun —
optimalkan teknologinya" + "3d kantor ai buat lebih ringan namun jangan
blur, buat lebih jernih dan smooth")

1. **SUPER RINGAN, FITUR UTUH** — mesin build dioptimalkan, nol elemen
   /animasi/halaman dipangkas:
   - **Minify terser** (2 pass) + `drop_console`/`drop_debugger` — semua
     log debug tidak ikut ke produksi; JS ±5% lebih kecil.
   - **Vendor chunk** `react-vendor` / `motion-vendor` / `lenis-vendor` —
     pustaka dipisah dari kode app agar cache browser jangka panjang
     (revisi app tidak menggugurkan cache pustaka) + unduhan paralel.
   - **Foto tetap JPG asli** (kenangan×3 + sim — sudah terkompresi
     optimal sejak v39): kompatibel 100% dengan repo & build Vercel.
   - Arsitektur lazy tetap: bundel utama bebas three.js; dunia kantor,
     Walker3D, SnakeGame & WorkDetail tetap chunk on-demand.
2. **KANTOR AI 3D: LEBIH RINGAN + LEBIH JERNIH, NOL BLUR** —
   - **Bayangan PCF** (`shadows="percentage"`) menggantikan PCFSoft:
     tepi bayangan lebih tajam dan lebih murah di GPU, plus
     `shadow-normalBias` pembersih artefak.
   - **Anisotropy 8 untuk SEMUA tekstur prosedural** (poster, label
     nama, bubble, zzz, steam — sebelumnya 1.0): permukaan terlihat
     TAJAM saat kamera sudut/miring — lawan dari blur.
   - **GL `stencil:false` & `alpha:false`** — buffer GPU lebih hemat;
     antialias penuh tetap ON + DPR adaptif bias-sharp (sampai 2.0)
     dari v46 tetap dipertahankan.
   - Simulasi, karakter, lampu, siang/malam, kamera — semua utuh.

## Perubahan v46 (revisi user: "masukkan 3d ini ketika klik see me now")

1. **SEE ME NOW → KANTOR AI 3D** — tombol kubus di peta akhir (yang sejak
   v41 hanya menampilkan catatan "3d office — sedang dibangun") kini
   BENAR-BENAR membuka **kantor AI 3D** (kantor-ai-3d v9) sebagai overlay
   layar penuh:
   - **Dunia**: kantor isometrik open-office — meja rapat bulat + TV
     presentasi berjalan, pasangan meja kerja ber-PC, kantor privat
     dhama, sudut PS5 + beanbag, pantry espresso, lounge sofa, ruang
     server, papan nama & poster.
   - **Penghuni hidup**: tim AI **dhama** (manager), **claude**,
     **z.ai**, **chatgpt** — berjalan, bekerja, rapat, mempresentasikan,
     ngopi, main PS5, mengelus kucing; plus **robot OB** pembersih
     ruangan & kucing kantor **mochi**.
   - **Kamera**: preset (kantor/rapat/dhama/ps5/server/atas), intro
     sinematik, tween easeInOutQuint, ikuti karakter/robot/kucing,
     OrbitControls penuh (drag/zoom/pan/putar otomatis), klik karakter
     untuk fokus.
   - **Siang/malam**: mode auto mengikuti jam dunia nyata — lampu hangat
     menyala otomatis saat malam (atau paksa siang/malam).
   - **HUD**: digayakan portfolio — font mono, panel gelap solid TANPA
     backdrop-blur, aksen kuning #ffd400: header + jam dinding + LIVE,
     panel Tim AI (klik = fokus kamera), feed Aktivitas, toolbar preset &
     lampu, hint kontrol, tombol **TUTUP/Esc** kembali ke portfolio;
     mobile: panel bawah (sheet).
2. **PORT TEKNIK** — kode v9 (Next.js 16/React 19/TSX) diport ke
   portfolio (React 18/Vite): file dunia di `src/office/`
   (`OfficeScene`, `Room`, `Furniture`, `Character`, `Cat`, `Robot`,
   `Director`, `sim`, `textures`, `night`, `presentation`, `ps5`,
   `click`, `store`, `constants`) — verbatim (Vite mengompilasi .ts/.tsx
   langsung), hanya path alias Next.js diganti relatif; R3F v9 → **v8**
   (React 18) + drei v9 + zustand v4. Panel API key & gerbang sandi
   manager v9 tidak disertakan (butuh server Next.js, tak terpakai di
   situs statis). Klik dhama kini hanya memfokuskan kamera.
3. **PERF** — seluruh dunia 3D di-load **LAZY** (`OfficeOverlay` →
   `office/OfficeExperience` → `OfficeScene`): bundel utama TIDAK
   bertambah (CSS utama bahkan tak berubah hash); chunk terpisah:
   OfficeScene ±256KB + three module terpisah. Scroll portfolio
   dikunci selama overlay terbuka, dipulihkan saat ditutup.

## Perubahan v45 (3 revisi user)

1. **KONTAK — "WANT TO COLLABORATE?" + KOTAK LEBIH BESAR + ANIMASI LEBIH
   SMOOTH & LAMA** (revisi: "hilangkan fig. 01 — your next website dan gulir
   pelan sebagai gantinya ganti dengan text want to collaborate? lalu buat
   kotak lebih besar dan sketsa animasi lebih smooth dan lama"):
   - Teks **"fig. 01 — your next website"** (caption sketsa & stempel) dan
     **"gulir pelan — saya sedang mensketsa sesuatu"** DIHAPUS — diganti
     pertanyaan pembuka **"want to collaborate?"** (hint bawah panggung,
     memudar saat kursor datang menjawab; mode reduced mendapat versi
     statis di atas sketsa). Stempel finale kini hanya "shipped".
   - **Kotak lebih besar**: cap lebar 108svh → **120svh** (94vw→96vw,
     1400→1480px) — kotak kini ±75svh tinggi. Mobile 92vw → 94vw.
   - **Smooth & lama**: landasan gulir 520svh → **660svh** (+27% lebih
     panjang), pegas lebih lembut (mass 1.15 / stiffness 46 / damping 19 —
     tetap over-damped, nol goyangan), dan tiap goresan sketsa + isian
     tinta tombol kini ber-ease-out kubik (berangkat & mendarat lembut).
2. **MIND — LOGO ASLI BAHASA PEMROGRAMAN** (revisi: "pada animasi ular
   ubah logo disamping tulisan python dan lainnya menjadi logo asli bahasa
   pemrograman python svg"):
   - Ikon chip skill kini **logo resmi** (path SVG resmi + warna brand
     flat, tanpa gradasi): **Python dua-warna resmi** (#306998/#FFD43B),
     Dart #0175C2, JavaScript #F7DF1E, Flutter dua-warna (#54C5F8/#02569B),
     HTML5 #E34F26 + CSS3 #1572B6, PHP #777BB4 + Laravel #FF2D20,
     Git #F05032 + GitHub #181717, MikroTik, Keep Learning (bintang).
   - Chip teknologi ganda menampilkan pasangan logo berdampingan;
     animasi masuk kini pop memutar (bukan stroke-draw), hover tetap
     putih agar logo berwarna selalu terbaca.
3. **DEPLOY**: source di-push ke `github.com/DHAMA29/new-porto` & build
   via Vercel (framework Vite, `npm run build`, output `dist/`).

## Perubahan v44 (5 revisi user)

1. **WORKS — JARAK "more soon" & ARSIP GITHUB** (revisi: "berikan space
   pada text more soon … dan berikan juga jarak antara full archive on
   github dengan next page"):
   - Panel akhir `.sw-more` kini lega: jarak dari baris proyek terakhir
     ke "more soon." naik 46–84px → **84–150px** (terverifikasi 108px),
     jarak "more soon." ↔ tombol arsip 16–28px → **22–40px** (32px), dan
     jarak tombol arsip ke halaman berikutnya kini **118–226px**
     (terverifikasi 162px; dulu 0 + padding section saja).
2. **BOOK — JARAK KE SLIDE BERIKUTNYA** (revisi: "berikan jarak antara
   buku dengan next slide karena terlalu dekat"):
   - Section buku 320vh → **360vh** + buku selesai membuka lebih awal
     (progres 0.92 → **0.82**): sisa scroll menikmati spread akhir —
     jarak ke halaman kontak terverifikasi **327px @900px** (dulu 158px,
     2× lebih lega). Padding bawah panggung buku juga dinaikkan
     (30px → 44–72px) agar buku menjauh dari tepi bawah.
3. **KONTAK — KOTAK LEBIH SMOOTH + FINALE LEBIH BESAR & PADAT**
   (revisi: "buat animasi pada kotak kontak lebih smooth dan ketika
   sudah habis saya ingin tulisan lets make something lebih besar dan
   tidak ada space kosong … berikan jarak antara email dan copy email
   dengan text lets make something"):
   - **Smooth**: pegas progres lebih ringan & responsif + segmen dua-fase
     (kotak mundur & menutup) kini ber-ease-out kubik — mengalir, bukan
     linear berpatah. Jadwal animasi pasca-klik tetap utuh.
   - **FIX RUANG HANTU**: caption "fig. 01 — your next website" dulu
     membungkus jadi tumpukan ±117px saat kotak kolaps (tak terlihat
     tapi memakan layout → judul terdorong turun + klaster dua-fase tak
     lagi proporsional). Kini `white-space: nowrap` — tinggi caption ikut
     menyusut dengan kotak.
   - **Judul finale LEBIH BESAR**: clamp 32–112px (jepit 12svh) →
     **42–152px (jepit 15.5svh)** — terverifikasi **135.4px @1440×900**
     (dulu 108px) dan **52.7px di ponsel** (dulu ±43px).
   - **TANPA SPACE KOSONG + JARAK judul↔email**: ruang lega kini dibagi
     spacer 23%:77% (atas:bawah) — judul naik mendekat ke stempel
     (terverifikasi mulai di **195px** dari atas, dulu 280px), sementara
     jarak judul ↔ baris email+copy email jadi lega **193–220px**;
     stempel "shipped" naik ke atas (64–92px) dan email/links/footer
     terkunci di dasar layar tanpa terpotong (footer 828/900).
4. **LABEL BAB DIHAPUS DI SEMUA HALAMAN** (revisi: "hilangkan teks yang
   bertuliskan seperti bab 03 -kontak pada setiap halaman"):
   - Dihapus: label tirai PageFX ("03 / selected work", "04 / road",
     "05 / skills", "07 / highlight"), kicker "bab 03 — kontak"
     (halaman kontak), "intermezzo — masih penasaran?" (terminal), dan
     "sisipan — highlight: foto hidup saya" (buku). Terverifikasi nol
     `.pfx-label` / `.lm-kicker` / `.sec-tag` di DOM.
5. **SCROLL RAIL — LEBIH PROFESIONAL & BERSIH** (revisi: "scroll nav
   bar terlalu kaku dan tidak clean"):
   - Diamond bersudut → **titik bulat polos** (aktif = putih, skala 1.6;
   hover skala 1.3), ujung pena 9px bersarung cincin → **5px polos**,
   **label hanya muncul saat hover** (label aktif permanen dihapus —
   bersih), pegas isian lebih lembut, semua transisi cubic-bezier
   0.32s. Tetap 2 warna (mix-blend difference), nol gradasi, nol blur.
   Terverifikasi: 9 titik, nol label terlihat saat diam, label "book"
   muncul saat hover, klik titik tetap melompat halaman.

## Perubahan v43 (4 revisi user)

1. **NAV: "head" → "SKILLS"** — label menu pill atas (desktop + dropdown
   mobile) diganti `skills`; id section (mind) & perilaku tetap. Tirai
   transisinya ikut: "05 / head" → "05 / skills".
2. **HALAMAN KONTAK: KOTAK SKETSA "start a project" JAUH LEBIH BESAR,
   MEMENUHI LAYAR** (revisi: "ketika menggambar dan start project kotak
   lebih besar memenuhi layar dan animasi setelah click start project
   (scroll) jangan diubah"):
   - Lebar sketsa naik dari `min(430px, 44svh)` (kotak kecil ±396×248 di
     desktop) → **`min(1400px, 94vw, 108svh)`** — terverifikasi playwright
     **972×637px @1440×900** (±67svh tinggi, ±2,4× lebih besar) dan
     359×253 di ponsel; garis sketsa & label "start a project" ikut tebal
     & besar (label 16→24px efektif).
   - **Animasi pasca-klik TIDAK DIUBAH** (jadwal v42 utuh): kursor klik →
     tombol terisi tinta + badge → judul naik dari balik mask (0.575–0.73)
     → sketsa kolaps (0.72–0.80) → judul membesar 1.08 → stempel "shipped"
     → slot kontak membuka → malam turun. Yang baru hanya: selama judul
     naik, kotak sketsa **MUNDUR selebar ruang judul** (matematika konstan:
     tinggi klaster tetap — tidak ada lompatan/luapan/tabrakan; terverifikasi
     nol tindihan kicker–sketsa–judul di semua fase, dan gulir-balik mulus).
3. **PETA AKHIR "damn you really" — LEBIH BESAR, LEBIH MENARIK & UNIK,
   KUBIK JAUH DARI BATAS BAWAH** (revisi: "di akhir buat lebih besar dan
   buat lebih menarik serta unik dan pada kubik berikan jarak antara
   tulisan dan batas bawah"):
   - Font naik `min(11.6vw,13.4svh)` → **`min(12.6vw, 14.2svh)`** (clamp
     56–210px; terverifikasi **127.8px @1440×900** dan 109px @1366×768).
   - **ZIGZAG editorial**: 3 baris digeser kiri–tengah–kanan (±3.2vw) —
     terbaca seperti poster, bukan tumpukan rata.
   - **PERCIKAN bintang kuning** meletus lalu berputar pelan tanpa henti
     setelah "Damn You" + **CORETAN garis kuning yang menggambar dirinya**
     di bawah "Really Want" (CSS murni, deterministik, nol blur).
   - **JARAK BATAS BAWAH**: band `.ge-damn` bottom 7svh → **13svh** —
     terverifikasi kubik + label "see me now" **96.8px @900px layar**
     (80px @768px) dari tepi bawah; margin teks→tombol naik ke
     `clamp(26px, 5.4svh, 72px)`.
   - Panah ↓ kecil di atas teks DIHAPUS (mata panah PETA — diparkir
     PARK 0.34 → 0.16 — kini menunjuk ke teks dari atas dengan **celah
     bersih ±34px**, tanpa panah ganda).
   - **BUG KELAS BERTABRAKAN DIPERBAIKI**: `.ge-line` dipakai DUA elemen
     berbeda — garis putih peta (stroke #fff 4.6 + filter drop-shadow) DAN
     baris teks "Damn You…" → stroke putih peta DIWARISI path bintang
     (bintang terlihat PUTIH bertepi tebal) & teks ikut kena drop-shadow.
     Baris teks diganti nama kelas `.ge-row` + mask `flex-shrink:0` (garis
     coretan tak lagi terpotong penyusutan flex). Terverifikasi pixel:
     bintang kuning 257px + coretan 10.142px kuning utuh.
4. **SCROLLBAR KANAN DIGANTI RAIL SCROLL CUSTOM** (revisi: "hilangkan nav
   scroll di kanan layar ganti dengan yang lebih menarik simple unik dan
   clean"): scrollbar native browser **disembunyikan** total
   (scrollbar-width none + ::-webkit-scrollbar) — diganti **ScrollRail**
   di tepi kanan: garis 2px yang TERISI mengikuti progres scroll +
   TITIK UJUNG pena berjalan + **DIAMOND kecil = posisi 9 halaman**
   (proporsional jarak scroll sebenarnya; KLIK = lompat via lenis; label
   mono muncul saat hover, label halaman aktif selalu tampak). Warna
   `mix-blend-mode: difference` → otomatis putih di halaman hitam, hitam
   di halaman putih (tetap 2 warna, nol gradasi, nol blur; cincin tegas
   tanpa glow). Bonus fix: **lompatan nav/rail yang melintasi zona
   gerbang tahan 1.25s di halaman kepala** selama ini TERDAMPAR di tengah
   (lenis.stop membatalkan animasi) — kini lompatan programatik
   ditandai (`window.__lenisJump`) & gerbang melalui tanpa menahan;
   gulir USER tetap ditahan 1.25s (perilaku v42 utuh).

## Perubahan v42 (5 revisi user)

1. **NAVIGASI ATAS DI TENGAH — bug lama akhirnya ketemu**: pill nav selama
   ini TIDAK di tengah! `.island` memakai `left:50%` + CSS `transform:
   translateX(-50%)`, tetapi framer-motion menganimasikan transform
   (y −70→0) pada `<header>` yang sama — transform inline-nya MENIMPA
   `translateX(-50%)` dari stylesheet → pill menggantung **+228px ke kanan**
   titik tengah (terukur playwright). Kini container MELINTANG PENUH
   (`left:0; right:0`) dan pill di-center lewat flex `align-items:center`
   — kebal terhadap transform animasi apa pun. Terverifikasi **0px
   offset** di 1366×800 & 390×844.
2. **ABOUT DIBERI JARAK** dengan halaman berikutnya: padding bawah
   `clamp(64px,9vh,110px)` → `clamp(190px,30vh,360px)` — SIM + catatan
   kini berdiri **±231px** (@1366×800) di atas tirai "03 / selected work"
   (terverifikasi; dulu mepet).
3. **KEPALA ULAR — DELAY 1–1,5 DETIK menuju halaman berikutnya**: setelah
   animasi ular selesai (ular keluar p≤0.68), begitu user menggulir
   melintasi p≥0.72, gulir **DITAHAN 1.25 DETIK** (lenis.stop → timeout →
   lenis.start). Sekali per lintasan; re-arm bila menggulir balik (p<0.62);
   scene TETAP HIDUP selama tertahan (ular bergoyang + marquee). Terverifikasi
   play-wright: **plato beku 1291ms** lalu bebas melewati gerbang; timer
   dibersihkan saat unmount (tidak bisa nyangkut).
4. **HALAMAN KONTAK LEBIH BESAR + BUG TINDIHAN DIPERBAIKI DARI AKARNYA**
   (revisi: "sudah sempurna namun buat lebih besar dan perbaiki bug teks
   serta element yang bertindihan"):
   - **Akar bug**: kontak lama `position:absolute` di dasar + judul tetap
     di kolom tengah — pada layar pendek keduanya saling MENIMPA, dan
     "angkat sketsa −18px" tidak membebaskan ruang apa pun (transform
     tidak mengubah layout). Kini layout v42: `.lm-draft` margin-top:auto
     + `.lm-headline` margin-bottom:auto (klaster sketsa+judul TERPUSAT)
     + **KONTAK jadi SLOT IN-FLOW** di dasar panggung dengan tinggi
     dianimasi 0 → terukur — **mustahil menimpa** di ukuran layar mana pun.
   - **FINALE BARU "website-nya dikirim"**: setelah tombol diklik → sketsa
     terangkat + memudar lalu SLOT TINGGINYA MENUTUP (height→0) → judul
     re-terpusat & **MEMBESAR (scale 1→1.08)** → STEMPEL "fig. 01 — your
     next website · shipped" (ikon centang) muncul di ruang atas → slot
     kontak membuka (0→Hc) diikuti email+footer. Nol gradasi, nol blur;
     semuanya fungsi murni progres scroll (maju/mundur aman).
   - **LEBIH BESAR**: judul `min(clamp(32px,7.6vw,112px), 12svh)` (96px
     @1366×800; dulu 88px), email 17–31px (dulu 15–26), tombol copy + link
     + footer + caption dinaikkan, garis sketsa lebih tebal, label tombol
     16px.
   - Terverifikasi 3 ukuran layar (1366×800, 1366×650, 390×844) × 6 titik
     scroll: **NOL tindihan** (kicker–sketsa, sketsa–judul, judul–kontak,
     stempel–judul, kontak–tepi — semua positif).
5. **PETA AKHIR — tulisan LEBIH BESAR + jarak + kubik/SEE ME NOW DI TENGAH**:
   - Font naik lagi: `min(10vw,12svh)` → `min(11.6vw,13.4svh)`
     (clamp 46–196px; **107px @1366×800**, dulu 96px; 49px mobile); layar
     pendek ≤700svh dijepit 12.6svh agar tetap muat; band direbalansikan
     top 28svh – bottom 7svh (ruang tepi bawah lebih lega — terverifikasi
     56px bebas band + blok terpusat).
   - **BUG TOMBOL TIDAK DI TENGAH DIPERBAIKI** (persis lingkaran merah di
     screenshot user): baris tombol dulu `<motion.span>` — kena aturan
     `.ge-damn span { display:block }` yang specificit-nya MENIMPA
     `display:flex` dari `.ge-backrow` → tombol kubus selama ini RATA-KIRI
     di barisnya. Kini `<motion.div>` — tombol kubus + label "see me now"
     TERPUSAT SEMPURNA (**offset 0.0px** terukur, dulu −24px).
   - Tombol DIBESARKAN: `clamp(56px,7.2svh,84px)`, kubus 44%, label 12px,
     cincin putus-putus −12px; jarak teks→tombol `clamp(24px,4.6svh,56px)`.

## Perubahan v41 (5 revisi user)

1. **PERFORMA — WEB JAUH LEBIH RINGAN, NOL ANIMASI/ELEMEN BERUBAH**:
   - **three.js di-CODE-SPLIT** (satu-satunya pemakai: Walker3D di peta
     perjalanan). Chunk three (684KB / ±176KB gz) kini terpisah dan baru
     diunduh saat peta mendekati viewport (margin 1600px, sekali saja).
   - **WorkDetail & SnakeGame di-code-split** — modal & game hanya
     dimuat saat dibuka.
   - Hasil terukur (build produksi, transfer): **JS awal 125KB** (dulu
     ±300KB+ — tiga.js ikut semua ke bundle awal) → **58% lebih ringan**;
     three hanya dimuat setelah sampai peta (terverifikasi playwright).
   - Build target es2020 + modulePreload polyfill dimatikan. Foto sudah
     ringan (16–56KB). Animasi, elemen, dan perilaku scroll SAMA PERSIS.
2. **FIX BUG "halaman kepala muncul di halaman buku"**: `.mind` punya
   z-index 1 (dipakai zona JATUH) sedangkan wrapper buku z-auto — pada
   jendela tumpang tindih (terminal ±115svh < tarikan -150svh) halaman
   kepala yang jatuh masih mengecat DI ATAS halaman buku. Kini buku
   dinaikkan `pfx--book` z-index 2: DI ATAS kepala (z1), tetap di bawah
   terminal (z3). Terverifikasi: 4 titik sampel elementFromPoint semua
   jatuh ke `booksec` — latar buku bersih dari kepala.
3. **REDESAIN TOTAL HALAMAN KONTAK — "THE BLUEPRINT"** (mengganti kurir
   terjun payung): sebuah sketsa WIREFRAME website menggambar dirinya
   sendiri garis demi garis (bingkai browser → titik bar → pill alamat →
   menu nav → bar headline → bingkai gambar + silang → paragraf →
   TOMBOL "start a project"), lalu KURSOR panah masuk, mendarat tepat
   di tombol, MENEKAN — tombol TERISI tinta hitam dari kiri (scaleX
   transform-box), label bertukar putih, badge centang dicap, kursor
   pergi — lalu judul LET'S MAKE / SOMETHING naik dari balik mask,
   sketsa terangkat memberi ruang, kontak + footer naik, memudar ke
   hitam menyambung peta akhir. Caption "fig. 01 — your next website".
   Semua murni fungsi progres scroll (scrub dua arah); putih-hitam
   murni; nol gradasi; nol blur; label tombol kini hanya muncul SETELAH
   garis tombolnya (bug label telat ditemukan & diperbaiki saat
   verifikasi); panggung dijepit vw+svh agar sketsa+judul selalu muat
   satu layar (kicker tidak lagi tertimpa bingkai).
4. **PETA AKHIR — "damn you really" LEBIH BESAR + jarak + tombol
   SEE ME NOW**: font naik min(6.4vw, 8.6svh) → **min(10vw, 12svh)**
   (clamp 40–168px; terverifikasi 96px @1366×800, 41px mobile), band
   top 33svh – bottom 5svh, jarak teks → tombol clamp(26px, 5.5svh,
   64px) (terverifikasi 34px). Tombol RESTART DIGANTI tombol **SEE ME
   NOW** (ikon kubus 3D + cincin putus-putus berputar) — kelak mengarah
   ke halaman "lihat saya sekarang" (3D office, masih diproses); selama
   itu, klik menampilkan catatan "3d office — sedang dibangun" 2.6
   detik + denyut kuning halus (tanpa navigasi bohong). Overlay restart
   lama dihapus.
5. **IDE PENGEMBANGAN LANJUTAN** dikirim di balasan (3D office,
   dark/light toggle, case study, dll).

## Perubahan v40 (2 revisi user: "stickman hanya 1 karakter saja yang
terjun payung membawa huruf lalu menjatuhkannya — buat realistis dan
menarik"; "tulisan damn really terlalu mepet dengan batas bawah halaman
dan tidak ada tombol untuk restart halaman")

1. **LET'S MAKE — SATU KURIR TERJUN PAYUNG (bukan 18 kru)**. Kini ada
   SATU-SATUNYA karakter: kurir udara kecil (helm putih) dengan payung
   yang mengantar ke-18 huruf SATU PER SATU, kiri → kanan, baris 1 lalu
   baris 2:
   - **TURUN**: masuk dari atas pentas sambil MELUNCUR diagonal mendekati
     slot (masuk dari titik lepas huruf sebelumnya — satu penerbangan
     kontinu); payung mengayun pendulum (kemiringan + geser lateral satu
     fase), kaki menggantung terlambat iramanya (pivot pinggul, atribut
     rotate SVG), huruf tergantung di KAIT MUATAN di bawah tubuhnya.
   - **LEPAS**: tepat di atas slotnya huruf DILEPAS — jatuh bebas dengan
     gravitasi murni t² (goyangan lateral mereda), lalu MENDARAT di rel
     dengan undakan bobot kecil (huruf "berat" menapak).
   - **NAIK**: bobot hilang → payung TERANGKAT cepat (tarikan ease-out
     kubik + kaki menendang) keluar pentas, lalu turun lagi membawa huruf
     berikutnya — ritme tanpa jeda (satu mendarat, kurir sudah meluncur).
   - **Geometri adaptif**: tinggi titik lepas menyesuaikan langit pentas
     (≤ 0.95em; di layar pendek dilepas lebih rendah) — KANOPI PAYUNG
     selalu masuk frame penuh saat melepas huruf, di semua tinggi layar
     (900/720/690/mobile terverifikasi). Kurir sengaja KECIL (1.25em)
     mengantar huruf BESAR — kontras lucu.
   - Panggung selalu bersih; kontak + footer naik 0.72–0.80 setelah huruf
     terakhir mendarat (±0.694). Murni fungsi progres scroll (maju/mundur
     aman); nol timer; nol gradasi; nol blur.
2. **PETA AKHIR — TIDAK MEPET + TOMBOL RESTART**:
   - Teks "Damn You / Really Want / To Know Me" kini berada di BAND
     elastis top 36svh – bottom 4svh dengan justify-content: center —
     blok panah ↓ + 3 baris + tombol SELALU muat & terpusat, tidak pernah
     mepet tepi bawah, di semua tinggi layar (margin bawah terverifikasi
     60–97px pada 900/720/690, 183px mobile); font dijepit vw DAN svh
     (min(6.4vw, 8.6svh)).
   - **Tombol RESTART eksplisit** (ikon panah melingkar ↻ + label
     "restart") — selalu terlihat di bawah teks; klik = panel menutup →
     lompat ke paling atas → membuka lagi (splash) — terverifikasi klik
     restart kembali ke scrollY 0.

## Perubahan v39 (5 revisi user: redesain halaman kontak; "damn you"
lebih besar + tata letak; BOOK foto pas + klik memperbesar; halaman
ular jatuh ke belakang saat pindah; halaman lebih ringan tanpa
mengurangi animasi/element)

1. **LET'S MAKE — REDESAIN TOTAL (ADEGAN TERJUN PAYUNG DIHAPUS)**.
   Seluruh adegan lompat-turun + duduk + sorak DIHAPUS TOTAL. Kru kini
   bekerja seperti kru sungguhan: DORONG huruf (kaki melangkah, badan
   condong berdenyut, tangan menempel huruf) → huruf MENDARAT
   (overshoot kecil) → kru BERDIRI tegak + BERSIH-BERSIH TANGAN (dua
   usapan cepat — pekerjaan selesai) → BERBALIK ARAH (mirror tipis
   seperti kertas berputar) → JALAN PULANG keluar layar kanan.
   Panggung SELALU BERSIH tiap huruf selesai, lalu kontak + footer naik
   ke zona tenang — nol tabrakan di semua ukuran layar. Murni fungsi
   progres scroll, nol timer. Latar PUTIH murni, tinta HITAM murni.
2. **"DAMN YOU REALLY WANT TO KNOW ME" LEBIH BESAR**: huruf DIBESARKAN
   (clamp 42–96px), tiap baris MUNCUL NAIK dari balik mask per baris
   (panah ↓ duluan, tombol ↗ terakhir) — nol blur; tata letak lebih
   lega (.ge-damn) tanpa mengubah garis peta di belakangnya.
3. **BOOK — FOTO PAS + LIGHTBOX**: foto kini PAS di halamannya (rasio
   tetap ≈1.16:1 + object-fit cover + object-position mengarah wajah —
   tidak ada lagi potongan aneh); halaman ditata ulang (nomor → judul →
   FOTO besar → desk). Tiap foto bisa DIKLIK untuk DIPERBESAR:
   lightbox penuh warna + keterangan, tombol ←/→ berpindah halaman,
   Esc/klik latar menutup, scroll lenis dikunci selama terbuka. Zoom
   ken-burns murni scroll tetap; foto H-P → berwarna saat disorot.
4. **HALAMAN ULAR — JATUH KE BELAKANG**: setelah animasi ular selesai
   (±0.68) scene DITAHAN penuh warna sampai 0.86 (walau di-scroll);
   memucat 0.86–0.92, panel terang 0.90–0.96. Zona cover dipanjangkan
   120vh → 150vh: halaman kepala JATUH ke belakang + ke bawah (rotateX
   −30° + translateY 9vh, gravitasi ease-in kuadrat, memudar di ujung)
   sementara halaman TERMINAL naik menutup DI ATASNYA (z lebih tinggi).
   Gulir berat (wheel ×0.55) bertahan sampai jatuh selesai (cover=1).
5. **LEBIH RINGAN TANPA KURANGI ANIMASI/ELEMENT**: blok p-gated
   (viewBox, filter, panel, kubah…) hanya ditulis saat p/cover berubah
   (Mind); ular rebuild hanya saat bergerak / lidah menjulur / tiap
   frame ke-3 (sway & napas tetap hidup); elemen zoom/dots + chipW Book
   di-cache (frame idle = nol penulisan DOM, nol querySelectorAll di
   dalam loop render); foto di-recompress. Animasi & elemen tetap UTUH.

## Perubahan v38 (4 revisi user: bug tabrakan footer vs 2d orang;
svg orang sepertinya pacman berjalan / bekerja real; halaman ular
jangan langsung pindah/blur setelah animasi selesai; hapus highlight,
buku berganti fungsi jadi highlight foto)

1. **LET'S MAKE — KRU PULANG + WALK CYCLE REALISTIS**. Bug "footer email
   bertabrakan dengan 2d orang" HILANG TOTAL: setelah sorak, tiap kru
   BERBALIK ARAH (mirror 1 → −1 tepat bersamaan crossfade duduk → jalan,
   seperti kertas berputar tipis), lalu JALAN KELUAR layar kanan satu
   per satu (stagger). Kontak + footer baru naik (0.885–0.945) SETELAH
   rombongan pulang — tidak pernah lagi menabrak, di semua ukuran layar.
   - **Walk cycle ala pacman / pekerja beneran**: kedua KAKI kini
     berputar bergantian dari pangkal pinggul (`rotate` SVG atribut,
     pivot 31,55 & 39,55 — pola setAttribute ala Mind.jsx, bebas quirks
     CSS transform-origin): dorong ±17° (3 siklus — ujung mendarat
     tegak), lompat turun lutut menekuk 54°, pulang langkah lebar ±31°.
   - **Lengan berayun cross-crawl** (lawan kaki sisi sama) saat pulang;
     tangan tetap menempel huruf saat mendorong.
   - **Badan BOB** naik-turun kecil tiap langkah; **condong depan
     berdenyut** sinkron irama langkah (bukan gelombang asal).
   - Pose dorong kini PADAM hitam pekat sampai huruf mendarat (dulu
     mulai memudar di 60% dorongan → terlihat kelabu).
2. **HALAMAN ULAR (MIND) — HOLD DIPANJANG** (revisi: "animasi selesai
   jangan langsung ke next page walau di-scroll, jangan langsung blur"):
   - Ular selesai 0.68 → scene DITAHAN PENUH WARNA sampai 0.88 (≈104vh
     — dulu hanya ~53vh); ular masih hidup kecil-kecilan (lidah & goyang
     time-based).
   - Gray/blur BARU mulai 0.88–0.935 (dulu 0.80–0.85); panel keluar
     didorong ke 0.93–0.98 (dulu 0.84–0.90) — terminal baru menyusup
     setelah panel siap. Section 660vh → 740vh, gulir berat sampai 0.90.
3. **HIGHLIGHT DIHAPUS — BUKU = HIGHLIGHT BARU** (revisi: "hapus bagian
   highlight; halaman buku berganti fungsi jadi highlight: buku berisi
   foto dan desk singkat, animasi seperti zoom"). Section night-flight
   v37 dihapus total dari App. `MY LITTLE BOOK` kini BUKU FOTO:
   - 4 halaman foto asli (juara CBKI ×3 + foto diri) + desk singkat;
     spread penutup "Now — you know me."
   - **Zoom ken-burns murni scroll**: foto halaman yang sedang dibaca
     perlahan membesar 1 → 1.06 lalu halaman membalik; buku sendiri
     membesar 0.94 → 1.00 saat sampulnya membuka.
   - Foto **hitam-putih** default (jaga tema monokrom) — **disorot/tap →
     berwarna** (foto "hidup"). Tanpa timer: semua fungsi progres scroll.
4. **Ritme zebra tetap**: …road (hitam) → terminal → buku (hitam) →
   let's make (putih) → peta akhir (hitam). Latar ketat #121212/#ffffff.

## Perubahan v36 (2 redesain total lagi, revisi user: let's make "tanpa
efek berlebihan seperti gradasi atau blur — sesuai konsep halaman lain";
highlight "tidak sesuai dan banyak bug — coba konsep lain")

1. **HIGHLIGHT — MUSEUM OF ME** (redesain total ke-4: TV CRT v35 dinilai
   tidak sesuai & berbug). Sebuah GALERI MUSEUM — gulir = BERJALAN
   menyusuri dinding putih panjang:
   - **Implementasi baru jauh lebih sederhana & robust**: dinding
     (strip horizontal) hanya digeser `translateX` oleh progres scroll —
     matematika zoom/`transform-origin` versi TV (sumber bug) dihapus
     total. Reveal karya dua arah via IntersectionObserver
     (`whileInView` tanpa `once`) — aman digulir maju-mundur.
   - Dinding masuk: tulisan tangan "koleksi karya & momen —" + panah
     doodle + badge "no flash photography · jangan sentuh karya".
   - **6 karya tergantung di paku + kawat doodle** (bingkai putih
     bergaris hitam, foto `grayscale`, karya ikon/jendela versi putih):
     masuk viewport → "settle" (naik + goyang ke rotasi akhirnya; foto
     zoom-halus 1.24 → 1), **plakat museum** di bawahnya (N° / caption
     tangan / catatan mono).
   - Dinding akhir: **bangku + tanaman pot doodle**, catatan "to be
     continued →", dan **PINTU EXIT** dengan interior hitam ("menuju
     malam — terus gulir ↓").
   - **Pintu keluar = transisi halaman**: akhir gulir memudar ke HITAM
     PEKAT penuh (98% piksel < 20/255 terverifikasi) → menyambung mulus
     ke halaman "let's make" yang gelap.
   - Garis lantai (baseboard) kontinu sepanjang dinding; indikator
     titik "01/06" mengikuti karya aktif; judul "highlight." MURNI
     hitam (titik em hitam, bukan aksen biru global) — museum tegas B/W.
   - Mode reduced-motion: dinding menjadi tumpukan vertikal statis
     (6 karya penuh, opacity 1 — terverifikasi).
2. **LET'S MAKE SOMETHING — SPLIT-FLAP BOARD** (redesain total ke-3:
   tanda neon v35 dinilai "memiliki efek berlebihan seperti gradasi
   atau blur"). PAPAN KEBERANGKATAN BANDARA ala flap display:
   - **NOL glow / text-shadow / gradasi / blur** — murni garis & bidang
     putih di atas hitam `#121212`, gaya doodle line-art seperti
     halaman lain (permintaan user).
   - Judul = 2 baris sel flap "LET'S MAKE / SOMETHING": tiap sel adalah
     **drum karakter** (kolom A–Z + blank) yang MENGULING lalu MENGUNCI
     huruf demi huruf seiring gulir (0.11–0.55) — posisi drum murni
     fungsi scroll → scrub sempurna dua arah; garis pembelah tengah sel
     = look split-flap sungguhan.
   - **Interaksi**: klik sel mana pun → drum melempar spin ekstra satu
     siklus lalu pulih ke posisi scroll (terverifikasi via sampling
     transform drum).
   - Header papan "DEPARTURES · DHAMA AIRLINES + jam live"; setelah
     semua terkunci: strip "FLIGHT DH-29 · FROM YOGYAKARTA · GATE
     YK-29" + status "● STATUS · BOARDING" (titik berkedip steps —
     bukan glow).
   - Pesawat kecil melintas di pembuka (siluet + lampu kedip opacity —
     tanpa drop-shadow), silsilah pesawat hero.
   - Kontak + footer zona tenang seperti sebelumnya; mobile aman hingga
     layar 320px (board 343px @375px, margin 16px — terverifikasi).

## Perubahan v34 (revisi user: “background hanya putih dan hitam”)

Seluruh KANVAS halaman kini strictly dua warna — `#ffffff` / `#121212` —
mengembalikan sistem desain awal (putih & hitam pudar bergantian). Objek
doodle tetap boleh berwarna (pesawat, highlighter about, jalan biru, kertas
buku) karena itu elemen depan, bukan latar.

1. **WORKS** — krem `#f4f1e9` → PUTIH MURNI: latar section, kedua lembar
   kertas sobekan (layar judul raksasa), kartu stiker, kartu SIM (about).
2. **LET'S MAKE SOMETHING** — langit biru siang → **LANGIT MALAM HITAM**
   `#121212` polos (menghapus gradasi 4-stop biru). Efeknya: asap putih,
   huruf raksasa putih, dan awan kini jauh lebih kontras (asap “menyala”
   di kegelapan). Matahari kuning diganti **BULAN SABIT** (trik dua
   lingkaran: lingkaran terang + gigitan warna langit) + kawah + dua
   bintang kecil BERKELIP pelan; bukit menjadi siluet malam (abu gelap);
   burung digaris terang. Seluruh teks kontak (email, tombol copy,
   links, footer) dibalik putih; tombol copy berbalik penuh saat hover
   (putih + teks hitam). Pembatas gelap `wavediv--dark` menyatu dengan
   langit malam.
3. **SEMUA TIRAI PageFX** — 6 tirai transisi (biru/oranye/ungu/pink/merah)
   → hitam `#121212` / putih `#ffffff` dengan aturan ZEBRA: tirai yang
   membuka ke halaman TERANG berwarna HITAM (label putih — kontras
   otomatis via `contrastInk`), tirai yang membuka ke halaman GELAP
   berwarna PUTIH (label hitam). Pita silang about: hitam (depan) ×
   putih (belakang) — teks, bintang, dan jahitan pita belakang diganti
   gelap agar tetap terbaca di atas putih.
4. **PETA AKHIR** — panel “membuka kembali” (dulu biru) → PUTIH dengan
   teks gelap; garis rute utama `#f5f3ee` → putih murni `#ffffff`.
5. **MIND** — `#0a0a0a` disatukan ke `#121212` (konsistensi token).

## Perubahan v33 (2 redesain total, revisi user)

1. **HIGHLIGHT — kamera instan + tumpukan polaroid** (strip film v32
   dinilai “terlalu kaku dan kurang unik”). Kamera doodle besar di kiri
   memotret satu per satu saat digulir: LAMPU KILAT menyala sekejap
   (gaussian, aman digulir maju-mundur), polaroid MENYOT keluar dari slot
   kamera, melayang MELIUK membentuk busur bezier sambil salto 360°,
   lalu MENDARAT di tumpukan polaroid berserakan (rotasi & tumpang
   tindih organik — kebalikan strip film yang kaku). Foto lalu
   “tercetak”: DEVELOP dari abu-abu buram menjadi berwarna jernih,
   caption muncul seperti ditulis tangan (sapuan kiri→kanan), laker washi
   menempel, label “developing…” memudar. Aksen lain: penghitung film di
   kamera (03/06), sparkles meletus tiap jepretan, titik-titik film
   terisi di bar bawah, kamera mengambang pelan + angguk senang di akhir,
   catatan tangan “to be continued →”. Sinkron dengan transisi masuk
   section: rolling SHUTTER (rana kamera).
2. **LET'S MAKE SOMETHING — skywriting** (penerjun payung + spanduk huruf
   dinilai “kurang menarik dan unik, cenderung memaksakan”). Halaman
   kontak menjadi LANGIT BIRU: pesawat doodle (saudara pesawat hero —
   simetri pembuka/penutup situs) masuk dari kiri dan MENULIS “LET'S
   MAKE” dengan asap putih — tiap huruf PUFF menjadi asap tepat saat
   pesawat melintas di atas kolomnya (waktu muncul dihitung dari posisi
   kolom terukur). Pesawat keluar layar, berbalik (jeda ala pilot
   sungguhan), masuk lagi untuk pass 2 menulis “SOMETHING”, lalu MANUVER
   LOOP-THE-LOOP perpisahan sebelum terbang pergi. Jejak asap kontinu
   digambar by-arclength (pathLength) persis mengikuti pesawat; lintasan
   dibangun dari pusat baris judul TERUKUR → sapuan selalu menembus
   tengah baris di semua ukuran layar. Awan putih hanyut, matahari
   berputar pelan, hint “psst — pesawatnya mau menulis sesuatu…”, reveal
   blur awal dipertahankan; kontak + footer tetap naik 0.80–0.88 lalu
   ZONA TENANG (jarak jelas — revisi v32 dipertahankan).
   Penyempurnaan r2–r4 (temuan review visual berulang): koridor terbang
   pass-1 DI ATAS baris 1 & pass-2 DI BAWAH baris 2 (menggarisbawahi —
   huruf baris 1 kondensasi turun dari asap, baris 2 mengiap naik);
   loop-the-loop diletakkan otomatis di ruang kosong kanan teks;
   matahari kecil di pojok, awan & burung dipindah keluar koridor
   terbang; bukit di dasar langit; kartu “portfolio.exe” dipaskan agar
   tak terpotong; kontras footer dinaikkan; polaroid dipisah dua baris
   penuh sehingga semua caption bebas tertutup + note diringkas sebaris.
3. **FIX BUG CRASH prefers-reduced-motion (warisan v22, ditemukan saat
   QA v33)** — PageFX menyimpan flag `reduced` di ref yang baru terisi
   lewat efek: render pertama menjalankan useTransform varian, render
   ulang berikutnya (dipicu splash terbuka) LEWAT return dini → jumlah
   hook berubah → React error #300 → SELURUH APP UNMOUNT bagi pengguna
   reduced-motion. Kini `useReducedMotion()` + semua useTransform varian
   dipanggil tanpa syarat (mode reduced hanya melewati render veil).
   Juga diperbaiki: bug double-count offsetTop pada pengukuran lintasan
   LetsMake (akibatnya pesawat sempat “menabrak” huruf).

## Perubahan v32 (5 revisi user)

1. **Halaman “Damn You Really Want To Know Me” jadi halaman TERAKHIR** —
   dipindah setelah LET'S MAKE SOMETHING. Bug animasi munculnya teks
   diperbaiki total: pemicu kini PROGRES SCROLL MENTAH (bukan nilai
   pegas ≥ 0.99 yang bikin teks telat/kadang tak muncul) + histeresis
   (muncul di ≥ 0.88, hilang hanya jika gulir balik < 0.86). GARIS
   TETAP TERLIHAT PENUH saat teks muncul (redupan 0.3 & endFade akhir
   dihapus). Ekor 260svh yang tampak blank panjang (bug pada gambar)
   dipangkas: section 1000svh → 860svh (garis full di 86%, ±120svh
   halaman teks). DINDING SCROLL v31 dihapus — sumber sentakan.
   Teks+tombol+note dijamin muat satu layar (bug terpotong hilang).
   Jarak dengan footer: LET'S MAKE kini muncul lebih cepat (0.80–0.88)
   lalu ZONA TENANG sampai akhir section.
2. **SVG kepala (bug “kelebihan scroll”)** — dinding scroll/teleport v31
   dihapus, diganti gulir berat lebih lembut (0.55); zona mati
   dipendekkan 760vh → 660vh (ular selesai 0.68 → memucat 0.80 →
   panel keluar 0.84). Saat memucat, TULISAN DI KEPALA ULAR (chip
   keahlian) TIDAK ikut memucat — tetap berwarna & terbaca.
3. **About** — ikon & tulisan “20 public repos · 6 languages · 4 focus
   areas” DIHAPUS seluruhnya (SVG doodle + data stats).
4. **Kenangan → HIGHLIGHT (redesain total)** — kini “highlight reel”:
   strip film bioskop gelap berlubang sprocket digulir scroll; frame
   di tengah “diputar” (membesar, tegak, foto hitam-putih → BERWARNA,
   bilah aksen menyala); frame lain redup & miring. Badge REC
   berkedip, progress “now playing”, frame meta “this site” (jendela
   browser mini), ekor “to be continued →”. Posisi frame dipetakan
   dari geometri terukur (transform dinolkan sejenak) — frame tengah
   kini TEPAT di tengah layar.
5. **Perbaikan bug pada gambar** — (a) LetsMake: offset huruf di
   spanduk diperbaiki (bx kini dari tengah penerjun; sebelumnya
   +w0/2 → huruf tergeser & berhimpit); kain spanduk lebih tinggi
   (0.56cw → 0.95cw) supaya dua baris glyph mini tak bertumpuk;
   ditambah bayangan judul samar sebagai placeholder slot;
   (b) scroll horizontal ponsel dikunci (overflow-x: clip pada
   html & body; kartu SIM tak lagi memaksa lebar dokumen);
   (c) catatan “BACK TO START” diterangkan & diberi jarak dari cincin.

## Perubahan v30 (4 revisi user)

1. **Transisi unik judul → proyek (SELECTED WORK)** — setelah tulisan
   besar terpisah, muncul TRANSISI SOBEGAN KERTAS: coretan zigzag BIRU
   menggambar melintang layar (garis sobekan), lalu layar TERBELAH jadi
   DUA LEMBAR KERTAS (clip-path zigzag identik, tepinya berbayangan)
   yang TERANGKAT dengan perspektif 3D (rotateX) — mengungkap kartu
   INDEKS proyek (stempel "01–08" + "PROJECT INDEX" + panah coretan)
   sebelum daftar baris proyek dimulai. Layar judul dipanjangkan 280vh
   (250vh ponsel) agar tiap fase terasa.
2. **Halaman kepala: TERTAHAN setelah ular keluar (anti-skip)** — zona
   HOLD dipanjangkan jauh (ular selesai keluar di 68% → scene diam
   hingga 92% ≈ 130vh scroll penuh dengan chip keahlian yang bisa
   di-hover), ular merangkak keluar lebih pelan, dan zona GULIR BERAT
   kini dimulai SEJAK atap kepala terbelah (multiplier 0.88→0.4) sampai
   akhir hold — scroll cepat tidak bisa lagi melesat melewati ular.
   Section dipanjangkan 640vh → 760vh.
3. **Halaman "Damn You Really Want To Know Me" DIBANGUN ULANG** — garis
   dibuat ulang dengan meander halus yang dikonversi Catmull-Rom →
   kubik bezier (lengkungan SMOOTH mengalir, tidak kaku/bersudut); teks
   TIDAK lagi dipicu scroll (bug: muncul sebelum garis full saat scroll
   cepat) melainkan lewat animasi WAKTU yang hanya berjalan jika isian
   garis SUNGGUHAN ≥99% — garis pasti terlihat full dulu; garis ikut
   meredup saat teks muncul dan semuanya memudar SEBELUM sticky dilepas
   (tidak pernah menabrak footer). Baru: di bawah teks ada TOMBOL
   LINGKARAN panah miring ↗ dengan cincin putus-putus berputar — klik →
   animasi "MEMBUKA KEMBALI": dua panel biru bertepi sobekan menutup
   layar kiri-kanan, lompat ke paling atas, lalu membuka lagi seperti
   splash awal.
4. **Halaman terakhir: penerjun payung MEMBAWA huruf** — penerjun kini
   TERBANG dari KANAN ke KIRI di langit (bukan hanya lewat/menggantung),
   membawa KANTUNG huruf kuning di gendongannya yang mengecil seiring
   huruf dijatuhkan; tiap huruf dijatuhkan SATU PER SATU tepat saat
   penerjun melintas di atas kolomnya (kolom paling kanan dulu), jatuh
   dengan gravitasi + sedikit dorongan kiri lalu mendarat miring
   playful; setelah huruf terakhir penerjun melaju keluar ke kiri-atas.
   Judul dinaikkan & kontak/footer diberi JARAK jelas (±173px desktop,
   ±319px ponsel).

## Perubahan v29 (5 revisi user)

1. **Marquee halaman kepala DIRAPIKAN** (sebelumnya "terlalu berantakan")
   — kedua baris kini satu keluarga warna (putih pudar 50% / 34%, baris
   bawah lebih halus; kuning dihapus), huruf lebih kecil (max 42px,
   sebelumnya 74px) dengan letter-spacing lebih renggang, pemisah bintang
   dikecilkan menjadi titik, LAJU DIPERLAMBAT (92s/108s), dan tepi kiri-
   kanan MEMUDAR (mask gradient) sehingga teks tidak "menabrak" tepi
   layar.
2. **Gulir BERAT/tertahan setelah ular keluar** — pada zona sisa bagian
   kepala (ular sudah muncul → sebelum halaman terminal menutup),
   multiplier roda/sentuh Lenis diturunkan (0.88→0.34 / 1.15→0.5) sehingga
   scroll terasa "ada isinya"; keluar zona otomatis kembali normal.
3. **"Damn You Really Want To Know Me" muncul di HALAMAN SENDIRI** —
   garis kini SELESAI DIISI pada 85% scroll (sebelumnya sampai ujung);
   setelah garis FULL + mata panah penuh, tersisa zona khusus ±1 halaman
   di mana teks fade-in + naik (0.875–0.93) DI BAWAH panah (jarak 105px,
   tidak menabrak garis/panah/footer). Kontak & footer dipindah ke
   halaman terakhir yang baru.
4. **Selected work REDESAIN TOTAL** (kurangi container/kartu) — kartu
   DIHAPUS TOTAL: daftar proyek kini BARIS TIPOGRAFI murni (kolom kiri
   nomor stempel + kategori, judul raksasa per-kata/kata-per-huruf,
   panah lingkaran) dengan garis pemisah coretan tangan yang tergambar
   saat masuk layar. Di kanan (desktop) hidup RUTE putus-putus coretan
   tangan di lajur khusus: PESAWAT KERTAS terbang menyusurinya digerakkan
   scroll, meninggalkan jejak biru, dan titik CHECKPOINT tiap baris
   menyala saat dilewati — motif "rute + pengelana" yang sama dengan
   peta perjalanan & pena di halaman akhir (konsisten dengan halaman
   lain). Hover baris: huruf judul BERGELOMBANG naik (stagger) + STICKER
   mockup proyek (dengan selotip) melayang mengikuti kursor. Ditutup
   "MORE SOON." + tautan arsip. Ponsel: baris saja (tanpa rute/sticker),
   putus baris rapi di spasi.
5. **HALAMAN TERAKHIR BARU: "LET'S MAKE SOMETHING"** — setelah halaman
   "Damn...", menggulir lagi memunculkan halaman berikutnya lewat ANIMASI
   BLUR (kabut terangkat, blur 30px → jernih). PENERJUN PAYUNG biru
   (kanopi berselimut jahit + orang kecil) turun dari atas sambil
   bergoyang, lalu MENJATUHKAN HURUF satu per satu — tiap huruf jatuh
   dari atas posisinya sendiri (gravitasi + mantul kecil) dan mendarat
   membentuk "LET'S MAKE / SOMETHING" dengan kemiringan playful, lalu
   penerjun terbang pergi ke atas-kanan. Terakhir muncul KONTAK ala
   referensi: email besar + tombol pil COPY EMAIL (tersalin ke
   clipboard), tautan INSTAGRAM · GITHUB · CV, dan copyright. Menu nav
   bertambah "kontak".

## Perubahan v28 (4 revisi user)

1. **Halaman akhir: teks DI BAWAH panah (bug tabrakan diperbaiki)** —
   ujung garis + mata panah kini diparkir lebih ATAS (±40% tinggi
   layar), dan teks "Damn You Really Want To Know Me" berada DI BAWAH
   garis panah-bawah — tidak lagi saling menabrak; keduanya tetap
   terpusat di tengah layar.
2. **Garis halaman akhir diganti ABU-ABU** — rute yang terlihat sejak
   awal (sebelumnya hitam) kini abu-abu (#6e6e6e), jauh lebih terbaca
   di latar gelap; lapisan rim samar dihapus. Isian PUTIH mengikuti
   scroll tetap dipertahankan.
3. **Bagian kepala diringankan** — teks hint "gulir — atap kepalaku
   akan terbuka" DIHAPUS dan tanda X (svg x) di samping wajah DIHAPUS;
   bagian svg kepala tidak lagi terlalu penuh.
4. **Selected work: animasi "menjelajah di luar angkasa"** — saat
   digulir, konten tidak lagi turun ke bawah melainkan MELAJU KEDEPAN:
   trek horizontal [panel judul] → 8 kartu proyek → [panel more soon]
   digerakkan oleh scroll vertikal (desktop ≥901px). Seekor KOMET
   meluncur menyapu diagonal dari kiri-bawah ke kanan-atas — kepalanya
   bercahaya biru, EKORnya bergaris gradasi melengkung tertinggal di
   belakang, dengan satu titik oranye sebagai checkpoint di tengah
   jalur (mengikuti diagram referensi). Ponsel & reduced-motion tetap
   memakai daftar vertikal v27.

## Perubahan v27 (7 revisi user)

1. **SVG ular diperbaiki** — jangkar tiap ular/kabel DITURUNKAN &
   DIJARAKKAN sehingga kepala ular tidak lagi menumpuk / bertabrakan
   di tepi atas layar; badan ular dibuat sedikit lebih ramping, jitter
   jangkar diperkecil. Latar bagian kepala kini HITAM SOLID (tanpa
   gradasi, titik, atau kilau).
2. **Teks berjalan (marquee) diperlambat & warna solid** — durasi
   animasi 64s/74s (sebelumnya 30s/36s) dan huruf DIISI WARNA (putih
   & kuning), bukan lagi garis tepi (outline).
3. **Lingkaran berputar DIHAPUS** — cincin kuning dekoratif yang
   berputar di belakang kepala SVG dihilangkan.
4. **Marquee tampil SEBELUM zoom** — dua baris teks berjalan tampil
   sejak halaman kepala tiba (kepala belum di-zoom) dan FADE OUT
   ketika kepala mulai membesar; intro berbasis visibilitas, bukan
   scroll.
5. **Transisi kepala → terminal (efek cover)** — tanpa tirai zip;
   halaman terminal menyusup MENUTUP dari bawah DI ATAS halaman kepala,
   sementara halaman kepala di bawahnya agak TERANGKAT (naik ±8.5svh +
   mengecil 5%) seperti tumpukan kartu. Dapat digulir balik mulus.
6. **Penutup (garis akhir)** — sebelum scroll, seluruh rute sudah
   terlihat sebagai GARIS HITAM (alur terukir dengan rim samar);
   scroll MENGISI garis hitam menjadi PUTIH mengikuti ujung pena.
   Pegas diperlunak agar isian lebih smooth. Segmen TERAKHIR garis
   LURUS KE BAWAH di tengah + PANAH BAWAH, dan teks "Damn You Really
   Want To Know Me" kini DI TENGAH layar.
7. **About** — background "Gadjah Mada University" DIHAPUS (teks
   polos); background "Software Engineering" kini MASUK DARI KIRI
   BERGERAK KE KANAN (slide + expand); kartu SIM DIPERKECIL (540px →
   430px, font & foto ikut mengecil).
8. **Works → "SELECTED WORK" (redesain total ala johnbolster.design)**
   — latar krem; layar judul raksasa "SELECTED" (rata kiri) + "WORK"
   (menjorok kanan) dengan sub kecil "08 PROJECTS — MORE SOON" di kiri
   bawah dan KURVA BIRU menyapu dari kanan sepanjang bawah. Saat
   digulir judul ter-pin: kedua kata bergeser keluar tepi layar &
   memucat abu (terpotong seperti referensi), lalu daftar proyek
   masuk. Tiap proyek: kartu media besar (mockup perangkat di atas
   latar tint + nomor raksasa) di kiri dengan meta di bawahnya —
   nomor "01 / 08", judul besar, sub kategori + stack, tautan
   "VIEW PROJECT →" — dan KURVA BIRU terus mengalir di sisi kanan
   sepanjang daftar (digambar oleh scroll, berujung titik). Klik
   kartu / tautan tetap membuka detail proyek.

## Menjalankan

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/
npm run preview  # http://localhost:4173
```

## Menjalankan lokal

```bash
npm install
npm run dev
```

## Deploy (Vercel)

Repo ini siap deploy langsung di Vercel — framework **Vite** terdeteksi
otomatis, konfigurasi ada di `vercel.json` (install memakai `npm ci`,
build `npm run build`, output `dist/`).

1. Buka <https://vercel.com/new>
2. Import repo **DHAMA29/new-porto**
3. Klik **Deploy** — tanpa perlu ubah pengaturan apa pun

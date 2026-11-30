import * as THREE from 'three'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  WORKSPOTS, MEETING, COFFEE, PATROL_POINTS, WINDOW_SPOT, PS5, CAT,
  PHRASES, pick, STATUS_LABEL, WALKING_LABEL, obZoneName,
  type ActivityType,
  type CharacterId,
} from './constants'
import { useOfficeStore } from './store'
import {
  getOfficeSims, getRobotSim, getCatSim, buildNavPath, pushOutOfColliders,
  catLosClear,
  OB_PATH, OB_SPEED,
  type Sim, type Sims, type CatSim,
} from './sim'
import { ps5 } from './ps5'
import { presentation, currentSlide, SLIDE_TITLES } from './presentation'
import { updateAllScreens } from './textures'
import { realClockString } from './night'

const WALK_SPEED = 1.75
const EMPLOYEES: CharacterId[] = ['claude', 'zai', 'chatgpt']

// ------------------------------------------------------------
// Director: otak simulasi kantor. Berjalan tiap frame di dalam Canvas.
// v4: pathfinding graph (anti menembus furniture), pemisahan karakter,
//     jam dunia nyata untuk jam HUD & siang/malam.
// ------------------------------------------------------------
export function Director() {
  const simsRef = useRef<Sims | null>(null)
  if (simsRef.current == null) {
    simsRef.current = getOfficeSims()
  }
  const lastZone = useRef('')
  const lastClock = useRef('')
  const booted = useRef(false)

  useFrame(({ clock }, delta) => {
    const sims = simsRef.current!
    const t = clock.elapsedTime
    const d = Math.min(delta, 0.15)
    const store = useOfficeStore.getState()

    // --- Jam DUNIA NYATA (mengikuti jam komputer user) ---
    // v8: realClockString() dibaca dari cache 1 detik — tanpa alokasi
    // Date/string per frame (dulu formatRealClock() tiap frame).
    const nowStr = realClockString()
    if (nowStr !== lastClock.current) {
      lastClock.current = nowStr
      store.setWallClock(nowStr)
    }
    updateAllScreens(t)

    if (!booted.current) {
      booted.current = true
      store.pushFeed('Kantor dibuka — tim AI mulai bekerja')
    }

    // --- Antrean berjalan tertunda ---
    for (let i = sims.pending.length - 1; i >= 0; i--) {
      if (t >= sims.pending[i].at) {
        const run = sims.pending[i].run
        sims.pending.splice(i, 1)
        run()
      }
    }

    // --- Ganti fase (rapat <-> kerja) ---
    if (t >= sims.phaseEnd) {
      if (sims.phase === 'work') startMeeting(sims, t)
      else startWork(sims, t)
    }

    // --- Sinkronisasi slide presentasi (TV rapat) ---
    const slideIdx = currentSlide(t)
    if (slideIdx !== presentation.slide) {
      presentation.slide = slideIdx
      if (slideIdx >= 0) store.pushFeed(`Presentasi: ${SLIDE_TITLES[slideIdx]}`)
    }

    // --- Update tiap karakter ---
    for (const id of sims.order) {
      const sim = sims.map[id]
      if (sim.path.length > 0) {
        // --- Watchdog anti-stuck berbasis PROGRESS ---
        // (bukan cuma waktu: kalau posisi hampir tak berpindah, langsung repath)
        if (sim.walkStart === undefined) {
          sim.walkStart = t
          sim.stuckCheck = { t, x: sim.pos.x, z: sim.pos.z }
        }
        const wt = t - sim.walkStart
        const sc = sim.stuckCheck
        if (sc && t - sc.t > 1.7) {
          const moved = Math.hypot(sim.pos.x - sc.x, sim.pos.z - sc.z)
          if (moved < 0.28) {
            // macet di tempat: cari rute baru dari posisi sekarang
            const last = sim.path[sim.path.length - 1]
            const repath = buildNavPath(sim.pos, [last.x, last.z])
            if (repath.length > 0) sim.path = repath
            sim.repathed = true
            // sudah pernah repath & tetap macet? selesaikan darurat
            if (wt > 7 && sim.repathed) {
              sim.pos.set(last.x, 0, last.z)
              sim.path = []
            }
          }
          sim.stuckCheck = { t, x: sim.pos.x, z: sim.pos.z }
        }
        // pengaman ekstrem: jalan maksimal 16 detik
        if (wt > 16 && sim.path.length > 0) {
          const last = sim.path[sim.path.length - 1]
          sim.pos.set(last.x, 0, last.z)
          sim.path = []
          sim.walkStart = undefined
        }
        if (sim.path.length > 0) moveAlongPath(sim, d)
      } else {
        sim.walkStart = undefined
        sim.repathed = false
        sim.stuckCheck = undefined
        sim.pushTime = 0
        if (sim.goal !== sim.activity) {
          sim.activity = sim.goal
          onArrive(sim, t, sims)
        }
        if (t >= sim.nextThink) think(sim, sims, t)
      }
    }

    resolveCharacterCollisions(sims)

    // --- Robot pembersih (OB) ---
    updateRobot(t, d, store, lastZone)

    // --- Kucing mochi ---
    updateCat(t, d)

    // --- Sesi game PS5 ---
    // aktif HANYA saat pemain benar-benar DUDUK di beanbag (bukan saat
    // berjalan pulang — activity 'gaming' masih tertinggal di perjalanan)
    const gamer = sims.gamePair.gamer
    const wasActive = ps5.active
    const gamerSeated = !!gamer && sims.phase === 'work' && sims.map[gamer].activity === 'gaming' && sims.map[gamer].path.length === 0
    ps5.active = gamerSeated
    if (ps5.active && !wasActive) ps5.sessionAt = t
  })

  return null
}

// ---------- Fase rapat ----------
function startMeeting(sims: Sims, t: number) {
  sims.phase = 'meeting'
  sims.phaseEnd = t + 22 + Math.random() * 7
  const store = useOfficeStore.getState()
  store.pushFeed('Rapat dimulai — dhama memimpin presentasi')

  // Mulai presentasi di TV
  presentation.active = true
  presentation.startAt = t
  presentation.slide = -1

  // Bubarkan pasangan PS5
  sims.gamePair = { fed: false }
  ps5.active = false

  // Manager menuju spot presenter
  walkTo(sims.map.dhama, MEETING.present.pos, MEETING.present.yaw, 'presenting')

  // Karyawan menuju kursi rapat (berangkat berurutan)
  EMPLOYEES.forEach((id, i) => {
    const seat = MEETING.seats[id]
    sims.pending.push({
      at: t + 0.6 + i * 0.7,
      run: () => {
        walkTo(sims.map[id], seat.pos, seat.yaw, 'meeting')
      },
    })
  })
}

function startWork(sims: Sims, t: number) {
  sims.phase = 'work'
  // fase kerja lebih panjang — beri waktu sesi PS5 & ngopi tuntas
  sims.phaseEnd = t + 75 + Math.random() * 20
  const store = useOfficeStore.getState()
  store.pushFeed('Rapat selesai — kembali ke meja kerja')

  // Matikan presentasi (TV kembali ke layar lobby)
  presentation.active = false
  presentation.slide = -1

  sims.gamePair = { fed: false }
  ps5.active = false

  for (const id of sims.order) {
    const sim = sims.map[id]
    sim.role = null
    const spot = WORKSPOTS[id]
    walkTo(sim, spot.seat, spot.yaw, 'working')
  }
}

// ---------- Berjalan ----------
function walkTo(
  sim: Sim,
  target: [number, number],
  yaw: number,
  goal: ActivityType,
  opts?: { holdCup?: boolean; role?: 'gamer' | 'watcher' | null }
) {
  // pathfinding graph: karakter tidak akan menembus furniture
  sim.path = buildNavPath(sim.pos, target)
  sim.faceYaw = yaw
  sim.goal = goal
  sim.sitting = false
  sim.holdingCup = opts?.holdCup ?? false
  sim.role = opts?.role ?? null
  sim.walkStart = undefined
  sim.stuckCheck = undefined
  sim.repathed = false
  useOfficeStore.getState().setStatus(sim.id, WALKING_LABEL[goal])
}

function moveAlongPath(sim: Sim, delta: number) {
  if (sim.path.length === 0) return
  const node = sim.path[0]
  const dx = node.x - sim.pos.x
  const dz = node.z - sim.pos.z
  const dist = Math.hypot(dx, dz)

  if (dist < 0.07) {
    sim.path.shift()
    return
  }
  const step = Math.min(WALK_SPEED * delta, dist)
  sim.pos.x += (dx / dist) * step
  sim.pos.z += (dz / dist) * step
  sim.yaw = Math.atan2(dx, dz)
  sim.walkCycle = (sim.walkCycle ?? 0) + delta * 9
}

// ---------- Pemisahan karakter (anti badan saling menembus) ----------
// Karakter yang hampir sampai di titik akhirnya (kursi/seat) tidak
// didorong keluar collider — mencegah "orbit" tanpa henti di sekitar kursi.
function inFinalApproach(sim: Sim): boolean {
  if (sim.path.length !== 1) return false
  const wp = sim.path[0]
  return Math.hypot(wp.x - sim.pos.x, wp.z - sim.pos.z) < 0.9
}

// v8: daftar collision PRE-ALOKASI (4 karakter + robot + kucing).
// Dulu map()+push() objek baru tiap frame → beban GC; sekarang nol alokasi.
type ColEntry = { pos: THREE.Vector3; walking: boolean; approach: boolean; sim?: Sim }
const _colEntries: ColEntry[] = Array.from({ length: 6 }, () => ({
  pos: new THREE.Vector3(),
  walking: false,
  approach: false,
}))

function resolveCharacterCollisions(sims: Sims) {
  const robot = getRobotSim()
  const cat = getCatSim()
  const list = _colEntries
  for (let i = 0; i < 4; i++) {
    const sim = sims.map[sims.order[i]]
    const e = list[i]
    e.pos = sim.pos
    e.walking = sim.path.length > 0
    e.approach = inFinalApproach(sim)
    e.sim = sim
  }
  list[4].pos = robot.pos
  list[4].walking = true
  list[4].approach = false
  list[4].sim = undefined
  // kucing ikut dihitung supaya tidak tertindih
  list[5].pos = cat.pos
  list[5].walking = cat.state === 'walking'
  list[5].approach = false
  list[5].sim = undefined
  const MIN_D = 0.55
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i]
      const b = list[j]
      // hanya dorong yang sedang berjalan; yang duduk/berdiri diam tetap
      if (!a.walking && !b.walking) continue
      // yang sedang mendekati kursinya jangan dipendorong (biar sampai duduk)
      if (a.walking && a.approach && !b.walking) continue
      if (b.walking && b.approach && !a.walking) continue
      const dx = b.pos.x - a.pos.x
      const dz = b.pos.z - a.pos.z
      const d = Math.hypot(dx, dz)
      if (d >= MIN_D || d < 1e-5) continue
      const push = (MIN_D - d) / 2
      const ux = dx / d
      const uz = dz / d
      if (a.walking && b.walking) {
        a.pos.x -= ux * push; a.pos.z -= uz * push
        b.pos.x += ux * push; b.pos.z += uz * push
        // SIDESTEP: dorongan menyamping selang-seling supaya dua pejalan
        // kaki saling berhadapan TIDAK macet saling blokir (anti deadlock)
        const side = i % 2 === 0 ? 1 : -1
        const px = -uz * 0.3 * push * side
        const pz = ux * 0.3 * push * side
        a.pos.x += px; a.pos.z += pz
        b.pos.x -= px; b.pos.z -= pz
        // catat waktu terdorong → untuk bubble "permisi"
        if (a.sim) a.sim.pushTime = (a.sim.pushTime ?? 0) + 0.016
        if (b.sim) b.sim.pushTime = (b.sim.pushTime ?? 0) + 0.016
      } else if (a.walking) {
        a.pos.x -= ux * push * 2; a.pos.z -= uz * push * 2
        if (a.sim) a.sim.pushTime = (a.sim.pushTime ?? 0) + 0.016
      } else {
        b.pos.x += ux * push * 2; b.pos.z += uz * push * 2
        if (b.sim) b.sim.pushTime = (b.sim.pushTime ?? 0) + 0.016
      }
    }
  }

  // dorong keluar dari furniture (kecuali sedang mendekati kursi)
  for (const id of sims.order) {
    const sim = sims.map[id]
    if (sim.path.length > 0 && !inFinalApproach(sim)) pushOutOfColliders(sim.pos)
  }
  pushOutOfColliders(robot.pos, 0.33)
  // catatan: kucing TIDAK didorong keluar collider — tempat tidurnya adalah
  // collider itu sendiri; jalannya sudah difilter LOS catLosClear
}

// ---------- Saat tiba di tujuan ----------
function onArrive(sim: Sim, t: number, sims: Sims) {
  const store = useOfficeStore.getState()
  store.setStatus(sim.id, STATUS_LABEL[sim.activity])

  switch (sim.activity) {
    case 'working':
      sim.holdingCup = false
      if (Math.random() < 0.6) store.say(sim.id, pick(PHRASES.working))
      sim.nextThink = t + 7 + Math.random() * 7
      break
    case 'meeting':
      store.say(sim.id, pick(PHRASES.meetingReply))
      sim.nextThink = t + 5 + Math.random() * 5
      break
    case 'presenting': {
      store.say(sim.id, pick(PHRASES.presenting))
      sim.nextThink = t + 6 + Math.random() * 4
      // Jawaban karyawan bergantian
      EMPLOYEES.forEach((id, i) => {
        sims.pending.push({
          at: t + 2.2 + i * 2.3,
          run: () => {
            const st = useOfficeStore.getState()
            if (sims.map[id].activity === 'meeting') st.say(id, pick(PHRASES.meetingReply))
          },
        })
      })
      break
    }
    case 'coffee':
      store.say(sim.id, pick(PHRASES.coffee))
      sim.nextThink = t + 6 + Math.random() * 3
      break
    case 'patrolling':
      store.say(sim.id, pick(PHRASES.patrol))
      sim.nextThink = t + 4 + Math.random() * 3
      break
    case 'gaming': {
      // sampai di beanbag: sesi game dimulai
      ps5.active = true
      ps5.sessionAt = t
      sim.nextThink = t + 13 + Math.random() * 7
      if (!sims.gamePair.fed) {
        sims.gamePair.fed = true
        const mate = sims.gamePair.watcher
        store.pushFeed(mate ? `${sim.id} & ${mate} main PS5 bareng` : `${sim.id} mulai main PS5`)
      }
      break
    }
    case 'watching': {
      sim.nextThink = t + 13 + Math.random() * 7
      if (!sims.gamePair.fed) {
        sims.gamePair.fed = true
        const mate = sims.gamePair.gamer
        store.pushFeed(mate ? `${sim.id} & ${mate} main PS5 bareng` : `${sim.id} menonton PS5`)
      }
      break
    }
    case 'petting': {
      // elus kucing — kucing berubah jadi purr
      store.say(sim.id, pick(PHRASES.petting))
      const cat = getCatSim()
      if (cat.state === 'sleeping' || cat.state === 'idle' || cat.state === 'walking') {
        cat.state = 'petted'
        cat.stateUntil = t + 4.5
        cat.target = null
      }
      store.pushFeed(`${sim.id} mengelus mochi — purrrr...`)
      sim.nextThink = t + 6.5 + Math.random() * 3
      break
    }
    case 'window':
      store.say(sim.id, pick(PHRASES.window))
      sim.nextThink = t + 9 + Math.random() * 4
      break
    default:
      sim.nextThink = t + 6
  }
}

// ---------- Keputusan mikro ----------
function think(sim: Sim, sims: Sims, t: number) {
  const store = useOfficeStore.getState()
  const workPhase = sims.phase === 'work'

  switch (sim.activity) {
    case 'working': {
      if (sim.id === 'dhama') {
        if (!workPhase) { sim.nextThink = t + 10; return }
        const roll = Math.random()
        if (roll < 0.42) {
          const pt = PATROL_POINTS[sims.patrolIndex % PATROL_POINTS.length]
          sims.patrolIndex++
          walkTo(sim, pt, sim.faceYaw, 'patrolling')
          return
        }
        if (roll < 0.64) {
          walkTo(sim, WINDOW_SPOT.pos, WINDOW_SPOT.yaw, 'window')
          return
        }
        if (roll < 0.72 && !sims.order.some((o) => sims.map[o].activity === 'coffee' || sims.map[o].goal === 'coffee')) {
          walkTo(sim, COFFEE.stand.pos, COFFEE.stand.yaw, 'coffee')
          return
        }
        sim.nextThink = t + 9 + Math.random() * 7
        return
      }

      // Karyawan
      if (!workPhase) { sim.nextThink = t + 12; return }
      const pair = sims.gamePair
      if (!pair.gamer && !sims.order.some((o) => sims.map[o].goal === 'gaming') && Math.random() < 0.42) {
        pair.gamer = sim.id
        walkTo(sim, PS5.gamer.pos, PS5.gamer.yaw, 'gaming', { role: 'gamer' })
        return
      }
      if (pair.gamer && pair.gamer !== sim.id && !pair.watcher && Math.random() < 0.62) {
        pair.watcher = sim.id
        walkTo(sim, PS5.watcher.pos, PS5.watcher.yaw, 'watching', { role: 'watcher' })
        return
      }
      // peluang mengelus kucing — hanya saat kucing dekat tempatnya & santai
      const cat = getCatSim()
      const catNearHome = Math.hypot(cat.pos.x - CAT.home[0], cat.pos.z - CAT.home[1]) < 0.75
      const catFree = cat.state === 'sleeping' || cat.state === 'idle'
      const someonePetting = sims.order.some((o) => sims.map[o].activity === 'petting' || sims.map[o].goal === 'petting')
      if (!someonePetting && catNearHome && catFree && Math.random() < 0.3) {
        walkTo(sim, CAT.petSpot, Math.PI, 'petting')
        return
      }
      const someoneDrinking = sims.order.some((o) => sims.map[o].activity === 'coffee' || sims.map[o].goal === 'coffee')
      if (!someoneDrinking && Math.random() < 0.4) {
        walkTo(sim, COFFEE.stand.pos, COFFEE.stand.yaw, 'coffee')
        return
      }
      if (Math.random() < 0.3) store.say(sim.id, pick(PHRASES.working))
      sim.nextThink = t + 8 + Math.random() * 6
      break
    }
    case 'patrolling': {
      if (Math.random() < 0.55) {
        const pt = PATROL_POINTS[sims.patrolIndex % PATROL_POINTS.length]
        sims.patrolIndex++
        walkTo(sim, pt, sim.faceYaw, 'patrolling')
      } else {
        const spot = WORKSPOTS.dhama
        walkTo(sim, spot.seat, spot.yaw, 'working')
      }
      break
    }
    case 'coffee': {
      const spot = WORKSPOTS[sim.id]
      walkTo(sim, spot.seat, spot.yaw, 'working', { holdCup: true })
      break
    }
    case 'window': {
      if (Math.random() < 0.35) {
        const pt = PATROL_POINTS[sims.patrolIndex % PATROL_POINTS.length]
        sims.patrolIndex++
        walkTo(sim, pt, sim.faceYaw, 'patrolling')
      } else {
        const spot = WORKSPOTS.dhama
        walkTo(sim, spot.seat, spot.yaw, 'working')
      }
      break
    }
    case 'gaming': {
      // selesai main — controller diletakkan, giliran penonton
      ps5.active = false
      if (sims.gamePair.gamer === sim.id) sims.gamePair.gamer = undefined
      // watcher gantian jadi pemain (permainan terus hidup)
      const w = sims.gamePair.watcher
      if (w && w !== sim.id && sims.map[w].activity === 'watching') {
        sims.gamePair.watcher = undefined
        sims.gamePair.gamer = w
        walkTo(sims.map[w], PS5.gamer.pos, PS5.gamer.yaw, 'gaming', { role: 'gamer' })
        store.pushFeed(`${w} gantian main PS5`)
      }
      sim.role = null
      const spot = WORKSPOTS[sim.id]
      walkTo(sim, spot.seat, spot.yaw, 'working')
      break
    }
    case 'watching': {
      if (sims.gamePair.watcher === sim.id) sims.gamePair.watcher = undefined
      sim.role = null
      const spot = WORKSPOTS[sim.id]
      walkTo(sim, spot.seat, spot.yaw, 'working')
      break
    }
    case 'petting': {
      // selesai mengelus — kembali ke meja
      const spot = WORKSPOTS[sim.id]
      walkTo(sim, spot.seat, spot.yaw, 'working')
      break
    }
    case 'meeting': {
      if (Math.random() < 0.55) store.say(sim.id, pick(PHRASES.meetingReply))
      sim.nextThink = t + 6 + Math.random() * 5
      break
    }
    case 'presenting': {
      store.say(sim.id, pick(PHRASES.presenting))
      sim.nextThink = t + 7 + Math.random() * 4
      break
    }
    default:
      sim.nextThink = t + 8
  }
}

// Spot PS5 & kucing digunakan langsung dari konstanta

// ---------- Kucing "mochi": AI sederhana ----------
function updateCat(t: number, d: number) {
  const cat = getCatSim()
  const store = useOfficeStore.getState()

  const feed = (msg: string) => {
    if (t - cat.lastFeed > 12) {
      cat.lastFeed = t
      store.pushFeed(msg)
    }
  }

  switch (cat.state) {
    case 'sleeping': {
      cat.pos.set(CAT.home[0], 0, CAT.home[1])
      cat.yaw = Math.PI
      if (t >= cat.stateUntil) decideCat(cat, t, feed)
      break
    }
    case 'petted': {
      if (t >= cat.stateUntil) {
        cat.state = 'sleeping'
        cat.stateUntil = t + 18 + Math.random() * 18
        feed('mochi kembali tidur setelah dielus')
      }
      break
    }
    case 'idle': {
      if (t >= cat.stateUntil) decideCat(cat, t, feed)
      break
    }
    case 'playing': {
      // bermain di dekat bola benang
      if (t >= cat.stateUntil) {
        if (Math.random() < 0.5) {
          feed('mochi lelah bermain — pulang tidur ke tempatnya')
          cat.target = CAT.home
          cat.state = 'walking'
          cat.walkCycle = 0
        } else {
          cat.state = 'idle'
          cat.stateUntil = t + 3 + Math.random() * 4
        }
      }
      break
    }
    case 'walking': {
      if (!cat.target) { cat.state = 'idle'; cat.stateUntil = t + 2; break }
      const dx = cat.target[0] - cat.pos.x
      const dz = cat.target[1] - cat.pos.z
      const dist = Math.hypot(dx, dz)
      if (dist < 0.14) {
        // sampai tujuan
        if (Math.hypot(cat.pos.x - CAT.home[0], cat.pos.z - CAT.home[1]) < 0.35) {
          cat.state = 'sleeping'
          cat.stateUntil = t + 18 + Math.random() * 20
          feed('mochi memilih tempat tidurnya dan mulai tidur')
        } else {
          cat.state = 'idle'
          cat.stateUntil = t + 2.5 + Math.random() * 3
        }
        cat.target = null
        break
      }
      const step = Math.min(CAT.speed * d, dist)
      cat.pos.x += (dx / dist) * step
      cat.pos.z += (dz / dist) * step
      cat.yaw = Math.atan2(dx, dz)
      cat.walkCycle += d * 11
      break
    }
  }
}

function decideCat(cat: CatSim, t: number, feed: (msg: string) => void) {
  const roll = Math.random()
  if (roll < 0.34) {
    // pulang tidur
    cat.target = CAT.home
    cat.state = 'walking'
    cat.walkCycle = 0
    return
  }
  if (roll < 0.52) {
    // bermain bola benang
    const distYarn = Math.hypot(cat.pos.x - CAT.yarn[0], cat.pos.z - CAT.yarn[1])
    if (distYarn < 1.6) {
      cat.pos.set(CAT.yarn[0], 0, CAT.yarn[1] - 0.42)
      cat.yaw = Math.PI
      cat.state = 'playing'
      cat.stateUntil = t + 5 + Math.random() * 5
      feed('mochi bermain bola benang')
    } else {
      cat.target = CAT.yarn
      cat.state = 'walking'
      cat.walkCycle = 0
    }
    return
  }
  if (roll < 0.78) {
    // jalan-jalan — pilih titik yang bisa dicapai langsung (LOS)
    const opts = CAT.roam
    for (let k = 0; k < 8; k++) {
      const p = opts[Math.floor(Math.random() * opts.length)]
      if (catLosClear(cat.pos.x, cat.pos.z, p[0], p[1])) {
        cat.target = p
        cat.state = 'walking'
        cat.walkCycle = 0
        return
      }
    }
    cat.state = 'idle'
    cat.stateUntil = t + 3
    return
  }
  // duduk santai saja
  cat.state = 'idle'
  cat.stateUntil = t + 3.5 + Math.random() * 4
}

// ---------- Robot pembersih (OB) ----------
function updateRobot(
  t: number,
  d: number,
  store: ReturnType<typeof useOfficeStore.getState>,
  lastZone: React.RefObject<string>
) {
  const r = getRobotSim()
  if (t < r.pauseUntil) {
    store.setRobotStatus(r.status) // sudah cache; setState identik diabaikan
    return
  }

  const target = OB_PATH[r.idx % OB_PATH.length]
  const dx = target[0] - r.pos.x
  const dz = target[1] - r.pos.z
  const dist = Math.hypot(dx, dz)

  if (dist < 0.12) {
    r.idx = (r.idx + 1) % OB_PATH.length
    // kadang berhenti menyedot debu sebentar
    if (Math.random() < 0.2) {
      r.pauseUntil = t + 2.2 + Math.random() * 1.8
      // status disiapkan SEKALI saat masuk jeda (v8: tanpa alokasi string per frame)
      r.status = `Membersihkan ${r.zone}...`
    }
    return
  }

  const step = Math.min(OB_SPEED * d, dist)
  r.pos.x += (dx / dist) * step
  r.pos.z += (dz / dist) * step
  r.yaw = Math.atan2(dx, dz)

  const zone = obZoneName(r.pos.x, r.pos.z)
  if (zone !== lastZone.current) {
    lastZone.current = zone
    r.zone = zone
    store.pushFeed(`OB mulai membersihkan ${zone}`)
    store.setRobotStatus(`Menuju ${zone}...`)
  }
}

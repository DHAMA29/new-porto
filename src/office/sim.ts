import * as THREE from 'three'
import {
  OB,
  OB_WAYPOINTS,
  COLLIDERS,
  NAV_NODES,
  ROOM,
  CAT,
  type Collider,
  type ActivityType,
  type CharacterId,
} from './constants'

// ============================================================
// State simulasi per karakter — dimutasi tiap frame oleh Director,
// dibaca langsung oleh komponen Character (tanpa re-render React).
// ============================================================
export interface Sim {
  id: CharacterId
  activity: ActivityType      // aktivitas saat ini
  goal: ActivityType          // aktivitas setelah berjalan selesai
  pos: THREE.Vector3          // posisi kaki di lantai
  path: THREE.Vector3[]       // antrean waypoint
  yaw: number                 // arah hadap saat ini
  faceYaw: number             // arah hadap target
  sitting: boolean
  holdingCup: boolean
  nextThink: number           // waktu keputusan berikutnya (detik)
  typingSpeed: number         // variasi kecepatan mengetik
  walkPhase: number           // offset fase animasi jalan
  walkCycle?: number          // siklus animasi jalan berjalan
  blinkOffset: number         // offset kedipan mata
  role: 'gamer' | 'watcher' | null    // peran di sudut PS5
  walkStart?: number          // waktu mulai jalan (untuk watchdog anti-stuck)
  repathed?: boolean          // sudah pernah di-repath untuk jalan ini
  stuckCheck?: { t: number; x: number; z: number }  // deteksi macet (progress)
  pushTime?: number           // akumulasi waktu terdorong (untuk yield)
  lastPardon?: number         // bubble "permisi" terakhir
}

export interface PendingWalk {
  at: number
  run: () => void
}

export interface Sims {
  phase: 'work' | 'meeting'
  phaseEnd: number
  map: Record<CharacterId, Sim>
  order: CharacterId[]
  patrolIndex: number
  gamePair: { gamer?: CharacterId; watcher?: CharacterId; fed: boolean }
  pending: PendingWalk[]
}

export function createSims(): Sims {
  const map = {} as Record<CharacterId, Sim>
  const order: CharacterId[] = ['dhama', 'claude', 'zai', 'chatgpt']
  const starts: Record<CharacterId, [number, number]> = {
    dhama: [10.9, 9.55],
    claude: [-6.0, -3.25],
    zai: [-6.0, 0.25],
    chatgpt: [-2.4, -3.25],
  }
  for (const id of order) {
    map[id] = {
      id,
      activity: 'working',
      goal: 'working',
      pos: new THREE.Vector3(starts[id][0], 0, starts[id][1]),
      path: [],
      yaw: WORK_YAW[id],
      faceYaw: WORK_YAW[id],
      sitting: true,
      holdingCup: false,
      nextThink: 4 + Math.random() * 6,
      typingSpeed: 11 + Math.random() * 5,
      walkPhase: Math.random() * Math.PI * 2,
      blinkOffset: Math.random() * 3.4,
      role: null,
    }
  }
  return {
    phase: 'work',
    phaseEnd: 24 + Math.random() * 8,
    map,
    order,
    patrolIndex: 0,
    gamePair: { fed: false },
    pending: [],
  }
}

const WORK_YAW: Record<CharacterId, number> = {
  dhama: Math.PI,
  claude: 0,
  zai: Math.PI,
  chatgpt: 0,
}

// Singleton state simulasi (diubah-ubah langsung oleh Director tiap frame)
let _sims: Sims | null = null
export function getOfficeSims(): Sims {
  if (!_sims) _sims = createSims()
  return _sims
}

// ============================================================
// Robot pembersih (OB)
// ============================================================
export interface RobotSim {
  pos: THREE.Vector3
  yaw: number
  idx: number
  pauseUntil: number
  status: string
  zone: string
}

let _robot: RobotSim | null = null
export function getRobotSim(): RobotSim {
  if (!_robot) {
    _robot = {
      pos: new THREE.Vector3(OB.start[0], 0, OB.start[1]),
      yaw: 0,
      idx: 1,
      pauseUntil: 0,
      status: 'Mulai membersihkan...',
      zone: 'area kerja',
    }
  }
  return _robot
}

export const OB_SPEED = OB.speed
export const OB_PATH = OB_WAYPOINTS

// ============================================================
// Kucing kantor "mochi" — tidur di tempatnya, jalan-jalan,
// bermain bola benang, bisa dielus karakter.
// ============================================================
export type CatState = 'sleeping' | 'idle' | 'walking' | 'playing' | 'petted'

export interface CatSim {
  pos: THREE.Vector3
  yaw: number
  state: CatState
  target: [number, number] | null   // tujuan jalan (null = tidak berjalan)
  nextDecision: number
  stateUntil: number                // batas waktu state saat ini
  walkCycle: number                 // fase animasi jalan/tail
  lastFeed: number
}

let _cat: CatSim | null = null
export function getCatSim(): CatSim {
  if (!_cat) {
    _cat = {
      pos: new THREE.Vector3(CAT.home[0], 0, CAT.home[1]),
      yaw: Math.PI,
      state: 'sleeping',
      target: null,
      nextDecision: 14 + Math.random() * 10,
      stateUntil: 14 + Math.random() * 10,
      walkCycle: 0,
      lastFeed: -99,
    }
  }
  return _cat
}

// ============================================================
// Navigasi: graph node + BFS + LOS terhadap collider
// ============================================================
function segAabbHit(
  ax: number, az: number, bx: number, bz: number,
  minx: number, maxx: number, minz: number, maxz: number
): boolean {
  const dx = bx - ax
  const dz = bz - az
  let tmin = 0
  let tmax = 1
  if (Math.abs(dx) < 1e-9) {
    if (ax < minx || ax > maxx) return false
  } else {
    let t1 = (minx - ax) / dx
    let t2 = (maxx - ax) / dx
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp }
    tmin = Math.max(tmin, t1)
    tmax = Math.min(tmax, t2)
    if (tmin > tmax) return false
  }
  if (Math.abs(dz) < 1e-9) {
    if (az < minz || az > maxz) return false
  } else {
    let t1 = (minz - az) / dz
    let t2 = (maxz - az) / dz
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp }
    tmin = Math.max(tmin, t1)
    tmax = Math.min(tmax, t2)
    if (tmin > tmax) return false
  }
  return true
}

function segCircleHit(
  ax: number, az: number, bx: number, bz: number,
  cx: number, cz: number, r: number
): boolean {
  const dx = bx - ax
  const dz = bz - az
  const len2 = dx * dx + dz * dz
  let t = 0
  if (len2 > 1e-9) {
    t = ((cx - ax) * dx + (cz - az) * dz) / len2
    t = Math.max(0, Math.min(1, t))
  }
  const px = ax + dx * t
  const pz = az + dz * t
  const ddx = px - cx
  const ddz = pz - cz
  return ddx * ddx + ddz * ddz < r * r
}

const LOS_PAD = 0.28

function pointInCollider(x: number, z: number, c: Collider, pad: number): boolean {
  if (c.kind === 'rect') {
    return x > c.x - c.hx - pad && x < c.x + c.hx + pad && z > c.z - c.hz - pad && z < c.z + c.hz + pad
  }
  const dx = x - c.x
  const dz = z - c.z
  return dx * dx + dz * dz < (c.r + pad) * (c.r + pad)
}

function losClear(ax: number, az: number, bx: number, bz: number): boolean {
  for (const c of COLLIDERS) {
    // endpoint yang berada di dalam collider diabaikan (spot duduk legitimate)
    if (pointInCollider(ax, az, c, LOS_PAD) || pointInCollider(bx, bz, c, LOS_PAD)) continue
    let hit = false
    if (c.kind === 'rect') {
      hit = segAabbHit(ax, az, bx, bz, c.x - c.hx - LOS_PAD, c.x + c.hx + LOS_PAD, c.z - c.hz - LOS_PAD, c.z + c.hz + LOS_PAD)
    } else {
      hit = segCircleHit(ax, az, bx, bz, c.x, c.z, c.r + LOS_PAD)
    }
    if (hit) return false
  }
  return true
}

// adjacency antar node NAV_NODES (dihitung sekali)
let _adj: number[][] | null = null
function getAdjacency(): number[][] {
  if (_adj) return _adj
  const n = NAV_NODES.length
  const adj: number[][] = Array.from({ length: n }, () => [])
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const [ax, az] = NAV_NODES[i]
      const [bx, bz] = NAV_NODES[j]
      const dist = Math.hypot(bx - ax, bz - az)
      if (dist > 7.5) continue
      if (losClear(ax, az, bx, bz)) {
        adj[i].push(j)
        adj[j].push(i)
      }
    }
  }
  _adj = adj
  return adj
}

function nearestNodeIdx(x: number, z: number): number {
  let best = 0
  let bestD = Infinity
  for (let i = 0; i < NAV_NODES.length; i++) {
    const [nx, nz] = NAV_NODES[i]
    const d = Math.hypot(nx - x, nz - z)
    if (d < bestD) { bestD = d; best = i }
  }
  return best
}

function nearestNodeWithLos(x: number, z: number): number {
  let best = -1
  let bestD = Infinity
  for (let i = 0; i < NAV_NODES.length; i++) {
    const [nx, nz] = NAV_NODES[i]
    const d = Math.hypot(nx - x, nz - z)
    if (d < bestD && losClear(x, z, nx, nz)) { bestD = d; best = i }
  }
  return best >= 0 ? best : nearestNodeIdx(x, z)
}

// BFS terpendek antar node
function bfsPath(s: number, t: number): number[] {
  if (s === t) return [s]
  const adj = getAdjacency()
  const prev = new Array<number>(NAV_NODES.length).fill(-1)
  const seen = new Array<boolean>(NAV_NODES.length).fill(false)
  const queue = [s]
  seen[s] = true
  while (queue.length) {
    const cur = queue.shift()!
    for (const nx of adj[cur]) {
      if (seen[nx]) continue
      seen[nx] = true
      prev[nx] = cur
      if (nx === t) {
        const path: number[] = [t]
        let p = cur
        while (p !== s) { path.unshift(p); p = prev[p] }
        return path
      }
      queue.push(nx)
    }
  }
  return [s, t]
}

// Rute lengkap: posisi sekarang -> node -> ... -> target
export function buildNavPath(from: THREE.Vector3, to: [number, number]): THREE.Vector3[] {
  const path: THREE.Vector3[] = []
  const direct = losClear(from.x, from.z, to[0], to[1])
  if (direct) {
    path.push(new THREE.Vector3(to[0], 0, to[1]))
    return path
  }
  const s = nearestNodeWithLos(from.x, from.z)
  const t = nearestNodeWithLos(to[0], to[1])
  const nodePath = bfsPath(s, t)
  for (const idx of nodePath) {
    const [nx, nz] = NAV_NODES[idx]
    // skip node yang terlalu dekat dengan titik awal
    if (path.length === 0 && Math.hypot(nx - from.x, nz - from.z) < 0.5) continue
    path.push(new THREE.Vector3(nx, 0, nz))
  }
  path.push(new THREE.Vector3(to[0], 0, to[1]))
  // pemangkasan jalur (string pulling ringan)
  for (let i = 0; i < path.length - 2; i++) {
    while (
      i + 2 < path.length &&
      losClear(path[i].x, path[i].z, path[i + 2].x, path[i + 2].z)
    ) {
      path.splice(i + 1, 1)
    }
  }
  return path
}

// dorong posisi keluar dari collider (anti badan menembus meja)
export function pushOutOfColliders(pos: THREE.Vector3, radius = 0.28) {
  for (const c of COLLIDERS) {
    if (c.kind === 'rect') {
      const minx = c.x - c.hx - radius
      const maxx = c.x + c.hx + radius
      const minz = c.z - c.hz - radius
      const maxz = c.z + c.hz + radius
      if (pos.x > minx && pos.x < maxx && pos.z > minz && pos.z < maxz) {
        const dl = pos.x - minx
        const dr = maxx - pos.x
        const dn = pos.z - minz
        const df = maxz - pos.z
        const m = Math.min(dl, dr, dn, df)
        if (m === dl) pos.x = minx
        else if (m === dr) pos.x = maxx
        else if (m === dn) pos.z = minz
        else pos.z = maxz
      }
    } else {
      const dx = pos.x - c.x
      const dz = pos.z - c.z
      const rr = c.r + radius
      const d2 = dx * dx + dz * dz
      if (d2 < rr * rr && d2 > 1e-8) {
        const d = Math.sqrt(d2)
        pos.x = c.x + (dx / d) * rr
        pos.z = c.z + (dz / d) * rr
      }
    }
  }
  // batas ruangan
  const bx = ROOM.W / 2 - 0.6
  const bz = ROOM.D / 2 - 0.6
  pos.x = Math.max(-bx, Math.min(bx, pos.x))
  pos.z = Math.max(-bz, Math.min(bz, pos.z))
}

// Jarak bebas hambatan langsung (LOS) untuk kucing — versi ringan
export function catLosClear(ax: number, az: number, bx: number, bz: number): boolean {
  for (const c of COLLIDERS) {
    if (pointInCollider(ax, az, c, 0.16) || pointInCollider(bx, bz, c, 0.16)) continue
    let hit = false
    if (c.kind === 'rect') {
      hit = segAabbHit(ax, az, bx, bz, c.x - c.hx - 0.16, c.x + c.hx + 0.16, c.z - c.hz - 0.16, c.z + c.hz + 0.16)
    } else {
      hit = segCircleHit(ax, az, bx, bz, c.x, c.z, c.r + 0.16)
    }
    if (hit) return false
  }
  return true
}

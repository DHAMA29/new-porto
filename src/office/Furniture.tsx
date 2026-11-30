import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  ScreenTexture, registerScreen, unregisterScreen, cycleScreen,
  makeNameplateTexture, makeSteamTexture, type ScreenKind,
} from './textures'
import {
  CHARACTERS, WORKSPOTS, DECOR_DESKS, MEETING, MEETING_TV, PS5, CAT, COFFEE, SERVER_ROOM,
  type CharacterId,
} from './constants'
import { lerpDayNight } from './night'
import { isClick } from './click'
import { useOfficeStore } from './store'

// ============================================================
// Furniture kantor v6 — layout open-office isometrik:
// meja kerja berpasangan, meja rapat BULAT, TV, kantor privat
// dhama (meja L), sudut PS5, pantry + espresso, lounge sofa,
// ruang server AI, tempat kucing, tanaman & lampu berdiri.
// ============================================================

// ---------- status mesin espresso (dibaca steam, di-set klik) ----------
export const espresso = { brewUntil: 0 }

export function Furniture() {
  return (
    <group>
      {/* Meja & kursi karyawan */}
      {(['claude', 'zai', 'chatgpt'] as CharacterId[]).map((id) => (
        <WorkDesk key={id} id={id} />
      ))}

      {/* Meja kosong ber-PC (dekorasi interaktif) */}
      {DECOR_DESKS.map((d, i) => (
        <DecorDesk key={i} desk={d.desk} yaw={d.yaw} kind={d.kind} seed={40 + i * 7} />
      ))}

      {/* Kantor privat dhama */}
      <ManagerOffice />

      {/* Area rapat: meja bulat + kursi + TV */}
      <MeetingArea />

      {/* Selatan: sudut PS5 + lounge + pantry + kucing */}
      <PS5Corner />
      <LoungeSet />
      <Pantry />
      <CatCorner />

      {/* Ruang server khusus (sudut barat-laut) */}
      <ServerRoom />

      <Plants />
      <FloorLamps />
      <EntranceMat />
    </group>
  )
}

// ============================================================
// Monitor dengan layar animatif + klik untuk ganti konten
// ============================================================
function Monitor({
  kind, seed, w = 0.62, h = 0.38, position, rotationY = 0, noStand = false,
}: {
  kind: ScreenKind
  seed: number
  w?: number
  h?: number
  position: [number, number, number]
  rotationY?: number
  noStand?: boolean
}) {
  const screen = useMemo(() => new ScreenTexture(kind, seed), [kind, seed])
  const id = useMemo(() => registerScreen(screen), [screen])
  useEffect(() => () => unregisterScreen(id), [id])

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        if (!isClick(e.nativeEvent)) return
        e.stopPropagation()
        cycleScreen(id)
      }}
      onPointerOver={() => { document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { document.body.style.cursor = 'auto' }}
    >
      {/* bezel */}
      <mesh position={[0, h / 2 + 0.02, 0]} castShadow>
        <boxGeometry args={[w + 0.05, h + 0.05, 0.035]} />
        <meshStandardMaterial color="#191d24" metalness={0.5} roughness={0.35} />
      </mesh>
      {/* layar */}
      <mesh position={[0, h / 2 + 0.02, 0.019]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial
          map={screen.tex}
          emissive="#ffffff"
          emissiveMap={screen.tex}
          emissiveIntensity={1.0}
          toneMapped={false}
        />
      </mesh>
      {/* tiang & kaki (v8: tanpa castShadow — kecil, bayangan tak terlihat) */}
      {!noStand && (
        <group>
          <mesh position={[0, 0.06, -0.01]}>
            <boxGeometry args={[0.05, 0.12, 0.04]} />
            <meshStandardMaterial color="#191d24" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.005, 0]}>
            <boxGeometry args={[0.26, 0.015, 0.16]} />
            <meshStandardMaterial color="#22262e" metalness={0.5} roughness={0.4} />
          </mesh>
        </group>
      )}
    </group>
  )
}

// ============================================================
// Meja kerja karyawan: PC tower + monitor + keyboard + mouse
// ============================================================
const SCREEN_KINDS: Record<CharacterId, 'code' | 'chat' | 'terminal'> = {
  claude: 'code',
  zai: 'chat',
  chatgpt: 'terminal',
  dhama: 'code',
}

function PcTower({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.19, 0.44, 0.42]} />
        <meshStandardMaterial color="#242830" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.1, 0.215]}>
        <circleGeometry args={[0.02, 10]} />
        <meshStandardMaterial color="#79c0ff" emissive="#79c0ff" emissiveIntensity={2.2} />
      </mesh>
      <mesh position={[0, 0.16, 0.212]}>
        <boxGeometry args={[0.13, 0.015, 0.005]} />
        <meshStandardMaterial color="#3a4150" />
      </mesh>
    </group>
  )
}

function DeskTop({ wood = '#a8785a', leg = '#8f6449' }: { wood?: string; leg?: string }) {
  return (
    <group>
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.06, 0.78]} />
        <meshStandardMaterial color={wood} roughness={0.55} />
      </mesh>
      <mesh position={[-0.75, 0.36, 0]}>
        <boxGeometry args={[0.07, 0.72, 0.72]} />
        <meshStandardMaterial color={leg} />
      </mesh>
      <mesh position={[0.75, 0.36, 0]}>
        <boxGeometry args={[0.07, 0.72, 0.72]} />
        <meshStandardMaterial color={leg} />
      </mesh>
    </group>
  )
}

function DeskAccessories() {
  return (
    <group>
      {/* Keyboard + mouse di sisi pengguna kursi */}
      <mesh position={[0, 0.755, -0.25]}>
        <boxGeometry args={[0.42, 0.02, 0.15]} />
        <meshStandardMaterial color="#2a2e37" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.767, -0.25]}>
        <boxGeometry args={[0.38, 0.006, 0.12]} />
        <meshStandardMaterial color="#3a4150" roughness={0.6} />
      </mesh>
      <mesh position={[0.34, 0.752, -0.22]}>
        <sphereGeometry args={[0.035, 10, 10]} />
        <meshStandardMaterial color="#2a2e37" />
      </mesh>
      {/* Mug */}
      <mesh position={[-0.52, 0.82, -0.05]}>
        <cylinderGeometry args={[0.05, 0.045, 0.1, 12]} />
        <meshStandardMaterial color="#e8e2d4" />
      </mesh>
      {/* Kertas */}
      <mesh position={[0.42, 0.755, 0.1]} rotation={[0, 0.3, 0]}>
        <boxGeometry args={[0.22, 0.008, 0.3]} />
        <meshStandardMaterial color="#f7f4ec" />
      </mesh>
    </group>
  )
}

function WorkDesk({ id }: { id: CharacterId }) {
  const info = CHARACTERS.find((c) => c.id === id)!
  const spot = WORKSPOTS[id]
  const plate = useMemo(() => makeNameplateTexture(info.name, info.role), [info.name, info.role])

  return (
    <group position={[spot.desk[0], 0, spot.desk[1]]} rotation={[0, spot.yaw, 0]}>
      <DeskTop />
      <DeskAccessories />

      {/* Monitor di tepi jauh meja, layar menghadap pengguna */}
      <Monitor kind={SCREEN_KINDS[id]} seed={id === 'claude' ? 3 : id === 'zai' ? 8 : 15} position={[0, 0.76, 0.28]} rotationY={Math.PI} />

      {/* PC tower di bawah meja */}
      <PcTower position={[0.52, 0.22, -0.1]} rotation={0.15} />

      {/* Nameplate di tepi meja sisi kursi, menghadap lorong */}
      <group position={[0, 0.78, -0.4]} rotation={[0, Math.PI, 0]}>
        <mesh>
          <boxGeometry args={[0.3, 0.085, 0.02]} />
          <meshStandardMaterial color="#1b1e25" />
        </mesh>
        <mesh position={[0, 0, 0.012]}>
          <planeGeometry args={[0.29, 0.08]} />
          <meshStandardMaterial map={plate} />
        </mesh>
      </group>

      {/* Kursi — tepat di bawah karakter saat duduk */}
      <group position={[0, 0, -0.95]}>
        <ChairBase />
      </group>
    </group>
  )
}

function DecorDesk({ desk, yaw, kind, seed }: { desk: [number, number]; yaw: number; kind: 'chart' | 'email'; seed: number }) {
  return (
    <group position={[desk[0], 0, desk[1]]} rotation={[0, yaw, 0]}>
      <DeskTop />
      <DeskAccessories />
      <Monitor kind={kind} seed={seed} position={[0, 0.76, 0.28]} rotationY={Math.PI} />
      <PcTower position={[0.52, 0.22, -0.1]} rotation={0.15} />
      <group position={[0, 0, -0.95]}>
        <ChairBase />
      </group>
    </group>
  )
}

// ============================================================
// Kursi ofis beroda (biru, ala gambar referensi)
// ============================================================
function ChairBase({ seatColor = '#4669b0' }: { seatColor?: string }) {
  return (
    <group>
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.44, 8]} />
        <meshStandardMaterial color="#2b2f38" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.26, 0.3, 0.05, 12]} />
        <meshStandardMaterial color="#22262f" />
      </mesh>
      <mesh position={[0, 0.47, 0]} castShadow>
        <boxGeometry args={[0.5, 0.09, 0.5]} />
        <meshStandardMaterial color={seatColor} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.78, -0.22]} rotation={[0.12, 0, 0]} castShadow>
        <boxGeometry args={[0.48, 0.55, 0.08]} />
        <meshStandardMaterial color={seatColor} roughness={0.8} />
      </mesh>
    </group>
  )
}

// ============================================================
// Kantor privat dhama: meja utama + meja L + rak buku + kabinet
// ============================================================
function ManagerOffice() {
  const spot = WORKSPOTS.dhama

  return (
    <group>
      <group position={[spot.desk[0], 0, spot.desk[1]]} rotation={[0, spot.yaw, 0]}>
        {/* Meja eksekutif lebih besar */}
        <mesh position={[0, 0.73, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.9, 0.07, 0.85]} />
          <meshStandardMaterial color="#5a3d28" roughness={0.5} />
        </mesh>
        <mesh position={[-0.88, 0.36, 0]}>
          <boxGeometry args={[0.08, 0.72, 0.8]} />
          <meshStandardMaterial color="#4a3220" />
        </mesh>
        <mesh position={[0.88, 0.36, 0]}>
          <boxGeometry args={[0.08, 0.72, 0.8]} />
          <meshStandardMaterial color="#4a3220" />
        </mesh>

        {/* Dua monitor */}
        <Monitor kind="chart" seed={21} position={[-0.42, 0.77, 0.28]} rotationY={Math.PI} />
        <Monitor kind="email" seed={34} position={[0.42, 0.77, 0.28]} rotationY={Math.PI} />

        {/* Tower */}
        <PcTower position={[0.8, 0.22, -0.12]} />

        {/* Keyboard, mouse, lampu meja, mug */}
        <mesh position={[-0.05, 0.765, -0.22]}>
          <boxGeometry args={[0.42, 0.02, 0.15]} />
          <meshStandardMaterial color="#2a2e37" roughness={0.5} />
        </mesh>
        <mesh position={[0.32, 0.762, -0.2]}>
          <sphereGeometry args={[0.035, 10, 10]} />
          <meshStandardMaterial color="#2a2e37" />
        </mesh>
        <group position={[-0.72, 0.77, -0.1]}>
          <mesh>
            <cylinderGeometry args={[0.07, 0.09, 0.03, 12]} />
            <meshStandardMaterial color="#22262e" metalness={0.5} />
          </mesh>
          <mesh position={[0.06, 0.16, 0]} rotation={[0, 0, -0.5]}>
            <cylinderGeometry args={[0.012, 0.012, 0.3, 8]} />
            <meshStandardMaterial color="#22262e" metalness={0.5} />
          </mesh>
          <mesh position={[0.13, 0.3, 0]} rotation={[0, 0, -0.35]}>
            <coneGeometry args={[0.07, 0.12, 12, 1, true]} />
            <meshStandardMaterial color="#3d4048" side={THREE.DoubleSide} metalness={0.4} />
          </mesh>
          <mesh position={[0.15, 0.27, 0]}>
            <sphereGeometry args={[0.03, 8, 8]} />
            <meshStandardMaterial color="#ffe9c4" emissive="#ffd98a" emissiveIntensity={1.2} />
          </mesh>
        </group>
        <mesh position={[0.55, 0.8, -0.12]}>
          <cylinderGeometry args={[0.05, 0.045, 0.1, 12]} />
          <meshStandardMaterial color="#c8cdd6" metalness={0.2} roughness={0.4} />
        </mesh>

        {/* Kursi manager — tepat di bawah dhama saat duduk */}
        <group position={[0, 0, -0.95]}>
          <ChairBase seatColor="#2e3542" />
        </group>
      </group>

      {/* Meja L (return) menempel dinding timur */}
      <group position={[12.4, 0, 6.4]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.5, 0.06, 0.72]} />
          <meshStandardMaterial color="#5a3d28" roughness={0.5} />
        </mesh>
        <mesh position={[-0.7, 0.36, 0]}>
          <boxGeometry args={[0.07, 0.72, 0.66]} />
          <meshStandardMaterial color="#4a3220" />
        </mesh>
        <mesh position={[0.7, 0.36, 0]}>
          <boxGeometry args={[0.07, 0.72, 0.66]} />
          <meshStandardMaterial color="#4a3220" />
        </mesh>
        <Monitor kind="chart" seed={55} position={[0, 0.76, 0.24]} rotationY={0} w={0.56} h={0.35} />
      </group>

      <Bookshelf />
      <FilingCabinet />
    </group>
  )
}

// ---------- Rak buku kantor manager ----------
function Bookshelf() {
  const books = useMemo(() => {
    const colors = ['#c8543f', '#2f6fd8', '#2f9e6e', '#e2b23c', '#9b6fe0', '#e8825c', '#3a4152']
    const rng = () => Math.random()
    const out: { x: number; y: number; w: number; h: number; c: string }[] = []
    for (let shelf = 0; shelf < 4; shelf++) {
      let x = -0.6
      while (x < 0.52) {
        const w = 0.05 + rng() * 0.06
        const h = 0.24 + rng() * 0.1
        out.push({ x: x + w / 2, y: h / 2, w, h, c: colors[Math.floor(rng() * colors.length)] })
        x += w + 0.015
        if (rng() < 0.12) x += 0.09
      }
    }
    return out
  }, [])

  return (
    <group position={[8.3, 0, 9.62]} rotation={[0, Math.PI, 0]}>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0, 0.12 + i * 0.46, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.4, 0.045, 0.3]} />
          <meshStandardMaterial color="#4a3220" roughness={0.55} />
        </mesh>
      ))}
      <mesh position={[-0.72, 0.8, 0]} castShadow>
        <boxGeometry args={[0.05, 1.75, 0.3]} />
        <meshStandardMaterial color="#4a3220" />
      </mesh>
      <mesh position={[0.72, 0.8, 0]} castShadow>
        <boxGeometry args={[0.05, 1.75, 0.3]} />
        <meshStandardMaterial color="#4a3220" />
      </mesh>
      <mesh position={[0, 1.72, 0]} castShadow>
        <boxGeometry args={[1.44, 0.05, 0.3]} />
        <meshStandardMaterial color="#4a3220" />
      </mesh>
      {books.map((b, i) => {
        const shelf = Math.floor(i / (books.length / 4))
        return (
          <mesh key={i} position={[b.x, 0.145 + shelf * 0.46 + b.y, 0]}>
            <boxGeometry args={[b.w, b.h, 0.2]} />
            <meshStandardMaterial color={b.c} roughness={0.8} />
          </mesh>
        )
      })}
    </group>
  )
}

// ---------- Kabinet arsip ----------
function FilingCabinet() {
  return (
    <group position={[12.55, 0, 3.6]}>
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.72, 0.84, 0.78]} />
        <meshStandardMaterial color="#4a5060" roughness={0.55} metalness={0.2} />
      </mesh>
      {[0.18, 0.44, 0.7].map((y, i) => (
        <group key={i}>
          <mesh position={[0, y, 0.4]}>
            <boxGeometry args={[0.5, 0.2, 0.02]} />
            <meshStandardMaterial color="#3d4450" roughness={0.5} />
          </mesh>
          <mesh position={[0, y, 0.42]}>
            <boxGeometry args={[0.14, 0.03, 0.015]} />
            <meshStandardMaterial color="#c8cdd6" metalness={0.6} />
          </mesh>
        </group>
      ))}
      {/* tanaman kecil di atas kabinet */}
      <mesh position={[0.2, 0.9, 0.2]}>
        <cylinderGeometry args={[0.07, 0.055, 0.12, 10]} />
        <meshStandardMaterial color="#c0603f" roughness={0.8} />
      </mesh>
      <mesh position={[0.2, 1.04, 0.2]}>
        <coneGeometry args={[0.07, 0.18, 7]} />
        <meshStandardMaterial color="#54a363" roughness={0.7} />
      </mesh>
    </group>
  )
}

// ============================================================
// Area rapat: MEJA BULAT besar + 6 kursi biru + TV dinding
// ============================================================
function MeetingArea() {
  const [cx, cz] = MEETING.tableCenter

  const chairs: { pos: [number, number]; yaw: number }[] = [
    ...Object.values(MEETING.seats).map((s) => ({ pos: s.pos, yaw: s.yaw })),
    ...MEETING.decorChairs,
  ]

  return (
    <group>
      {/* Meja bulat kayu */}
      <group position={[cx, 0, cz]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.05, 2.05, 0.09, 24]} />
          <meshStandardMaterial color="#a8785a" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.69, 0]}>
          <cylinderGeometry args={[2.1, 2.1, 0.02, 24]} />
          <meshStandardMaterial color="#8f6449" roughness={0.55} />
        </mesh>
        {/* kaki tengah + alas */}
        <mesh position={[0, 0.36, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.2, 0.7, 12]} />
          <meshStandardMaterial color="#3d2a1b" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.04, 0]} castShadow>
          <cylinderGeometry args={[0.62, 0.7, 0.08, 14]} />
          <meshStandardMaterial color="#3d2a1b" roughness={0.5} />
        </mesh>
        {/* tanaman kecil tengah meja */}
        <group position={[0, 0.79, 0]}>
          <mesh>
            <cylinderGeometry args={[0.09, 0.07, 0.14, 10]} />
            <meshStandardMaterial color="#c0603f" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <coneGeometry args={[0.09, 0.22, 7]} />
            <meshStandardMaterial color="#3f7d4e" roughness={0.7} />
          </mesh>
          <mesh position={[0.05, 0.2, 0.03]}>
            <coneGeometry args={[0.06, 0.16, 7]} />
            <meshStandardMaterial color="#54a363" roughness={0.7} />
          </mesh>
        </group>
        {/* gelas & dokumen */}
        {[[1.1, 0.5], [-1.0, -0.7], [0.2, -1.1]].map((p, i) => (
          <mesh key={i} position={[p[0], 0.85, p[1]]}>
            <cylinderGeometry args={[0.045, 0.04, 0.11, 12]} />
            <meshStandardMaterial color="#e8e2d4" transparent opacity={0.7} />
          </mesh>
        ))}
        <mesh position={[-0.6, 0.79, 0.9]} rotation={[0, 0.4, 0]}>
          <boxGeometry args={[0.3, 0.01, 0.4]} />
          <meshStandardMaterial color="#f7f4ec" />
        </mesh>
        <mesh position={[1.4, 0.79, -0.4]} rotation={[0, -0.3, 0]}>
          <boxGeometry args={[0.3, 0.01, 0.4]} />
          <meshStandardMaterial color="#f7f4ec" />
        </mesh>
      </group>

      {/* Kursi rapat (biru) */}
      {chairs.map((c, i) => (
        <group key={i} position={[c.pos[0], 0, c.pos[1]]} rotation={[0, c.yaw, 0]}>
          <ChairBase />
        </group>
      ))}

      {/* TV presentasi di dinding utara */}
      <group position={MEETING_TV.pos}>
        <mesh position={[0, 0, 0.03]} castShadow>
          <boxGeometry args={[2.6, 1.56, 0.06]} />
          <meshStandardMaterial color="#191d24" metalness={0.5} roughness={0.35} />
        </mesh>
        <Monitor kind="slide" seed={99} w={2.34} h={1.32} position={[0, 0.0, 0.07]} noStand />
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.3, 0.3, 0.04]} />
          <meshStandardMaterial color="#22262e" metalness={0.6} />
        </mesh>
      </group>
    </group>
  )
}

// ============================================================
// Sudut PS5: TV besar di meja media, konsol PS5 berdiri,
// dua beanbag menghadap TV, karpet, lampu LED aksen.
// ============================================================
function Beanbag({ color = '#3a3f4a', accent = '#525a68' }: { color?: string; accent?: string }) {
  return (
    <group>
      <mesh position={[0, 0.16, 0]} scale={[1.15, 0.62, 1.2]} castShadow receiveShadow>
        <sphereGeometry args={[0.5, 12, 9]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      {/* sandaran leher */}
      <mesh position={[0, 0.34, -0.26]} scale={[1.0, 0.62, 0.62]} castShadow>
        <sphereGeometry args={[0.42, 10, 8]} />
        <meshStandardMaterial color={accent} roughness={0.95} />
      </mesh>
      {/* jahitan */}
      <mesh position={[0, 0.18, 0.28]} rotation={[0.06, 0, 0]}>
        <boxGeometry args={[0.5, 0.02, 0.18]} />
        <meshStandardMaterial color={accent} roughness={0.9} />
      </mesh>
    </group>
  )
}

function PS5Corner() {
  const [tx, tz] = PS5.tv.pos
  const [gx, gz] = PS5.gamer.pos
  const [wx, wz] = PS5.watcher.pos
  const ledRef = useRef<THREE.MeshStandardMaterial>(null)

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (ledRef.current) {
      // LED biru PS5 menyala pelan; lebih hidup saat ada yang main
      ledRef.current.emissiveIntensity = 1.1 + Math.sin(t * 2.1) * 0.5
    }
  })

  return (
    <group>
      {/* karpet sudut gaming */}
      <mesh position={[-5.1, 0.035, 7.6]} receiveShadow>
        <boxGeometry args={[3.4, 0.03, 2.6]} />
        <meshStandardMaterial color="#3d3448" roughness={0.96} />
      </mesh>

      {/* meja media menempel dinding selatan */}
      <group position={[tx, 0, tz + 0.08]}>
        <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.62, 0.58]} />
          <meshStandardMaterial color="#2b2f38" roughness={0.5} metalness={0.15} />
        </mesh>
        {/* pintu kabinet */}
        {[-0.62, 0.62].map((x, i) => (
          <mesh key={i} position={[x, 0.36, 0.3]}>
            <boxGeometry args={[0.98, 0.5, 0.02]} />
            <meshStandardMaterial color="#3a3f4a" roughness={0.55} />
          </mesh>
        ))}
        {/* kaki (v8: tanpa castShadow) */}
        {[[-1.15, -0.2], [1.15, -0.2], [-1.15, 0.2], [1.15, 0.2]].map((p, i) => (
          <mesh key={i} position={[p[0], 0.025, p[1]]}>
            <cylinderGeometry args={[0.035, 0.03, 0.05, 8]} />
            <meshStandardMaterial color="#191d24" />
          </mesh>
        ))}

        {/* TV besar di atas meja, layar menghadap utara (ke beanbag) */}
        <group position={[0, 1.32, -0.02]}>
          <mesh castShadow>
            <boxGeometry args={[2.15, 1.24, 0.07]} />
            <meshStandardMaterial color="#191d24" metalness={0.5} roughness={0.35} />
          </mesh>
          <Monitor kind="game" seed={77} w={2.0} h={1.12} position={[0, 0, 0.045]} rotationY={Math.PI} noStand />
          {/* stand TV */}
          <mesh position={[0, -0.68, 0]}>
            <boxGeometry args={[0.5, 0.06, 0.3]} />
            <meshStandardMaterial color="#22262e" metalness={0.5} />
          </mesh>
        </group>

        {/* lampu LED aksen mengintip di tepi atas belakang TV */}
        <mesh position={[0, 2.1, 0.16]}>
          <boxGeometry args={[2.35, 0.03, 0.03]} />
          <meshStandardMaterial ref={ledRef} color="#7fd0ff" emissive="#4fa8ff" emissiveIntensity={1.2} toneMapped={false} />
        </mesh>

        {/* konsol PS5 berdiri di LANTAI di samping kanan meja media */}
        <group position={[1.45, 0, 0.12]} rotation={[0, 0, 0.015]}>
          {/* badan hitam tengah */}
          <mesh position={[0, 0.24, 0]} castShadow>
            <boxGeometry args={[0.13, 0.42, 0.26]} />
            <meshStandardMaterial color="#14161c" roughness={0.4} metalness={0.3} />
          </mesh>
          {/* dua plat putih melengkung khas PS5 */}
          <mesh position={[-0.085, 0.24, 0]} rotation={[0, 0.06, 0]} castShadow>
            <boxGeometry args={[0.035, 0.42, 0.28]} />
            <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
          </mesh>
          <mesh position={[0.085, 0.24, 0]} rotation={[0, -0.06, 0]} castShadow>
            <boxGeometry args={[0.035, 0.42, 0.28]} />
            <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
          </mesh>
          {/* strip LED biru */}
          <mesh position={[0, 0.13, 0.135]}>
            <boxGeometry args={[0.1, 0.012, 0.01]} />
            <meshStandardMaterial color="#9fd0ff" emissive="#4fa8ff" emissiveIntensity={2.2} toneMapped={false} />
          </mesh>
          {/* stand kecil */}
          <mesh position={[0, 0.012, 0]}>
            <boxGeometry args={[0.16, 0.024, 0.24]} />
            <meshStandardMaterial color="#22262e" />
          </mesh>
        </group>

        {/* controller cadangan di meja */}
        <group position={[-0.72, 0.71, 0.12]} rotation={[0, 0.5, 0]}>
          <mesh>
            <boxGeometry args={[0.13, 0.04, 0.075]} />
            <meshStandardMaterial color="#e8eaee" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.024, 0]}>
            <boxGeometry args={[0.05, 0.01, 0.02]} />
            <meshStandardMaterial color="#191d24" />
          </mesh>
        </group>
        {/* headset di meja */}
        <group position={[-0.95, 0.72, -0.14]} rotation={[0, -0.3, 0]}>
          <mesh>
            <torusGeometry args={[0.075, 0.012, 6, 14, Math.PI]} />
            <meshStandardMaterial color="#26221e" />
          </mesh>
          <mesh position={[-0.075, 0.0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.03, 0.03, 0.03, 8]} />
            <meshStandardMaterial color="#26221e" />
          </mesh>
          <mesh position={[0.075, 0.0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.03, 0.03, 0.03, 8]} />
            <meshStandardMaterial color="#26221e" />
          </mesh>
        </group>
      </group>

      {/* dua beanbag menghadap TV */}
      <group position={[gx, 0, gz]} rotation={[0, PS5.gamer.yaw, 0]}>
        <Beanbag color="#3a3f4a" accent="#525a68" />
      </group>
      <group position={[wx, 0, wz]} rotation={[0, PS5.watcher.yaw, 0]}>
        <Beanbag color="#6b4a3f" accent="#8d6052" />
      </group>
    </group>
  )
}

// ============================================================
// Tempat kucing: keranjang kasur + bola benang + piring makan
// ============================================================
function CatCorner() {
  const yarnRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (yarnRef.current) {
      // bola benang berguling pelan bolak-balik
      yarnRef.current.position.x = CAT.yarn[0] + Math.sin(t * 1.1) * 0.06
      yarnRef.current.rotation.z = t * 0.8
      yarnRef.current.rotation.y = t * 0.5
    }
  })

  return (
    <group>
      {/* keranjang tempat tidur kucing */}
      <group position={[CAT.home[0], 0, CAT.home[1]]}>
        <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.42, 0.38, 0.1, 14]} />
          <meshStandardMaterial color="#8a6a48" roughness={0.85} />
        </mesh>
        {/* rim empuk */}
        <mesh position={[0, 0.13, 0]} castShadow>
          <torusGeometry args={[0.4, 0.075, 8, 16]} />
          <meshStandardMaterial color="#e8dfc8" roughness={0.95} />
        </mesh>
        {/* bantal */}
        <mesh position={[0, 0.1, 0]} scale={[1, 0.35, 1]} receiveShadow>
          <cylinderGeometry args={[0.36, 0.36, 0.09, 14]} />
          <meshStandardMaterial color="#d9c9a8" roughness={0.95} />
        </mesh>
        {/* mainan kecil di dalam keranjang */}
        <mesh position={[0.14, 0.145, 0.1]}>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial color="#c0603f" roughness={0.8} />
        </mesh>
      </group>

      {/* bola benang di lantai dekat keranjang */}
      <mesh ref={yarnRef} position={[CAT.yarn[0], 0.09, CAT.yarn[1]]} castShadow>
        <sphereGeometry args={[0.085, 12, 10]} />
        <meshStandardMaterial color="#d97b7b" roughness={0.9} />
      </mesh>

      {/* piring makan kucing */}
      <mesh position={[-1.72, 0.03, 8.9]} receiveShadow>
        <cylinderGeometry args={[0.14, 0.12, 0.05, 12]} />
        <meshStandardMaterial color="#8a8f99" roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[-1.72, 0.055, 8.9]}>
        <cylinderGeometry args={[0.1, 0.1, 0.02, 14]} />
        <meshStandardMaterial color="#b3593a" roughness={0.6} />
      </mesh>
    </group>
  )
}

// ============================================================
// Lounge: sofa ungu + sofa oranye + kursi biru + meja kopi
// ============================================================
function Sofa({ color = '#7c6bb0', accent = '#8d7cc2' }: { color?: string; accent?: string }) {
  return (
    <group>
      <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.85, 0.42, 0.85]} />
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.68, -0.32]} rotation={[0.12, 0, 0]} castShadow>
        <boxGeometry args={[1.85, 0.55, 0.2]} />
        <meshStandardMaterial color={accent} roughness={0.9} />
      </mesh>
      <mesh position={[-0.95, 0.55, 0]}>
        <boxGeometry args={[0.22, 0.45, 0.85]} />
        <meshStandardMaterial color={accent} roughness={0.9} />
      </mesh>
      <mesh position={[0.95, 0.55, 0]}>
        <boxGeometry args={[0.22, 0.45, 0.85]} />
        <meshStandardMaterial color={accent} roughness={0.9} />
      </mesh>
      <mesh position={[0.45, 0.6, -0.1]} rotation={[0.1, 0.3, 0.5]}>
        <boxGeometry args={[0.34, 0.34, 0.12]} />
        <meshStandardMaterial color="#e2d6b2" roughness={0.9} />
      </mesh>
    </group>
  )
}

function Armchair({ color = '#4669b0' }: { color?: string }) {
  return (
    <group>
      <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.82, 0.38, 0.8]} />
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.62, -0.3]} rotation={[0.12, 0, 0]} castShadow>
        <boxGeometry args={[0.82, 0.52, 0.18]} />
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
      <mesh position={[-0.4, 0.5, 0]}>
        <boxGeometry args={[0.16, 0.4, 0.8]} />
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
      <mesh position={[0.4, 0.5, 0]}>
        <boxGeometry args={[0.16, 0.4, 0.8]} />
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
    </group>
  )
}

function LoungeSet() {
  return (
    <group>
      {/* Sofa ungu menempel dinding barat, menghadap timur */}
      <group position={[-11.9, 0, 5.2]} rotation={[0, Math.PI / 2, 0]}>
        <Sofa color="#7c6bb0" accent="#8d7cc2" />
      </group>
      {/* Sofa oranye di dinding selatan, menghadap utara */}
      <group position={[-8.2, 0, 9.3]} rotation={[0, Math.PI, 0]}>
        <Sofa color="#d97b4f" accent="#e88d5e" />
      </group>
      {/* Kursi biru menghadap tengah lounge */}
      <group position={[-11.0, 0, 7.7]} rotation={[0, 2.6, 0]}>
        <Armchair color="#4669b0" />
      </group>

      {/* Meja kopi rendah */}
      <group position={[-10.2, 0, 6.1]}>
        <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.46, 0.46, 0.05, 20]} />
          <meshStandardMaterial color="#5a3d28" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.17, 0]}>
          <cylinderGeometry args={[0.05, 0.07, 0.32, 10]} />
          <meshStandardMaterial color="#3d2a1b" metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.26, 0.3, 0.06, 12]} />
          <meshStandardMaterial color="#3d2a1b" />
        </mesh>
        <mesh position={[0.12, 0.42, 0.08]}>
          <cylinderGeometry args={[0.04, 0.035, 0.09, 10]} />
          <meshStandardMaterial color="#e8e2d4" />
        </mesh>
        <mesh position={[-0.12, 0.37, -0.05]} rotation={[0, 0.4, 0]}>
          <boxGeometry args={[0.18, 0.02, 0.24]} />
          <meshStandardMaterial color="#f7f4ec" />
        </mesh>
      </group>
    </group>
  )
}

// ============================================================
// Pantry timur: counter + mesin espresso + kulkas + dispenser
// + meja bulat kecil
// ============================================================
function Pantry() {
  const steamTex = useMemo(() => makeSteamTexture(), [])
  const steamRefs = useRef<(THREE.Sprite | null)[]>([])
  const brewLightRef = useRef<THREE.MeshStandardMaterial>(null)

  const [mx, mz] = COFFEE.machine

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const brewing = Date.now() < espresso.brewUntil
    steamRefs.current.forEach((s, i) => {
      if (!s) return
      const cycle = ((t * (brewing ? 1.6 : 0.75) + i * 0.66) % 1)
      const y = 1.12 + cycle * 0.5
      s.position.set(mx + Math.sin(t * 1.4 + i * 2.1) * 0.045, y, mz + Math.cos(t * 1.1 + i) * 0.045)
      const sm = s.material as THREE.SpriteMaterial
      sm.opacity = (brewing ? 0.75 : 0.4) * (1 - cycle)
      const sc = 0.16 + cycle * 0.26
      s.scale.set(sc, sc, 1)
    })
    if (brewLightRef.current) {
      brewLightRef.current.emissiveIntensity = brewing ? 2.6 : 0.7 + Math.sin(t * 2.2) * 0.2
    }
  })

  return (
    <group>
      {/* Counter menempel dinding timur */}
      <group position={[12.45, 0, 0.6]}>
        <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.05, 0.92, 2.85]} />
          <meshStandardMaterial color="#3d4450" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.94, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 0.05, 2.95]} />
          <meshStandardMaterial color="#2b2f38" roughness={0.4} metalness={0.2} />
        </mesh>
        {/* gelas & botol di atas counter (sisi selatan) */}
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0.2, 1.02, 0.75 + i * 0.18]}>
            <cylinderGeometry args={[0.045, 0.04, 0.09, 10]} />
            <meshStandardMaterial color="#e8e2d4" />
          </mesh>
        ))}
        {[-0.5, -0.7, -0.9].map((z, i) => (
          <mesh key={i} position={[0.28, 1.06, z]}>
            <cylinderGeometry args={[0.032, 0.032, 0.22, 10]} />
            <meshStandardMaterial color={['#8a5a3b', '#5a7a4b', '#7a4b5a'][i]} roughness={0.4} />
          </mesh>
        ))}
        {/* microwave kecil (sisi utara) */}
        <group position={[0.12, 1.09, 1.35]}>
          <mesh>
            <boxGeometry args={[0.5, 0.28, 0.36]} />
            <meshStandardMaterial color="#22262e" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.02, 0.185]}>
            <boxGeometry args={[0.36, 0.18, 0.01]} />
            <meshStandardMaterial color="#101318" roughness={0.3} />
          </mesh>
        </group>
      </group>

      {/* Mesin espresso di atas counter, menghadap barat */}
      <group
        position={[mx, 0, mz]}
        rotation={[0, -Math.PI / 2, 0]}
        onClick={(e) => {
          if (!isClick(e.nativeEvent)) return
          e.stopPropagation()
          espresso.brewUntil = Date.now() + 4000
          useOfficeStore.getState().pushFeed('Mesin kopi menyeduh kopi segar...')
        }}
        onPointerOver={() => { document.body.style.cursor = 'pointer' }}
        onPointerOut={() => { document.body.style.cursor = 'auto' }}
      >
        <mesh position={[0, 1.22, 0]} castShadow>
          <boxGeometry args={[0.52, 0.4, 0.36]} />
          <meshStandardMaterial color="#22262e" metalness={0.65} roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.43, -0.02]} castShadow>
          <boxGeometry args={[0.54, 0.06, 0.4]} />
          <meshStandardMaterial color="#2b303a" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.06, 0.14]}>
          <boxGeometry args={[0.3, 0.14, 0.1]} />
          <meshStandardMaterial color="#191d24" metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.985, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.14, 10]} />
          <meshStandardMaterial color="#c8cdd6" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.985, 0.05]}>
          <cylinderGeometry args={[0.05, 0.042, 0.08, 12]} />
          <meshStandardMaterial color="#f5f2ea" />
        </mesh>
        <mesh position={[0.24, 1.05, 0.1]} rotation={[0.5, 0, 0.5]}>
          <cylinderGeometry args={[0.011, 0.011, 0.26, 8]} />
          <meshStandardMaterial color="#c8cdd6" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[-0.18, 1.3, 0.185]}>
          <circleGeometry args={[0.022, 10]} />
          <meshStandardMaterial ref={brewLightRef} color="#ffb14e" emissive="#ff9d2e" emissiveIntensity={0.8} />
        </mesh>
        <mesh position={[0, 0.965, 0.1]}>
          <boxGeometry args={[0.4, 0.012, 0.24]} />
          <meshStandardMaterial color="#191d24" metalness={0.5} />
        </mesh>
      </group>

      {/* uap kopi */}
      {[0, 1, 2].map((i) => (
        <sprite key={i} ref={(el) => { steamRefs.current[i] = el }} position={[mx, 1.2, mz]}>
          <spriteMaterial map={steamTex} transparent depthWrite={false} opacity={0.4} />
        </sprite>
      ))}

      {/* Kulkas */}
      <group position={[12.55, 0, 2.35]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.78, 1.84, 0.72]} />
          <meshStandardMaterial color="#9aa2ad" roughness={0.35} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.95, 0.38]}>
          <boxGeometry args={[0.05, 1.7, 0.04]} />
          <meshStandardMaterial color="#5a616c" roughness={0.4} metalness={0.3} />
        </mesh>
        <mesh position={[-0.22, 1.1, 0.4]}>
          <boxGeometry args={[0.1, 0.03, 0.03]} />
          <meshStandardMaterial color="#2b2f38" metalness={0.6} />
        </mesh>
        <mesh position={[-0.22, 0.75, 0.4]}>
          <boxGeometry args={[0.1, 0.03, 0.03]} />
          <meshStandardMaterial color="#2b2f38" metalness={0.6} />
        </mesh>
        {/* magnet & catatan */}
        <mesh position={[0.2, 1.35, 0.375]}>
          <boxGeometry args={[0.16, 0.12, 0.005]} />
          <meshStandardMaterial color="#f7f4ec" />
        </mesh>
      </group>

      {/* Dispenser air */}
      <group position={[12.55, 0, -1.6]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <boxGeometry args={[0.36, 1.1, 0.36]} />
          <meshStandardMaterial color="#e6e1d5" roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.25, 0]}>
          <sphereGeometry args={[0.16, 12, 9]} />
          <meshStandardMaterial color="#bcd8e6" transparent opacity={0.55} roughness={0.1} />
        </mesh>
        <mesh position={[0, 0.95, 0.19]}>
          <boxGeometry args={[0.1, 0.08, 0.03]} />
          <meshStandardMaterial color="#8a8f99" metalness={0.5} />
        </mesh>
      </group>

      {/* Meja bulat kecil pantry + 2 kursi */}
      <group position={[10.55, 0, 1.9]}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.55, 0.55, 0.06, 20]} />
          <meshStandardMaterial color="#a8785a" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.36, 0]}>
          <cylinderGeometry args={[0.07, 0.09, 0.7, 12]} />
          <meshStandardMaterial color="#3d2a1b" />
        </mesh>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.3, 0.36, 0.06, 12]} />
          <meshStandardMaterial color="#3d2a1b" />
        </mesh>
        {[0, 1].map((i) => (
          <group key={i} position={[0, 0, i === 0 ? -0.78 : 0.78]} rotation={[0, i === 0 ? 0 : Math.PI, 0]}>
            <ChairBase seatColor="#6a7bb5" />
          </group>
        ))}
      </group>
    </group>
  )
}

// ============================================================
// Ruang server khusus — sudut barat laut. Dinding setinggi 1.6m
// (pandangan kamera tetap bebas), pintu di dinding timur
// menghadap koridor. 3 rak AI + AC + monitor status + cahaya
// biru peralatan yang menyala 24 jam.
// ============================================================
function RackUnit({ ledRef, seed }: { ledRef: React.RefObject<THREE.MeshStandardMaterial | null>; seed: number }) {
  return (
    <group>
      {/* badan rack */}
      <mesh position={[0, 0.95, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 1.9, 0.82]} />
        <meshStandardMaterial color="#232b3c" roughness={0.5} metalness={0.35} />
      </mesh>
      {/* unit server berstrip */}
      {[0.55, 0.95, 1.35].map((y, i) => (
        <group key={i}>
          <mesh position={[0, y, 0.42]}>
            <boxGeometry args={[0.78, 0.26, 0.03]} />
            <meshStandardMaterial color="#2c3550" roughness={0.45} metalness={0.4} />
          </mesh>
          {/* ventilasi */}
          {[0, 1, 2, 3].map((k) => (
            <mesh key={k} position={[-0.22 + k * 0.14, y, 0.44]}>
              <boxGeometry args={[0.1, 0.16, 0.01]} />
              <meshStandardMaterial color="#171c2a" roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}
      {/* strip LED */}
      <mesh position={[0.26, 0.72, 0.44]}>
        <boxGeometry args={[0.05, 0.9, 0.012]} />
        <meshStandardMaterial ref={ledRef} color="#9fd0ff" emissive="#6fb4ff" emissiveIntensity={1.4} toneMapped={false} />
      </mesh>
      <mesh position={[0.33, 0.72, 0.44]}>
        <boxGeometry args={[0.03, 0.9, 0.012]} />
        <meshStandardMaterial color="#baffc9" emissive="#7fe89a" emissiveIntensity={0.9 + seed * 0.1} toneMapped={false} />
      </mesh>
      {/* kabel atas */}
      <mesh position={[0, 1.93, 0.2]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.035, 0.035, 0.7, 8]} />
        <meshStandardMaterial color="#1a1f2c" roughness={0.7} />
      </mesh>
    </group>
  )
}

function ServerRoom() {
  const led1 = useRef<THREE.MeshStandardMaterial>(null)
  const led2 = useRef<THREE.MeshStandardMaterial>(null)
  const led3 = useRef<THREE.MeshStandardMaterial>(null)
  const glowRef = useRef<THREE.PointLight>(null)

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (led1.current) led1.current.emissiveIntensity = 1.2 + Math.sin(t * 5.1) * 0.9 + Math.sin(t * 13.7) * 0.4
    if (led2.current) led2.current.emissiveIntensity = 1.2 + Math.sin(t * 4.3 + 1.6) * 0.9 + Math.sin(t * 11.3) * 0.4
    if (led3.current) led3.current.emissiveIntensity = 1.2 + Math.sin(t * 6.2 + 3.1) * 0.9 + Math.sin(t * 9.7) * 0.4
    if (glowRef.current) glowRef.current.intensity = lerpDayNight(1.0, 2.0)
  })

  const H = SERVER_ROOM.wallH
  const plate = useMemo(() => makeNameplateTexture('SERVER ROOM', 'AKSES TERBATAS'), [])

  return (
    <group>
      {/* lantai panel gelap raised-floor */}
      <mesh position={[-11.1, 0.048, -8.1]} receiveShadow>
        <boxGeometry args={[3.3, 0.035, 3.1]} />
        <meshStandardMaterial color="#2a2e36" roughness={0.9} />
      </mesh>
      {/* garis tepi lantai */}
      <mesh position={[-11.1, 0.052, -6.56]} receiveShadow>
        <boxGeometry args={[3.3, 0.03, 0.1]} />
        <meshStandardMaterial color="#3d4450" roughness={0.8} />
      </mesh>

      {/* dinding barat */}
      <mesh position={[SERVER_ROOM.minX, H / 2, -8.1]} castShadow receiveShadow>
        <boxGeometry args={[0.14, H, 3.3]} />
        <meshStandardMaterial color="#c9ced6" roughness={0.92} />
      </mesh>
      <mesh position={[SERVER_ROOM.minX + 0.08, H - 0.04, -8.1]}>
        <boxGeometry args={[0.04, 0.08, 3.3]} />
        <meshStandardMaterial color="#3d4450" />
      </mesh>
      {/* dinding utara */}
      <mesh position={[-11.1, H / 2, SERVER_ROOM.minZ]} castShadow receiveShadow>
        <boxGeometry args={[3.64, H, 0.14]} />
        <meshStandardMaterial color="#c9ced6" roughness={0.92} />
      </mesh>
      <mesh position={[-11.1, H - 0.04, SERVER_ROOM.minZ + 0.08]}>
        <boxGeometry args={[3.64, 0.08, 0.04]} />
        <meshStandardMaterial color="#3d4450" />
      </mesh>
      {/* dinding selatan */}
      <mesh position={[-11.1, H / 2, SERVER_ROOM.maxZ]} castShadow receiveShadow>
        <boxGeometry args={[3.64, H, 0.14]} />
        <meshStandardMaterial color="#c9ced6" roughness={0.92} />
      </mesh>
      <mesh position={[-11.1, H - 0.04, SERVER_ROOM.maxZ - 0.08]}>
        <boxGeometry args={[3.64, 0.08, 0.04]} />
        <meshStandardMaterial color="#3d4450" />
      </mesh>
      {/* dinding timur: 2 segmen dengan celah pintu (z -8.6 .. -7.4) */}
      <mesh position={[SERVER_ROOM.maxX, H / 2, -9.175]} castShadow receiveShadow>
        <boxGeometry args={[0.14, H, 1.15]} />
        <meshStandardMaterial color="#c9ced6" roughness={0.92} />
      </mesh>
      <mesh position={[SERVER_ROOM.maxX, H / 2, -6.925]} castShadow receiveShadow>
        <boxGeometry args={[0.14, H, 0.95]} />
        <meshStandardMaterial color="#c9ced6" roughness={0.92} />
      </mesh>
      {/* poin pintu + ambang atas */}
      <mesh position={[SERVER_ROOM.maxX, H / 2 + 0.1, -8.6]} castShadow>
        <boxGeometry args={[0.18, H + 0.2, 0.16]} />
        <meshStandardMaterial color="#3d4450" metalness={0.3} roughness={0.5} />
      </mesh>
      <mesh position={[SERVER_ROOM.maxX, H / 2 + 0.1, -7.4]} castShadow>
        <boxGeometry args={[0.18, H + 0.2, 0.16]} />
        <meshStandardMaterial color="#3d4450" metalness={0.3} roughness={0.5} />
      </mesh>
      <mesh position={[SERVER_ROOM.maxX, H + 0.05, -8.0]}>
        <boxGeometry args={[0.16, 0.14, 1.3]} />
        <meshStandardMaterial color="#3d4450" metalness={0.3} roughness={0.5} />
      </mesh>

      {/* 3 rak AI menghadap timur */}
      <group position={[-12.35, 0, -9.1]} rotation={[0, Math.PI / 2, 0]}><RackUnit ledRef={led1} seed={1} /></group>
      <group position={[-12.35, 0, -8.0]} rotation={[0, Math.PI / 2, 0]}><RackUnit ledRef={led2} seed={2} /></group>
      <group position={[-12.35, 0, -6.9]} rotation={[0, Math.PI / 2, 0]}><RackUnit ledRef={led3} seed={3} /></group>

      {/* cable tray atas */}
      <mesh position={[-11.0, 1.98, -8.0]}>
        <boxGeometry args={[3.0, 0.05, 0.24]} />
        <meshStandardMaterial color="#22262e" metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh position={[-11.0, 1.9, -7.86]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.02, 0.02, 1.4, 6]} />
        <meshStandardMaterial color="#1a1f2c" roughness={0.7} />
      </mesh>

      {/* AC dinding utara (interior) */}
      <group position={[-10.7, 1.28, SERVER_ROOM.minZ + 0.16]}>
        <mesh>
          <boxGeometry args={[1.0, 0.42, 0.2]} />
          <meshStandardMaterial color="#dfe3e8" roughness={0.5} />
        </mesh>
        {[0, 1, 2, 3].map((k) => (
          <mesh key={k} position={[-0.08, 0.1 - k * 0.08, 0.105]}>
            <boxGeometry args={[0.68, 0.02, 0.01]} />
            <meshStandardMaterial color="#9aa1ab" />
          </mesh>
        ))}
        <mesh position={[0.38, 0, 0.105]}>
          <circleGeometry args={[0.025, 10]} />
          <meshStandardMaterial color="#7fd0a0" emissive="#4fd08a" emissiveIntensity={1.6} toneMapped={false} />
        </mesh>
      </group>

      {/* monitor status kecil di dinding utara */}
      <Monitor kind="chart" seed={66} w={0.5} h={0.32} position={[-11.6, 1.06, SERVER_ROOM.minZ + 0.13]} noStand />

      {/* papan nama SERVER ROOM di sisi timur (di atas pintu) */}
      <group position={[-9.26, 1.32, -8.0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh>
          <boxGeometry args={[0.72, 0.24, 0.03]} />
          <meshStandardMaterial color="#1b1e25" metalness={0.4} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.022]}>
          <planeGeometry args={[0.68, 0.2]} />
          <meshStandardMaterial map={plate} />
        </mesh>
      </group>

      {/* cahaya biru peralatan — menyala 24 jam */}
      <pointLight ref={glowRef} position={[-11.1, 1.5, -8.0]} color="#6fa8ff" distance={5.5} decay={2} intensity={1.0} />
    </group>
  )
}

// ---------- Tanaman ----------
function Plant({ pos, size = 1 }: { pos: [number, number]; size?: number }) {
  const leafRef = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (leafRef.current) {
      leafRef.current.rotation.z = Math.sin(clock.elapsedTime * 0.8 + pos[0]) * 0.03
    }
  })
  return (
    <group position={[pos[0], 0, pos[1]]} scale={size}>
      <mesh position={[0, 0.18, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.14, 0.36, 14]} />
        <meshStandardMaterial color="#c0603f" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.37, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.04, 14]} />
        <meshStandardMaterial color="#4a3a2c" />
      </mesh>
      <group ref={leafRef} position={[0, 0.38, 0]}>
        {[
          [0, 0.3, 0, 0.1],
          [0.12, 0.22, 0.1, -0.3],
          [-0.12, 0.24, -0.08, 0.35],
          [0.06, 0.4, -0.06, 0.5],
          [-0.07, 0.36, 0.08, -0.45],
        ].map((l, i) => (
          <group key={i} position={[l[0], l[1], l[2]]} rotation={[0, 0, l[3]]}>
            <mesh>
              <coneGeometry args={[0.09, 0.42, 7]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#3f7d4e' : '#54a363'} roughness={0.7} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

function Plants() {
  return (
    <group>
      <Plant pos={[3.4, -9.15]} size={1.0} />
      <Plant pos={[-3.4, 9.3]} size={0.9} />
      <Plant pos={[12.6, -8.9]} size={0.85} />
      <Plant pos={[-12.4, 2.8]} size={0.9} />
      <Plant pos={[-3.9, -8.7]} size={1.0} />
    </group>
  )
}

// ---------- Lampu berdiri (menyala otomatis malam hari) ----------
function FloorLamp({ pos }: { pos: [number, number] }) {
  const lightRef = useRef<THREE.PointLight>(null)
  const bulbRef = useRef<THREE.MeshStandardMaterial>(null)
  useFrame(() => {
    if (lightRef.current) lightRef.current.intensity = lerpDayNight(0.0, 7)
    if (bulbRef.current) bulbRef.current.emissiveIntensity = lerpDayNight(0.4, 2.2)
  })
  return (
    <group position={[pos[0], 0, pos[1]]}>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.16, 0.18, 0.05, 14]} />
        <meshStandardMaterial color="#22262f" />
      </mesh>
      <mesh position={[0, 0.75, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 1.5, 8]} />
        <meshStandardMaterial color="#2b2f38" metalness={0.6} />
      </mesh>
      <mesh position={[0, 1.62, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.22, 0.28, 14, 1, true]} />
        <meshStandardMaterial color="#e8dfc8" side={THREE.DoubleSide} roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.58, 0]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshStandardMaterial ref={bulbRef} color="#fff3d6" emissive="#ffd98a" emissiveIntensity={1.5} />
      </mesh>
      <pointLight ref={lightRef} position={[0, 1.55, 0]} intensity={0} color="#ffd9a0" distance={6} decay={2} />
    </group>
  )
}

function FloorLamps() {
  return (
    <group>
      <FloorLamp pos={[-10.7, 1.1]} />
      <FloorLamp pos={[4.3, 8.9]} />
    </group>
  )
}

// ---------- Mat pintu masuk (dekat pintu kayu barat) ----------
function EntranceMat() {
  return (
    <mesh position={[-11.85, 0.032, -1.2]} receiveShadow>
      <boxGeometry args={[1.3, 0.025, 1.0]} />
      <meshStandardMaterial color="#2b2f36" roughness={0.95} />
    </mesh>
  )
}

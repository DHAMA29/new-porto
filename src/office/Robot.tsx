import * as THREE from 'three'
import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { makeNameLabelTexture } from './textures'
import { getRobotSim } from './sim'
import { isClick } from './click'
import { useOfficeStore } from './store'

// ============================================================
// Robot pembersih ruangan (OB) — berpatroli otomatis,
// LED berkedip, sikat berputar, bisa diklik untuk diikuti kamera.
// ============================================================
export function CleaningRobot() {
  const robot = getRobotSim()
  const root = useRef<THREE.Group>(null)
  const brush = useRef<THREE.Mesh>(null)
  const ledRef = useRef<THREE.MeshStandardMaterial>(null)
  const statusRef = useRef<THREE.MeshStandardMaterial>(null)
  const [hovered, setHovered] = useState(false)

  const label = useMemo(() => makeNameLabelTexture('OB', false), [])

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime
    const d = Math.min(delta, 0.05)
    if (!root.current) return

    root.current.position.set(robot.pos.x, 0, robot.pos.z)
    const diff = Math.atan2(Math.sin(robot.yaw - root.current.rotation.y), Math.cos(robot.yaw - root.current.rotation.y))
    root.current.rotation.y += diff * Math.min(1, d * 8)

    // goyangan halus saat pause "menyapu"
    const paused = robot.pauseUntil > t
    root.current.rotation.z = paused ? Math.sin(t * 9) * 0.045 : 0

    if (brush.current) brush.current.rotation.y += d * (paused ? 14 : 5)
    const pulse = 0.8 + Math.abs(Math.sin(t * (paused ? 4.5 : 2.2))) * 1.6
    if (ledRef.current) ledRef.current.emissiveIntensity = pulse
    if (statusRef.current) statusRef.current.emissiveIntensity = paused ? 2.6 : 0.6 + Math.sin(t * 3) * 0.4
  })

  return (
    <group
      ref={root}
      onClick={(e) => {
        if (!isClick(e.nativeEvent)) return
        e.stopPropagation()
        useOfficeStore.getState().setFocus({ kind: 'robot' })
      }}
      onPointerOver={() => { setHovered(true); document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { setHovered(false); document.body.style.cursor = 'auto' }}
    >
      {/* badan pipih */}
      <mesh position={[0, 0.11, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.32, 0.14, 14]} />
        <meshStandardMaterial color={hovered ? '#3d4450' : '#2b2f38'} metalness={0.55} roughness={0.35} />
      </mesh>
      {/* kubah atas */}
      <mesh position={[0, 0.21, 0]} castShadow>
        <sphereGeometry args={[0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#1d2129" metalness={0.5} roughness={0.3} />
      </mesh>
      {/* ring LED */}
      <mesh position={[0, 0.185, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.23, 0.014, 6, 20]} />
        <meshStandardMaterial ref={ledRef} color="#bfe3ff" emissive="#9fd0ff" emissiveIntensity={1.2} toneMapped={false} />
      </mesh>
      {/* status light depan */}
      <mesh position={[0, 0.14, 0.29]}>
        <sphereGeometry args={[0.032, 8, 8]} />
        <meshStandardMaterial ref={statusRef} color="#eaffff" emissive="#cfe8ff" emissiveIntensity={1} toneMapped={false} />
      </mesh>
      {/* bumper depan */}
      <mesh position={[0, 0.08, 0.3]} castShadow>
        <boxGeometry args={[0.34, 0.07, 0.06]} />
        <meshStandardMaterial color="#171a20" metalness={0.4} roughness={0.5} />
      </mesh>
      {/* sikat bawah berputar */}
      <mesh ref={brush} position={[0, 0.035, 0.12]}>
        <cylinderGeometry args={[0.1, 0.1, 0.03, 10]} />
        <meshStandardMaterial color="#3a3128" roughness={0.9} />
      </mesh>
      {/* sensor kecil */}
      <mesh position={[0, 0.23, 0.05]}>
        <boxGeometry args={[0.08, 0.02, 0.08]} />
        <meshStandardMaterial color="#0f1116" />
      </mesh>

      {/* label kecil monokrom */}
      <sprite position={[0, 0.62, 0]} scale={[0.62, 0.16, 1]} renderOrder={900}>
        <spriteMaterial map={label} transparent depthTest={false} />
      </sprite>

      {/* area klik tak terlihat — colorWrite false: tak pernah tampil di render */}
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.36, 0.36, 0.3, 10]} />
        <meshStandardMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  )
}

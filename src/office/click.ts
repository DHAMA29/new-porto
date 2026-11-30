// Guard anti-klik-salah: membedakan klik sungguhan vs drag orbit kamera.
let downX = 0
let downY = 0
let armed = false

export function armClickGuard(dom: HTMLElement) {
  if (armed) return
  armed = true
  dom.addEventListener('pointerdown', (e) => {
    downX = e.clientX
    downY = e.clientY
  })
}

export function isClick(e: { clientX: number; clientY: number }): boolean {
  return Math.hypot(e.clientX - downX, e.clientY - downY) < 7
}

import { createSignal, onSettled } from 'solid-js'
import { clamp } from './math'
import type { Hold } from './types'

const WHEEL_PER_SCENE = 700
const TOUCH_PER_SCENE = 380
const SNAP_DELAY_MS = 150
const EASE_RATE = 4.5
/** Input needed to leave a resting scene, so trackpad momentum tails can't nudge it */
const REST_DEADZONE = 0.04
const REST_RESET_MS = 250
/** Quiet time that ends a scroll gesture, longer than trackpad momentum gaps */
const GESTURE_GAP_MS = 250
/** How close to a hold point the eased camera looks stopped; its slow tail after that goes unnoticed */
export const HOLD_SETTLED = 0.015

/** Dev only: `?at=1.5` freezes the camera mid-journey for tuning */
function initialPosition(max: number) {
  if (!import.meta.env.DEV) return 0
  const at = Number(new URLSearchParams(location.search).get('at'))
  return Number.isFinite(at) ? clamp(at, 0, max) : 0
}

/**
 * Virtual camera position along the journey (0 … stops-1). Wheel, touch and
 * keys move a target; the rendered position eases toward it and rests on a
 * whole scene once input stops. `weights[i]` scales the wheel and touch
 * input needed to cross from scene i to the next, and `holds[i]` pauses the
 * camera partway through that crossing.
 */
export function createCamera(weights: number[], paused: () => boolean, holds: (Hold | undefined)[] = []) {
  const max = weights.length - 1
  const start = initialPosition(max)
  const [position, setPosition] = createSignal(start)

  let target = start
  let current = start
  let direction = 0
  let frame = 0
  let lastTime = 0
  let snapTimer: number | undefined

  /** Where the camera is waiting, and where it goes once the wait is over */
  let hold: { scene: number; point: number; ms: number; resume: number; timer?: number } | undefined
  /** Scene whose hold has been waited out, until the camera goes back before it */
  let served: number | undefined

  const tick = (now: number) => {
    // rAF timestamps can predate the performance.now() taken in run()
    const dt = clamp((now - lastTime) / 1000, 0, 0.05)
    lastTime = Math.max(lastTime, now)
    current += (target - current) * (1 - Math.exp(-dt * EASE_RATE))
    if (Math.abs(target - current) < 0.0004) current = target
    setPosition(current)
    if (hold && hold.timer === undefined && current >= hold.point - HOLD_SETTLED) {
      hold.timer = window.setTimeout(release, hold.ms)
    }
    frame = current === target ? 0 : requestAnimationFrame(tick)
  }

  const run = () => {
    if (frame) return
    lastTime = performance.now()
    frame = requestAnimationFrame(tick)
  }

  const setTarget = (value: number, holding = true) => {
    value = clamp(value, 0, max)
    if (hold && value < hold.point) {
      window.clearTimeout(hold.timer)
      hold = undefined
    }
    if (served !== undefined && value < served + holds[served]!.at) served = undefined
    if (holding) {
      for (let i = Math.floor(current); i < Math.ceil(value); i++) {
        const h = holds[i]
        if (!h || served === i || current >= i + h.at || value <= i + h.at) continue
        hold ??= { scene: i, point: i + h.at, ms: h.ms, resume: value }
        hold.resume = value
        value = hold.point
        break
      }
    }
    target = value
    run()
  }

  const release = () => {
    if (!hold) return
    const { scene, resume } = hold
    hold = undefined
    served = scene
    setTarget(resume)
  }

  const snap = () => {
    const base = Math.floor(target)
    const frac = target - base
    if (frac === 0) return
    const forward = direction > 0 ? frac > 0.18 : frac > 0.82
    setTarget(forward ? base + 1 : base)
  }

  let restingDrift = 0
  let restingTimer: number | undefined

  /** Scene the current gesture started from; one gesture moves at most one scene */
  let origin: number | undefined
  let gestureTimer: number | undefined
  const endGesture = () => (origin = undefined)

  const nudge = (delta: number) => {
    origin ??= Math.round(target)
    window.clearTimeout(gestureTimer)
    gestureTimer = window.setTimeout(endGesture, GESTURE_GAP_MS)

    if (Number.isInteger(target)) {
      restingDrift += delta
      window.clearTimeout(restingTimer)
      restingTimer = window.setTimeout(() => (restingDrift = 0), REST_RESET_MS)
      if (Math.abs(restingDrift) < REST_DEADZONE) return
      delta = restingDrift
      restingDrift = 0
    }
    const segment = clamp(Math.floor(target - (delta < 0 ? 1e-6 : 0)), 0, max - 1)
    delta /= weights[segment] ?? 1
    direction = Math.sign(delta)
    setTarget(clamp(target + delta, origin - 1, origin + 1))
    window.clearTimeout(snapTimer)
    snapTimer = window.setTimeout(snap, SNAP_DELAY_MS)
  }

  /** Jumps of more than one scene skip any holds on the way */
  const goTo = (index: number) => {
    window.clearTimeout(snapTimer)
    direction = Math.sign(index - target)
    setTarget(Math.round(index), Math.abs(index - current) <= 1.001)
  }

  /** Cuts straight to a scene with no camera move, dropping any hold on the way */
  const jumpTo = (index: number) => {
    window.clearTimeout(snapTimer)
    window.clearTimeout(hold?.timer)
    hold = undefined
    served = undefined
    endGesture()
    cancelAnimationFrame(frame)
    frame = 0
    target = current = clamp(Math.round(index), 0, max)
    setPosition(current)
  }

  const step = (dir: 1 | -1) =>
    goTo(dir > 0 ? Math.floor(target + 0.001) + 1 : Math.ceil(target - 0.001) - 1)

  onSettled(() => {
    const onWheel = (e: WheelEvent) => {
      if (paused()) return
      e.preventDefault()
      const scale = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 800 : 1
      nudge((e.deltaY * scale) / WHEEL_PER_SCENE)
    }

    let touchY = 0
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0]?.clientY ?? 0
      endGesture()
    }
    const onTouchMove = (e: TouchEvent) => {
      if (paused()) return
      e.preventDefault()
      const y = e.touches[0]?.clientY ?? touchY
      nudge((touchY - y) / TOUCH_PER_SCENE)
      touchY = y
    }

    const onKey = (e: KeyboardEvent) => {
      if (paused()) return
      if (['ArrowDown', 'ArrowRight', 'PageDown', ' '].includes(e.key)) {
        e.preventDefault()
        step(1)
      } else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) {
        e.preventDefault()
        step(-1)
      } else if (e.key === 'Home') goTo(0)
      else if (e.key === 'End') goTo(max)
    }

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('keydown', onKey)
      window.clearTimeout(snapTimer)
      window.clearTimeout(gestureTimer)
      window.clearTimeout(hold?.timer)
      cancelAnimationFrame(frame)
    }
  })

  return { position, goTo, jumpTo }
}

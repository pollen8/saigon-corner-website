import { createMemo, createSignal, onSettled } from 'solid-js'
import { night } from '../theme'
import { clamp, lerp, range, smooth } from './math'
import { reducedMotion } from './motion'
import { scenes } from './scenes'
import type { Box, SceneDef, Span } from './types'

const VIEW_W = 1600
const VIEW_H = 900
const CX = VIEW_W / 2
const CY = VIEW_H / 2

type Screen = { w: number; h: number }

/**
 * Where a scene's layers sit this frame. The current scene's back layer is at
 * the bottom and its front layer (door leaf, glass rim) on top; the next scene
 * goes between them, clipped to the portal. With reduced motion the next
 * scene instead fades in over the whole of the current one.
 */
type Layer = {
  role: 'current' | 'next' | 'fading' | 'hidden'
  transform?: string
  /** The transform's horizontal part, screen x = k·x + t, and the portal's screen x range */
  across?: { k: number; t: number; from?: number; to?: number }
  clip?: string
  opacity?: number
}

const HIDDEN: Layer = { role: 'hidden' }
const Z = { current: [1, 4], next: [2, 3], fading: [5, 6], hidden: [0, 0] } as const

/**
 * Offset that reframes a scene for the screen: brings its `centre` to the
 * middle of a screen too narrow to show the full width, without panning past
 * either edge, and lowers it by `raise` on portrait screens.
 */
function reframe(scene: SceneDef, screen: Screen) {
  const room = CX - Math.min(CX, (VIEW_H * screen.w) / screen.h / 2)
  return {
    x: scene.centre === undefined ? 0 : clamp(CX - scene.centre, -room, room),
    y: screen.w < screen.h ? (scene.raise ?? 0) : 0,
  }
}

/** Stretch of a scene's own x that a layer puts on screen, given the scene's reframing shift */
function onScreen(layer: Layer, screen: Screen, shift: number): Span {
  const width = Math.min(VIEW_W, (VIEW_H * screen.w) / screen.h)
  const { k, t, from = -Infinity, to = Infinity } = layer.across ?? { k: 1, t: 0 }
  const left = Math.max(CX - width / 2, from)
  const right = Math.min(CX + width / 2, to)
  return { left: (left - t) / k - shift, right: (right - t) / k - shift }
}

const about = (k: number) => `translate(${CX} ${CY}) scale(${k}) translate(${-CX} ${-CY})`

function roundedRect(x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2)
  return (
    `path('M${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h - r} ` +
    `A${r} ${r} 0 0 1 ${x + w - r} ${y + h} H${x + r} A${r} ${r} 0 0 1 ${x} ${y + h - r} ` +
    `V${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} Z')`
  )
}

/** Whether a screen point lies inside a rounded rectangle */
function inside(px: number, py: number, x: number, y: number, w: number, h: number, r: number) {
  if (px < x || py < y || px > x + w || py > y + h) return false
  const dx = Math.max(x + r - px, px - (x + w - r), 0)
  const dy = Math.max(y + r - py, py - (y + h - r), 0)
  return dx * dx + dy * dy <= r * r
}

/**
 * Portal box in scene space, after the camera, as a CSS clip in screen
 * pixels. `covers` is true once the portal hides the whole screen.
 */
function portalClip(b: Box, cam: { px: number; py: number; s: number }, screen: Screen) {
  const fit = Math.max(screen.w / VIEW_W, screen.h / VIEW_H)
  const ox = (screen.w - VIEW_W * fit) / 2
  const oy = (screen.h - VIEW_H * fit) / 2
  const k = cam.s * fit
  const w = b.w * k
  const h = b.h * k
  const r = Math.min((b.r ?? 0) * k, w / 2, h / 2)
  const x = ox + fit * cam.px - w / 2
  const y = oy + fit * cam.py - h / 2
  const covers = [
    [0, 0],
    [screen.w, 0],
    [0, screen.h],
    [screen.w, screen.h],
  ].every(([px, py]) => inside(px!, py!, x, y, w, h, r))
  return { path: roundedRect(x, y, w, h, r), covers }
}

/**
 * The outgoing scene scales up around its portal while the portal drifts to
 * the centre. The next scene is scaled by 1/zoom on top of that, so at the
 * end of the move it is untransformed and fills the screen, and the hand-off
 * changes nothing on screen.
 */
function layout(position: number, screen: Screen) {
  const c = clamp(Math.floor(position), 0, scenes.length - 1)
  const u = position - c
  const layers: Layer[] = scenes.map(() => HIDDEN)
  layers[c] = { role: 'current' }
  let flash = 0

  const t = scenes[c]!.transition
  const off = reframe(scenes[c]!, screen)
  if (t && c + 1 < scenes.length) {
    if (reducedMotion()) {
      const start = t.kind === 'zoom' ? t.delay : (t.focus?.by ?? 0)
      const fade = smooth(range(u, start, 1))
      if (fade > 0) layers[c + 1] = { role: 'fading', opacity: fade }
    } else if (t.kind === 'snap') {
      flash = clamp(1 - Math.abs(u - 0.5) / 0.14)
      if (u < 0.5 && t.focus) {
        const { zoom, to, by } = t.focus
        const x = t.focus.x + off.x
        const y = t.focus.y + off.y
        const e = smooth(range(u, 0, by))
        const k = 1 + (zoom - 1) * e
        layers[c] = {
          role: 'current',
          transform: `translate(${lerp(x, to.x, e)} ${lerp(y, to.y, e)}) scale(${k}) translate(${-x} ${-y})`,
          across: { k, t: lerp(x, to.x, e) - k * x },
        }
      }
      if (u >= 0.5) {
        const k = 1.1 - 0.1 * smooth(range(u, 0.5, 1))
        layers[c] = HIDDEN
        layers[c + 1] = { role: 'next', transform: about(k), across: { k, t: CX - k * CX } }
      }
    } else {
      const e = smooth(range(u, t.delay, 1))
      const portal = t.portal(u)
      const b = { ...portal, x: portal.x + off.x, y: portal.y + off.y }
      const fx = b.x + b.w / 2
      const fy = b.y + b.h / 2
      const cam = { px: lerp(fx, CX, e), py: lerp(fy, CY, e), s: Math.pow(t.zoom, e) }
      const clip = portalClip(b, cam, screen)
      layers[c] = clip.covers
        ? HIDDEN
        : {
            role: 'current',
            transform: `translate(${cam.px} ${cam.py}) scale(${cam.s}) translate(${-fx} ${-fy})`,
            across: { k: cam.s, t: cam.px - cam.s * fx },
          }
      const k = cam.s / t.zoom
      const half = (b.w * cam.s) / 2
      layers[c + 1] = {
        role: 'next',
        transform: `translate(${cam.px} ${cam.py}) scale(${k}) translate(${-CX} ${-CY})`,
        across: clip.covers ? { k, t: cam.px - k * CX } : { k, t: cam.px - k * CX, from: cam.px - half, to: cam.px + half },
        clip: clip.covers ? undefined : clip.path,
      }
    }
  }
  return { layers, flash }
}

/** Kept decoded so a layer coming back from display: none never paints its sign blank */
for (const src of ['/logo.png', '/logo-sign.svg']) {
  const img = new Image()
  img.src = src
  void img.decode().catch(() => {})
}

/**
 * Every scene is its own pair of full-screen SVG layers, built once and never
 * rebuilt. Moving between scenes only changes transforms, clips and stacking,
 * so the layer seen through a portal is the very same one you arrive in.
 *
 * Layers not in use are display: none so their animations stop costing
 * repaints. That restarts those animations when the layer is shown again, so
 * --age records when it was shown and the CSS shifts each animation back onto
 * the page clock.
 */
export function Stage(props: { position: number }) {
  const [screen, setScreen] = createSignal<Screen>({ w: window.innerWidth, h: window.innerHeight })
  onSettled(() => {
    const onResize = () => setScreen({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  })

  const view = createMemo(() => layout(props.position, screen()))
  return (
    <div class="stage" aria-hidden="true">
      {scenes.map((scene, i) => {
        const { Art, Front, Glow } = scene
        const Tint = scene.transition?.kind === 'zoom' ? scene.transition.Tint : undefined
        const u = createMemo(() => clamp(props.position - i, -1, 1))
        const layer = () => view().layers[i]!
        const offset = createMemo(() => reframe(scene, screen()))
        const shift = () => {
          const { x, y } = offset()
          return x || y ? `translate(${x} ${y})` : undefined
        }
        const onScreenSpan = createMemo(() => onScreen(layer(), screen(), offset().x), {
          equals: (a: Span, b: Span) => a.left === b.left && a.right === b.right,
        })
        const shown = createMemo(() => layer().role !== 'hidden')
        const shownAt = createMemo(() => (shown() ? performance.now() : 0))
        const style = (front: 0 | 1) => ({
          display: shown() ? 'block' : 'none',
          '--age': `${shownAt()}ms`,
          'z-index': Z[layer().role][front],
          'clip-path': layer().clip ?? 'none',
          opacity: layer().opacity ?? 1,
        })
        return (
          <>
            <svg class="stage__layer" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" style={style(0)}>
              <g transform={layer().transform}>
                <g transform={shift()}>
                  <Art u={u()} view={onScreenSpan()} />
                  {Glow && night() && (
                    <g style={{ 'pointer-events': 'none' }}>
                      <Glow u={u()} />
                    </g>
                  )}
                </g>
              </g>
            </svg>
            {(Front || Tint) && (
              <svg class="stage__layer" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" style={style(1)}>
                <g transform={layer().transform}>
                  <g transform={shift()}>
                    {Tint && <Tint u={u()} />}
                    {Front && <Front u={u()} />}
                  </g>
                </g>
              </svg>
            )}
          </>
        )
      })}
      <div class="stage__flash" style={{ opacity: view().flash }} />
    </div>
  )
}

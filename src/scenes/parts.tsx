import { createSignal, createUniqueId, onSettled } from 'solid-js'
import { night, toggleNight } from '../theme'
import { C, lit, litBy, palette } from './palette'

/**
 * Horizontal stretch of the viewBox on screen. The scene is cropped to fill
 * the window, so narrow windows show less than the full 1600.
 */
export function createVisibleSpan() {
  const span = () => {
    const width = Math.min(1600, (900 * window.innerWidth) / window.innerHeight)
    return { left: 800 - width / 2, right: 800 + width / 2 }
  }
  const [visible, setVisible] = createSignal(span())
  onSettled(() => {
    const onResize = () => setVisible(span())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  })
  return visible
}

const P = palette({
  vein: 'rgba(255,255,255,0.35)',
  steam: 'rgba(255,255,255,0.85)',
  moonMaskShow: lit('#fff'),
  moonMaskHide: lit('#000'),
  moonHalo: lit('#FFF3C8'),
  moon: lit('#FFF1C4'),
  twinkle: lit('#FFF4D2'),
  cherryShade: '#B8322A',
  trunkShade: '#6E4428',
  crust: '#E39A45',
  crustEdge: '#A8632A',
  crustShine: '#F6C27A',
  crustGloss: '#FFE1A0',
  crumb: '#FCE6B8',
  crustBase: '#D98A3A',
  crustBaseShine: '#E9A55A',
  paper: '#E7CFA4',
  paperEdge: '#C9AB7A',
  paperFold: '#D8BC8C',
  lettuceEdge: '#3F7A2E',
  pork: '#F4B3A6',
  porkEdge: '#C9706A',
  carrotEdge: '#C9692A',
  cucumber: '#CFE8A6',
  cucumberEdge: '#2F6A28',
  basketBread: '#E8A653',
})

/** Linh stays a little brighter than her surroundings after dark, as a light is on her in each scene. Outlines stay dark. */
const LINH_LIGHT = 0.5
const L = palette({
  skin: litBy(LINH_LIGHT, '#F1C29B'),
  hair: litBy(LINH_LIGHT, '#2D2626'),
  blush: litBy(LINH_LIGHT, '#F29C8F'),
  tunic: litBy(LINH_LIGHT, '#FFF8EA'),
  apron: litBy(LINH_LIGHT, '#3C7A45'),
  pocket: litBy(LINH_LIGHT, '#2F6239'),
  red: litBy(LINH_LIGHT, '#DE1313'),
  trousers: litBy(LINH_LIGHT, '#34505E'),
  shoe: litBy(LINH_LIGHT, '#2B2B2B'),
  ladle: litBy(LINH_LIGHT, '#8F5B36'),
})

const LEAF = 'M0 0 C 18 -25 20 -70 0 -100 C -20 -70 -18 -25 0 0 Z'

type Pos = { x: number; y: number; s?: number }
const place = (p: Pos) => `translate(${p.x} ${p.y}) scale(${p.s ?? 1})`
const delay = (d?: number) => ({ '--delay': `${d ?? 0}s` })

/** Five-pointed star path centred on (cx, cy) with outer radius r */
export const star = (cx: number, cy: number, r: number) =>
  `M${Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const k = i % 2 ? r * 0.38 : r
    return `${(cx + k * Math.cos(a)).toFixed(1)} ${(cy + k * Math.sin(a)).toFixed(1)}`
  }).join(' L')} Z`

/** Soft contact shadow centred where something meets the surface it rests on */
export function Shadow(props: { x?: number; y?: number; w: number; ry?: number }) {
  return (
    <ellipse
      cx={props.x ?? 0}
      cy={props.y ?? 0}
      rx={props.w / 2}
      ry={props.ry ?? Math.min(12, Math.max(3, props.w * 0.08))}
      fill={C.black}
      stroke="none"
      opacity="0.12"
    />
  )
}

export function Leaf(props: {
  x?: number
  y?: number
  angle?: number
  len?: number
  fill?: string
  vein?: boolean
}) {
  return (
    <g
      transform={`translate(${props.x ?? 0} ${props.y ?? 0}) rotate(${props.angle ?? 0}) scale(${(props.len ?? 100) / 100})`}
    >
      <path d={LEAF} fill={props.fill ?? C.leaf} />
      {props.vein !== false && (
        <path d="M0 -8 V -86" stroke={P.vein} stroke-width="3" stroke-linecap="round" fill="none" />
      )}
    </g>
  )
}

const plantLeaves: [number, number, keyof typeof C][] = [
  [-58, 78, 'leafDark'],
  [-32, 104, 'leaf'],
  [-8, 122, 'leafLight'],
  [16, 110, 'leaf'],
  [40, 96, 'leafDark'],
  [62, 74, 'leafLight'],
]

export function PottedPlant(props: Pos & { pot?: string; rim?: string; delay?: number }) {
  return (
    <g transform={place(props)}>
      <Shadow w={90} />
      <g transform="translate(0 -62)">
        <g class="sway" style={delay(props.delay)}>
          {plantLeaves.map(([angle, len, fill]) => (
            <Leaf angle={angle} len={len} fill={C[fill]} />
          ))}
        </g>
      </g>
      <path d="M-38 -66 H38 L28 0 H-28 Z" fill={props.pot ?? C.terracotta} />
      <rect x="-42" y="-74" width="84" height="16" rx="8" fill={props.rim ?? C.terracottaDark} />
    </g>
  )
}

export function Cloud(props: Pos & { delay?: number }) {
  return (
    <g transform={place(props)}>
      <g class="drift" style={delay(props.delay)}>
        <path
          d="M-92 22 C -116 22 -114 -12 -88 -12 C -88 -44 -46 -52 -30 -30 C -20 -64 34 -64 42 -26 C 64 -42 100 -26 92 0 C 116 2 112 22 92 22 Z"
          fill={C.cloud}
        />
      </g>
    </g>
  )
}

/** Crescent moon in a faint halo, centred on the full disc; drawn in a scene's night glow */
export function Moon(props: Pos) {
  const cut = createUniqueId()
  return (
    <g transform={place(props)}>
      <defs>
        <mask id={cut}>
          <circle r="62" fill={P.moonMaskShow} />
          <circle cx="30" cy="-22" r="54" fill={P.moonMaskHide} />
        </mask>
      </defs>
      <circle r="132" fill={P.moonHalo} opacity="0.07" />
      <circle r="94" fill={P.moonHalo} opacity="0.1" />
      <circle r="62" fill={P.moon} mask={`url(#${cut})`} />
    </g>
  )
}

/**
 * Click target over a scene's sun or moon that swaps day and night. It must
 * be in the scene's topmost layer. Mouse-only, like the coffee glass, as the
 * stage is hidden from assistive tech.
 */
export function SkyToggle(props: { x: number; y: number; r: number }) {
  return <circle class="sky-toggle" cx={props.x} cy={props.y} r={props.r} fill="transparent" onClick={toggleNight} />
}

/** Four-pointed twinkling star */
export function Twinkle(props: Pos & { delay?: number }) {
  const r = 9 * (props.s ?? 1)
  const { x, y } = props
  return (
    <path
      class="twinkle"
      style={delay(props.delay)}
      d={`M${x} ${y - r} Q ${x} ${y} ${x + r} ${y} Q ${x} ${y} ${x} ${y + r} Q ${x} ${y} ${x - r} ${y} Q ${x} ${y} ${x} ${y - r} Z`}
      fill={P.twinkle}
    />
  )
}

export function Steam(props: Pos & { color?: string }) {
  return (
    <g transform={place(props)}>
      <g
        class="steam"
        stroke={props.color ?? P.steam}
        stroke-width="5"
        stroke-linecap="round"
        fill="none"
      >
        <path d="M-16 0 C -26 -15 -6 -25 -16 -40 C -24 -52 -10 -60 -14 -72" />
        <path d="M0 -4 C -10 -20 10 -30 0 -46 C -8 -58 6 -66 2 -80" />
        <path d="M16 0 C 6 -15 26 -25 16 -40 C 8 -52 22 -60 18 -72" />
      </g>
    </g>
  )
}

const cherries = [
  [-28, -26],
  [-10, -32],
  [14, -22],
  [30, -36],
  [2, -54],
  [-36, -42],
]

const BUSH = {
  back: blob(0, -36, 58, 36, [0.04, -0.06, 0.08, 0, -0.04, 0.1, -0.02, 0.06, -0.08], 0.2),
  body: blob(-6, -44, 44, 28, [0.06, -0.04, 0.08, 0.02, -0.06, 0.04, 0.08], 0.5),
  light: [blob(-22, -58, 20, 11, [0.1, -0.1, 0.06, 0, -0.06], 3.4), blob(20, -60, 10, 6, [0.1, -0.1, 0.05, 0], 3)],
  ticks: [
    [-34, -34],
    [-6, -28],
    [24, -40],
    [40, -22],
    [-44, -16],
    [8, -56],
  ],
}

const BUSH_SHADOW = { y: 2, rx: 56, ry: 9 }

/** Everything `CoffeeBush` draws, from the outline's points, which bound its curves */
const BUSH_BOX = (() => {
  const xs = [-BUSH_SHADOW.rx, BUSH_SHADOW.rx]
  const ys = [BUSH_SHADOW.y + BUSH_SHADOW.ry]
  for (const d of [BUSH.back, BUSH.body]) {
    const n = d.match(/-?\d+(\.\d+)?/g)!.map(Number)
    for (let i = 0; i + 1 < n.length; i += 2) {
      xs.push(n[i]!)
      ys.push(n[i + 1]!)
    }
  }
  const pad = 2
  const x = Math.floor(Math.min(...xs)) - pad
  const y = Math.floor(Math.min(...ys)) - pad
  return { x, y, w: Math.ceil(Math.max(...xs)) + pad - x, h: Math.ceil(Math.max(...ys)) + pad - y }
})()
/** Bitmap pixels per unit: sharp for the nearest bushes on a high-density screen */
const BUSH_RES = 7
const bushBitmaps = new Map<boolean, string>()

function drawBush() {
  const canvas = document.createElement('canvas')
  canvas.width = BUSH_BOX.w * BUSH_RES
  canvas.height = BUSH_BOX.h * BUSH_RES
  const g = canvas.getContext('2d')!
  g.scale(BUSH_RES, BUSH_RES)
  g.translate(-BUSH_BOX.x, -BUSH_BOX.y)
  const disc = (x: number, y: number, r: number, fill: string, alpha = 1) => {
    g.globalAlpha = alpha
    g.fillStyle = fill
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
  }

  g.globalAlpha = 0.12
  g.fillStyle = C.black
  g.beginPath()
  g.ellipse(0, BUSH_SHADOW.y, BUSH_SHADOW.rx, BUSH_SHADOW.ry, 0, 0, Math.PI * 2)
  g.fill()
  g.globalAlpha = 1
  g.fillStyle = C.leafDark
  g.fill(new Path2D(BUSH.back))
  g.fillStyle = C.leaf
  g.fill(new Path2D(BUSH.body))
  g.fillStyle = C.leafLight
  for (const d of BUSH.light) g.fill(new Path2D(d))
  g.globalAlpha = 0.55
  g.strokeStyle = C.leafDark
  g.lineWidth = 3
  g.lineCap = 'round'
  for (const [x, y] of BUSH.ticks) g.stroke(new Path2D(`M${x! - 7} ${y} q 7 -7 14 0`))
  for (const [x, y] of cherries) {
    disc(x!, y!, 3.5, C.red)
    disc(x! + 3, y! + 2, 2.8, P.cherryShade)
    disc(x! - 1, y! - 1, 1.1, C.white, 0.6)
  }
  return canvas.toDataURL()
}

/**
 * Coffee shrub in the same layered style as `Tree`, studded with ripe cherries.
 * Drawn once per day and night to a bitmap, as rows of hundreds of vector
 * bushes are too slow to repaint every frame on phones.
 */
export function CoffeeBush(props: Pos) {
  const href = () => {
    const dark = night()
    let url = bushBitmaps.get(dark)
    if (!url) bushBitmaps.set(dark, (url = drawBush()))
    return url
  }
  return (
    <g transform={place(props)}>
      <image href={href()} x={BUSH_BOX.x} y={BUSH_BOX.y} width={BUSH_BOX.w} height={BUSH_BOX.h} />
    </g>
  )
}

/**
 * Scalloped outline around an ellipse: one outward bump between each pair of
 * points, with `wobble` varying the radius so the edge doesn't look stamped.
 */
function blob(cx: number, cy: number, rx: number, ry: number, wobble: number[], turn = 0) {
  const n = wobble.length
  const pts = wobble.map((w, i) => {
    const a = turn + (i / n) * Math.PI * 2
    return [cx + rx * (1 + w) * Math.cos(a), cy + ry * (1 + w) * Math.sin(a)] as const
  })
  let d = `M${pts[0]![0].toFixed(1)} ${pts[0]![1].toFixed(1)}`
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % n]!
    const mx = (p[0] + q[0]) / 2
    const my = (p[1] + q[1]) / 2
    const len = Math.hypot(mx - cx, my - cy)
    const bulge = Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.42
    d += ` Q ${(mx + ((mx - cx) / len) * bulge).toFixed(1)} ${(my + ((my - cy) / len) * bulge).toFixed(1)} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`
  })
  return d + ' Z'
}

const TREES = {
  round: {
    trunk:
      'M-24 0 C -14 -6 -12 -24 -12 -48 C -12 -76 -10 -96 -8 -112 C -14 -124 -26 -138 -42 -150 L -34 -158 C -20 -148 -8 -136 0 -124 C 8 -140 20 -154 36 -164 L 43 -156 C 28 -144 16 -128 10 -110 C 10 -90 12 -70 13 -48 C 14 -24 16 -6 26 0 Z',
    shade: 'M2 -120 C 8 -100 9 -70 10 -48 C 11 -26 13 -8 20 0 H 8 C 5 -20 4 -60 2 -120 Z',
    back: blob(0, -200, 104, 82, [0.04, -0.06, 0.08, 0, -0.04, 0.1, -0.02, 0.06, -0.08, 0.02], 0.3),
    body: blob(-8, -212, 84, 64, [0.02, 0.08, -0.06, 0.04, 0.1, -0.04, 0.06, -0.02, 0.04], 0.5),
    light: [blob(-34, -238, 38, 22, [0.1, -0.1, 0.06, 0, -0.06], 3.4), blob(34, -244, 18, 11, [0.1, -0.1, 0.05, 0], 3)],
    ticks: [
      [-56, -196],
      [-20, -186],
      [18, -200],
      [52, -186],
      [-36, -160],
      [8, -158],
      [44, -228],
      [-8, -228],
      [70, -150],
      [-80, -150],
    ],
  },
  tall: {
    trunk:
      'M-20 0 C -12 -6 -10 -24 -10 -50 C -10 -80 -8 -104 -6 -126 C -12 -140 -22 -152 -34 -162 L -27 -169 C -16 -160 -6 -150 0 -140 C 6 -154 14 -166 26 -176 L 32 -169 C 20 -158 12 -142 9 -124 C 9 -100 10 -76 11 -50 C 12 -24 14 -6 22 0 Z',
    shade: 'M2 -130 C 7 -100 8 -74 9 -50 C 10 -26 12 -8 18 0 H 7 C 4 -20 3 -70 2 -130 Z',
    back: blob(0, -236, 76, 116, [0.06, -0.04, 0.08, -0.06, 0.04, 0.1, -0.04, 0.06, -0.08, 0.02, 0.06], 0.2),
    body: blob(-6, -250, 60, 94, [0.04, 0.1, -0.06, 0.06, -0.02, 0.08, -0.04, 0.04, 0.02], 0.6),
    light: [blob(-24, -290, 26, 30, [0.1, -0.08, 0.06, 0, -0.06], 3.6), blob(22, -312, 12, 14, [0.1, -0.1, 0.05, 0], 3)],
    ticks: [
      [-30, -250],
      [10, -264],
      [36, -234],
      [-18, -212],
      [22, -196],
      [-44, -186],
      [-8, -170],
      [44, -166],
      [0, -310],
      [-38, -300],
    ],
  },
} as const

export function Tree(props: Pos & { delay?: number; kind?: keyof typeof TREES }) {
  const t = TREES[props.kind ?? 'round']
  return (
    <g transform={place(props)}>
      <Shadow y={2} w={110} />
      <path d={t.trunk} fill={C.woodDark} />
      <path d={t.shade} fill={P.trunkShade} opacity="0.6" />
      <g class="sway-soft" style={delay(props.delay)}>
        <path d={t.back} fill={C.leafDark} />
        <path d={t.body} fill={C.leaf} />
        {t.light.map((d) => (
          <path d={d} fill={C.leafLight} />
        ))}
        <g stroke={C.leafDark} stroke-width="3.5" stroke-linecap="round" fill="none" opacity="0.55">
          {t.ticks.map(([x, y]) => (
            <path d={`M${x - 9} ${y} q 9 -9 18 0`} />
          ))}
        </g>
      </g>
    </g>
  )
}

/** Plain crusty baguette, about 170 long at s=1 */
export function Baguette(props: Pos & { angle?: number }) {
  return (
    <g transform={`${place(props)} rotate(${props.angle ?? 0})`}>
      <Shadow y={10} w={176} ry={7} />
      <path
        d="M-84 6 C -96 -6 -88 -24 -64 -28 C -22 -36 22 -36 64 -28 C 88 -24 96 -6 84 6 C 42 15 -42 15 -84 6 Z"
        fill={P.crust}
        stroke={P.crustEdge}
        stroke-width="3"
      />
      <g stroke={P.crustShine} stroke-width="6" stroke-linecap="round" fill="none">
        {[-52, -18, 16, 50].map((x) => (
          <path d={`M${x - 12} -12 q 10 -12 24 -12`} />
        ))}
      </g>
      <path d="M-70 -20 C -30 -28 30 -28 70 -20" stroke={C.white} stroke-width="3" opacity="0.3" fill="none" stroke-linecap="round" />
    </g>
  )
}

/*
 * Closed roll seen from the side and a little above, with the filling
 * squeezed out along the seam between the two halves. The seam sags towards
 * the middle, following the curve of the loaf.
 */
const seam = (x: number) => 14 * (1 - (x / 210) ** 2)

/** Filling hanging from the seam between x0 and x1, with one bump per depth */
function ruffle(x0: number, x1: number, depths: number[], top = -14, base = 6) {
  const at = (x: number, dy: number) => `${x.toFixed(1)} ${(seam(x) + top + dy).toFixed(1)}`
  const step = (x1 - x0) / depths.length
  const bumps = depths.map((d, i) => {
    const x = x0 + step * i
    const last = i === depths.length - 1
    return `Q${at(x + step / 2, d + 12)} ${at(x + step, last ? 0 : base + 10)}`
  })
  return `M${at(x0, 0)} ${bumps.join(' ')} L${at(x1, -10)} L${at(x0, -10)} Z`
}

const BANH_MI = {
  lettuceBack: ruffle(-206, 206, [18, 24, 16, 26, 20, 15, 24, 19, 27, 17, 22, 25, 16, 21]),
  pork: [ruffle(-176, -40, [20, 24, 18, 22], -16, 8), ruffle(-70, 76, [23, 17, 25, 19], -15, 8), ruffle(46, 174, [21, 25, 17, 22], -16, 8)],
  lettuceFront: [ruffle(-156, -96, [24, 30], -10), ruffle(14, 76, [28, 22], -10), ruffle(116, 184, [26, 31], -10)],
}

/** [x, angle] of carrot sticks and cucumber wedges poking out of the seam */
const CARROT: [number, number][] = [[-118, 14], [-12, -10], [96, 18]]
const CUCUMBER: [number, number][] = [[-64, -8], [140, 10]]

/**
 * Bánh mì, about 430 long at s=1, tilted with `angle`. With `served` it
 * sits on a sheet of brown paper.
 */
export function BanhMi(props: Pos & { angle?: number; served?: boolean }) {
  const B = BANH_MI
  /** Outline width that reads the same as the rest of the art at any size */
  const line = (w: number) => w / (props.s ?? 1)
  return (
    <g transform={`${place(props)} rotate(${props.angle ?? 0}) translate(0 -30)`}>
      {props.served ? (
        <g transform="translate(0 30)">
          <Shadow y={54} w={500} ry={14} />
          <path d="M-250 40 L -214 -20 L 236 -28 C 250 -4 256 22 248 48 C 90 62 -100 60 -250 40 Z" fill={P.paper} stroke={P.paperEdge} stroke-width={line(3)} stroke-linejoin="round" />
          <path d="M236 -28 C 222 -10 224 12 248 48 C 256 22 250 -4 236 -28 Z" fill={P.paperFold} stroke={P.paperEdge} stroke-width={line(3)} stroke-linejoin="round" />
        </g>
      ) : (
        <Shadow y={66} w={392} ry={13} />
      )}

      <path
        d="M-204 6 C -216 30 -196 54 -150 60 C -60 68 60 68 150 58 C 196 52 214 30 204 4 C 120 26 -120 28 -204 6 Z"
        fill={P.crustBase}
        stroke={P.crustEdge}
        stroke-width={line(4)}
        stroke-linejoin="round"
      />
      <path d="M-150 48 C -60 56 60 56 150 46" stroke={P.crustBaseShine} stroke-width="5" fill="none" stroke-linecap="round" />
      <path d="M-198 8 C -120 30 120 28 198 6" stroke={P.crumb} stroke-width="7" fill="none" stroke-linecap="round" />

      <path d={B.lettuceBack} fill={C.leaf} stroke={P.lettuceEdge} stroke-width={line(3)} stroke-linejoin="round" />
      {B.pork.map((d) => (
        <path d={d} fill={P.pork} stroke={P.porkEdge} stroke-width={line(3)} stroke-linejoin="round" />
      ))}
      {CARROT.map(([x, a]) => (
        <rect x="-5" y="0" width="10" height="34" rx="5" transform={`translate(${x} ${seam(x) - 10}) rotate(${a})`} fill={C.carrot} stroke={P.carrotEdge} stroke-width={line(2.5)} />
      ))}
      {CUCUMBER.map(([x, a]) => (
        <g transform={`translate(${x} ${seam(x) + 4}) rotate(${a})`}>
          <path d="M-22 0 Q 0 34 22 0 Z" fill={P.cucumber} stroke={P.cucumberEdge} stroke-width={line(3.5)} stroke-linejoin="round" />
        </g>
      ))}
      {B.lettuceFront.map((d) => (
        <path d={d} fill={C.leafLight} stroke={C.leaf} stroke-width={line(3)} stroke-linejoin="round" />
      ))}

      <g transform="translate(0 -16)">
      <path
        d="M-210 0 C -224 -28 -200 -62 -130 -74 C -50 -86 60 -86 136 -74 C 200 -62 222 -30 210 -4 C 140 16 -140 18 -210 0 Z"
        fill={P.crust}
        stroke={P.crustEdge}
        stroke-width={line(4)}
        stroke-linejoin="round"
      />
      <path d="M-196 0 C -130 14 130 12 198 -4" stroke={P.crustEdge} stroke-width="7" opacity="0.3" fill="none" stroke-linecap="round" />
      {[-120, -40, 40, 120].map((x) => {
        const y = -84 + 0.0006 * x * x + 14
        return (
          <g transform={`translate(${x} ${y}) rotate(${-14 + x * 0.04})`}>
            <ellipse rx="36" ry="11" fill={P.crustShine} stroke={P.crustEdge} stroke-width="2.5" stroke-opacity="0.15" />
            <ellipse cx="-4" cy="-2" rx="22" ry="4.5" fill={P.crustGloss} />
          </g>
        )
      })}
      </g>
    </g>
  )
}

export function Bird(props: Pos & { delay?: number }) {
  return (
    <g transform={place(props)}>
      <path
        class="fly"
        style={delay(props.delay)}
        d="M0 0 Q 9 -9 18 0 Q 27 -9 36 0"
        stroke={C.slate}
        stroke-width="3.5"
        stroke-linecap="round"
        fill="none"
      />
    </g>
  )
}

export function Bicycle(props: Pos) {
  return (
    <g transform={place(props)} stroke-linecap="round" stroke-linejoin="round" fill="none">
      <Shadow y={-1} w={250} />
      <circle cx="-72" cy="-42" r="40" stroke={C.slate} stroke-width="7" />
      <circle cx="72" cy="-42" r="40" stroke={C.slate} stroke-width="7" />
      <path d="M-72 -42 L -22 -104 H 42 L 72 -42 M -22 -104 L 0 -42 H -72 M 0 -42 L 42 -104" stroke={C.red} stroke-width="8" />
      <path d="M-44 -116 H -8" stroke={C.slate} stroke-width="9" />
      <path d="M42 -104 L 52 -134 H 72" stroke={C.slate} stroke-width="7" />
      <path d="M56 -170 L 64 -132 M 68 -176 L 74 -134" stroke={P.basketBread} stroke-width="12" />
      <rect x="44" y="-146" width="58" height="36" rx="7" fill={C.wood} stroke={C.woodDark} stroke-width="4" />
      <path d="M50 -134 H 96 M 50 -122 H 96" stroke={C.woodDark} stroke-width="2.5" />
      <circle cx="84" cy="-152" r="9" fill={C.redSoft} stroke="none" />
      <circle cx="96" cy="-148" r="7" fill={C.yellow} stroke="none" />
    </g>
  )
}

/** Stroke with an outline, for limbs */
function Limb(props: { d: string; fill: string }) {
  return (
    <>
      <path d={props.d} stroke={C.slate} stroke-width="31" stroke-linecap="round" stroke-linejoin="round" fill="none" />
      <path d={props.d} stroke={props.fill} stroke-width="22" stroke-linecap="round" stroke-linejoin="round" fill="none" />
    </>
  )
}

/** Tunic with rounded shoulders and a V neck; the apron is clipped to it */
const TUNIC =
  'M-51 -110 C -48 -130 -45 -146 -46 -164 C -47 -190 -60 -214 -44 -244 Q -38 -256 -22 -258 L 0 -222 L 22 -258 Q 38 -256 44 -244 C 60 -214 47 -190 46 -164 C 45 -146 48 -130 51 -110 Q 0 -101 -51 -110 Z'
const COOK_ARM = 'M38 -236 L 74 -178 L 44 -156'
const COOK_FOREARM = 'M74 -178 L 44 -156'
let tunicCount = 0
/** Where the wok-holding arm meets the body, relative to Linh's feet */
export const LINH_SHOULDER = { x: -38, y: -236 }

/**
 * Arms hang from the shoulder corners behind the tunic, so the sleeve rounds
 * out of the shoulder line, and hands sit behind the cuffs.
 * The cooking arm is drawn whole behind the body, then the forearm is drawn
 * again over the tunic with its outline clipped to it, so the elbow has no seam.
 */
export function Linh(props: Pos & { pose: 'snap' | 'cook'; snapped?: boolean }) {
  const clip = `linh-tunic-${++tunicCount}`
  return (
    <g transform={place(props)}>
      <defs>
        <clipPath id={clip}>
          <path d={TUNIC} />
        </clipPath>
      </defs>
      <Shadow y={2} w={112} />
      <rect x="-29" y="-126" width="24" height="118" rx="11" fill={L.trousers} />
      <rect x="5" y="-126" width="24" height="118" rx="11" fill={L.trousers} />
      <ellipse cx="-19" cy="-6" rx="20" ry="10" fill={L.shoe} />
      <ellipse cx="19" cy="-6" rx="20" ry="10" fill={L.shoe} />

      {props.pose === 'snap' ? (
        <>
          <circle cx="-63" cy="-118" r="14" fill={L.skin} />
          <path d="M-63 -118 L -78 -40" stroke={L.ladle} stroke-width="7" stroke-linecap="round" />
          <ellipse cx="-80" cy="-34" rx="16" ry="9" fill={L.ladle} />
          <Limb d="M-38 -236 L -68 -176 L -65 -138" fill={L.tunic} />

          <g transform="translate(104 -310)">
            <circle r="16" fill={L.skin} />
            {props.snapped ? (
              <>
                <path d="M-4 -12 V -34" stroke={L.skin} stroke-width="9" stroke-linecap="round" />
                <path d="M8 -10 L 20 -26" stroke={L.skin} stroke-width="9" stroke-linecap="round" />
                <path d="M-6 -2 L -18 8" stroke={L.skin} stroke-width="9" stroke-linecap="round" />
              </>
            ) : (
              <>
                <path d="M-6 -12 V -32 M 4 -12 V -32" stroke={L.skin} stroke-width="9" stroke-linecap="round" />
                <path d="M7 -2 L 11 -27" stroke={L.skin} stroke-width="9" stroke-linecap="round" />
              </>
            )}
          </g>
          <Limb d="M38 -236 L 88 -228 L 100 -284" fill={L.tunic} />
        </>
      ) : (
        <>
          <g transform={`translate(${LINH_SHOULDER.x} ${LINH_SHOULDER.y})`}>
            <g class="wok-swing">
              <g transform={`translate(${-LINH_SHOULDER.x} ${-LINH_SHOULDER.y})`}>
                <circle cx="-130" cy="-184" r="14" fill={L.skin} />
                <Limb d="M-38 -236 L -92 -200 L -111 -191" fill={L.tunic} />
              </g>
            </g>
          </g>
          <Limb d={COOK_ARM} fill={L.tunic} />
        </>
      )}

      <path d="M-22 -258 L 0 -222 L 22 -258 Z" fill={L.red} />
      <rect x="-12" y="-276" width="24" height="28" fill={L.skin} />
      <path d={TUNIC} fill={L.tunic} stroke={C.slate} stroke-width="5" stroke-linejoin="round" />
      <g clip-path={`url(#${clip})`}>
        <path
          d="M-38 -196 C -35 -180 -35 -170 -35 -160 C -35 -140 -42 -110 -47 -90 H 47 C 42 -110 35 -140 35 -160 C 35 -170 35 -180 38 -196 Z"
          fill={L.apron}
        />
        <path d="M-34 -198 L -23 -264 M 34 -198 L 23 -264" stroke={L.apron} stroke-width="7" stroke-linecap="round" />
      </g>
      <path d={TUNIC} fill="none" stroke={C.slate} stroke-width="5" stroke-linejoin="round" />
      <rect x="-17" y="-160" width="34" height="26" rx="6" fill="none" stroke={L.pocket} stroke-width="3" />
      <circle cx="-13" cy="-212" r="4" fill={L.trousers} />
      <circle cx="13" cy="-212" r="4" fill={L.trousers} />

      {props.pose === 'cook' && (
        <>
          <circle cx="28" cy="-147" r="14" fill={L.skin} />
          <path
            d={COOK_FOREARM}
            clip-path={`url(#${clip})`}
            stroke={C.slate}
            stroke-width="31"
            stroke-linecap="round"
            fill="none"
          />
          <path d={COOK_FOREARM} stroke={L.tunic} stroke-width="22" stroke-linecap="round" fill="none" />
        </>
      )}

      <circle cx="-44" cy="-310" r="9" fill={L.skin} />
      <circle cx="44" cy="-310" r="9" fill={L.skin} />
      <circle cx="0" cy="-312" r="44" fill={L.skin} />
      <circle cx="8" cy="-372" r="18" fill={L.hair} />
      <path
        d="M-46 -316 C -50 -360 -14 -372 8 -366 C 36 -362 52 -340 46 -314 C 30 -332 2 -340 -20 -334 C -32 -330 -40 -324 -46 -316 Z"
        fill={L.hair}
      />
      <path d="M-45 -326 C -20 -346 24 -348 45 -326" stroke={L.red} stroke-width="7" fill="none" stroke-linecap="round" />
      <path d="M-24 -312 q 8 -9 16 0 M 8 -312 q 8 -9 16 0" stroke={L.hair} stroke-width="4" stroke-linecap="round" fill="none" />
      <circle cx="-28" cy="-296" r="7" fill={L.blush} opacity="0.75" />
      <circle cx="28" cy="-296" r="7" fill={L.blush} opacity="0.75" />
      <path d="M-13 -292 Q 0 -278 13 -292" stroke={L.hair} stroke-width="4" stroke-linecap="round" fill="none" />
    </g>
  )
}

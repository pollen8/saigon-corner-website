import { createSignal, onSettled } from 'solid-js'
import type { ArtProps } from '../journey/types'
import { range, smooth } from '../journey/math'
import { night } from '../theme'
import { C, lit, palette } from './palette'
import { Bicycle, Cloud, Leaf, Moon, PottedPlant, Shadow, SkyToggle, star, Tree, Twinkle } from './parts'

const P = palette({
  skyTop: ['#FFF6DC', '#141E4A'],
  skyBottom: ['#FFE08A', '#34457E'],
  sign: lit('#FFDD55'),
  green: '#17694A',
  greenDark: '#0F4E37',
  stone: '#E6DFD0',
  stoneJoint: '#C8BEAC',
  lamplight: lit('#FFB85C'),
  glassTint: '#FFE7B0',
  counterTop: '#EED39C',
  counter: '#D9B176',
  counterEdge: '#B98E55',
  wicker: '#C98B4E',
  wickerDark: '#9A6234',
  bloomPink: '#F49AC1',
  bloomRed: '#E85A4F',
  bloomWhite: '#FFFFFF',
  bloomViolet: '#B07CD8',
})

export const DOOR = { x: 530, y: 560, w: 120, h: 160 }
/** Doorway surround; the shop window shares its top and bottom edges */
const FRAME = { y: DOOR.y - 12, h: DOOR.h + 14 }
const WINDOW = { x: 690, w: 400 }
const GLASS_BOTTOM = FRAME.y + FRAME.h - 46
const SIGN = { x: 486, y: 420, w: 628, h: 120 }
/** Where the sun sits by day and the moon by night */
const SUN = { x: 1310, y: 170 }
const UPPER_WINDOW = { y: 196, size: 96 }
const upperWindows = [572, 752, 932]
const litUpperWindows = [572, 932]

/** [x, y, size]; kept clear of the shop front and the moon */
const stars: [number, number, number][] = [
  [60, 60, 1],
  [170, 250, 0.7],
  [250, 40, 0.8],
  [330, 150, 1.1],
  [420, 300, 0.7],
  [470, 70, 0.9],
  [600, 30, 0.7],
  [700, 90, 1],
  [820, 40, 0.8],
  [960, 80, 0.7],
  [1080, 30, 1],
  [1190, 280, 0.8],
  [1220, 60, 0.7],
  [1420, 330, 0.9],
  [1460, 50, 1.1],
  [1560, 200, 0.8],
  [1650, 90, 0.9],
  [-60, 180, 0.8],
  [20, 360, 0.7],
  [1700, 300, 0.7],
]

/** Resting x (where each starts, and stays with reduced motion) and speed in units a second; smaller ones are further off so slower */
const clouds = [
  { x: 240, y: 150, s: 1, speed: 24 },
  { x: 1040, y: 110, s: 0.75, speed: 18 },
  { x: 1500, y: 270, s: 0.6, speed: 15 },
  { x: 660, y: 235, s: 0.85, speed: 20 },
  { x: -120, y: 70, s: 0.5, speed: 13 },
]
/** Half a full-size cloud's width, plus its sway */
const CLOUD_REACH = 160

/**
 * Horizontal stretch of the viewBox on screen. The scene is cropped to fill
 * the window, so narrow windows show less than the full 1600.
 */
function createVisibleSpan() {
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

/**
 * Each cloud loops from just off the left of what's visible to just off the
 * right, so one that drifts away comes straight back round. Keep in step with
 * `cloud-across` in index.css.
 */
function cloudLoop(c: (typeof clouds)[number], visible: { left: number; right: number }) {
  const from = visible.left - CLOUD_REACH * c.s
  const to = visible.right + CLOUD_REACH * c.s
  const span = to - from
  const travelled = (((c.x - from) % span) + span) % span
  return {
    '--x': `${c.x}px`,
    '--from': `${from}px`,
    '--to': `${to}px`,
    '--crossing': `${span / c.speed}s`,
    '--delay': `${-travelled / c.speed}s`,
  }
}

const stripes = Array.from({ length: 16 }, (_, i) => 480 + i * 40)

/** Joint x at depth y, fanning out towards the viewer */
const fan = (x: number, y: number) => 800 + (x - 800) * (1 + (y - 715) / 260)
const slabRows = [715, 748, 796, 866, 960]
const slabJoints = slabRows.slice(0, -1).flatMap((top, r) =>
  Array.from({ length: 16 }, (_, i) => -400 + i * 180 + (r % 2) * 90).map((x) => ({
    x1: fan(x, top),
    y1: top,
    x2: fan(x, slabRows[r + 1]),
    y2: slabRows[r + 1],
  })),
)
const weeds = [
  { x: 380, y: 796 },
  { x: 905, y: 748 },
  { x: 1340, y: 866 },
]

/** Square shuttered window with a flower box, top left at x, y */
function UpperWindow(props: { x: number; y: number }) {
  const S = UPPER_WINDOW.size
  return (
    <g transform={`translate(${props.x} ${props.y})`}>
      {[-32, S + 4].map((sx) => (
        <g>
          <rect x={sx} y="0" width="28" height={S} rx="5" fill={C.leaf} stroke={C.slate} stroke-width="3" />
          <path d={[18, 38, 58, 78].map((ly) => `M${sx + 6} ${ly} H ${sx + 22}`).join(' ')} stroke={C.leafDark} stroke-width="3" />
        </g>
      ))}
      <rect x="0" y="0" width={S} height={S} rx="4" fill={C.sky} stroke={C.slate} stroke-width="5" />
      <path d={`M${S / 2} 0 V ${S} M 0 ${S / 2} H ${S}`} stroke={C.slate} stroke-width="4" />
      <path d="M14 40 L 34 10 M 62 86 L 82 56" stroke={C.white} stroke-width="7" opacity="0.4" stroke-linecap="round" />
      <g class="sway-soft">
        <Leaf x={8} y={S} angle={-30} len={28} fill={C.leaf} vein={false} />
        <Leaf x={34} y={S} angle={10} len={30} fill={C.leafDark} vein={false} />
        <Leaf x={62} y={S} angle={-12} len={28} fill={C.leaf} vein={false} />
        <Leaf x={88} y={S} angle={28} len={26} fill={C.leafDark} vein={false} />
        <Bloom x={18} y={S - 12} fill={C.redSoft} r={0.8} />
        <Bloom x={48} y={S - 18} fill={C.white} r={0.8} turn={30} />
        <Bloom x={76} y={S - 12} fill={P.bloomPink} r={0.8} turn={15} />
      </g>
      <rect x="-12" y={S - 4} width={S + 24} height="18" rx="6" fill={C.terracotta} stroke={C.slate} stroke-width="2.5" />
    </g>
  )
}

/** Someone inside, head and shoulders above the counter top */
function Silhouette(props: { x: number; head: number; hat?: boolean; bun?: boolean }) {
  const { x, head } = props
  return (
    <g>
      <circle cx={x} cy={head} r="11" />
      <path
        d={`M${x - 24} 648 C ${x - 24} ${head + 22} ${x - 14} ${head + 15} ${x} ${head + 15} C ${x + 14} ${head + 15} ${x + 24} ${head + 22} ${x + 24} 648 Z`}
      />
      {props.hat && <path d={`M${x - 28} ${head - 3} L ${x} ${head - 22} L ${x + 28} ${head - 3} Z`} />}
      {props.bun && <circle cx={x + 7} cy={head - 10} r="6" />}
    </g>
  )
}

function ShopWindow(props: { x: number; w: number; label: string }) {
  const glassH = GLASS_BOTTOM - FRAME.y - 14
  const panelW = (props.w - 36) / 3
  return (
    <g transform={`translate(${props.x} 0)`}>
      <rect x="0" y={FRAME.y} width={props.w} height={FRAME.h} rx="6" fill={P.green} stroke={C.slate} stroke-width="5" />
      <rect x="14" y={FRAME.y + 14} width={props.w - 28} height={glassH} fill={C.sky} />
      <rect x="14" y={FRAME.y + 14} width={props.w - 28} height={glassH} fill={P.glassTint} opacity="0.5" />

      <g fill={C.slate} opacity="0.3">
        <Silhouette x={62} head={614} hat />
        <Silhouette x={120} head={618} bun />
        <Silhouette x={258} head={596} />
        <Silhouette x={334} head={616} />
      </g>

      {/* pine counter seen through the glass */}
      <g opacity="0.85">
        <rect x="14" y="648" width={props.w - 28} height="12" fill={P.counterTop} />
        <rect x="14" y="660" width={props.w - 28} height={GLASS_BOTTOM - 660} fill={P.counter} />
        <path d={`M14 660 H ${props.w - 14}`} stroke={P.counterEdge} stroke-width="2" />
      </g>

      <path
        d={`M30 ${GLASS_BOTTOM} L 96 566 M 74 ${GLASS_BOTTOM} L 140 566 M ${props.w - 130} ${GLASS_BOTTOM} L ${props.w - 64} 566`}
        stroke={C.white}
        stroke-width="10"
        opacity="0.3"
      />
      <rect x="14" y={FRAME.y + 14} width={props.w - 28} height={glassH} fill="none" stroke={C.cream} stroke-width="4" />

      {/* sill and panelled stallriser */}
      <rect x="-6" y={GLASS_BOTTOM} width={props.w + 12} height="9" rx="3" fill={P.greenDark} stroke={C.slate} stroke-width="3" />
      {[0, 1, 2].map((i) => (
        <rect
          x={12 + i * (panelW + 6)}
          y={GLASS_BOTTOM + 16}
          width={panelW}
          height={FRAME.y + FRAME.h - GLASS_BOTTOM - 24}
          rx="3"
          fill="none"
          stroke={P.greenDark}
          stroke-width="3"
        />
      ))}
      <text
        x={props.w / 2}
        y="626"
        text-anchor="middle"
        font-family="Yellowtail, cursive"
        font-size="46"
        fill={C.red}
        stroke={C.cream}
        stroke-width="5"
        paint-order="stroke"
      >
        {props.label}
      </text>
    </g>
  )
}

function ShopSign() {
  return (
    <g>
      <rect x={SIGN.x} y={SIGN.y} width={SIGN.w} height={SIGN.h} rx="12" fill={P.sign} stroke={C.slate} stroke-width="5" />
      <image href="/logo-sign.svg" x={SIGN.x + 57} y={SIGN.y + 3} width="514" height="115" />
    </g>
  )
}

function Pilaster(props: { x: number }) {
  return (
    <g>
      <rect x={props.x} y="536" width="22" height="186" fill={P.green} stroke={C.slate} stroke-width="4" />
      <rect x={props.x - 4} y="536" width="30" height="12" rx="3" fill={P.greenDark} stroke={C.slate} stroke-width="3" />
      <rect x={props.x - 4} y="704" width="30" height="18" rx="3" fill={P.greenDark} stroke={C.slate} stroke-width="3" />
    </g>
  )
}

/** Five-petal bloom centred on x, y */
function Bloom(props: { x: number; y: number; fill: string; r?: number; turn?: number }) {
  const r = props.r ?? 1
  return (
    <g transform={`translate(${props.x} ${props.y}) rotate(${props.turn ?? 0}) scale(${r})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse cx="0" cy="-6" rx="4.6" ry="6" fill={props.fill} transform={`rotate(${a})`} />
      ))}
      <circle r="3.4" fill={C.yellow} />
    </g>
  )
}

/** [x, y, colour, size, turn] relative to the basket rim */
const BASKET_BLOOMS: [number, number, keyof typeof P, number, number][] = [
  [-30, -10, 'bloomPink', 0.9, 10],
  [-12, -24, 'bloomRed', 1.1, 30],
  [10, -20, 'bloomWhite', 0.95, 0],
  [28, -8, 'bloomViolet', 1, 20],
  [-2, -6, 'bloomPink', 1.05, 45],
  [40, 6, 'bloomRed', 0.8, 15],
  [-42, 4, 'bloomWhite', 0.8, 25],
]

/** Trailing vines: [start x, end x, end y, bend] */
const VINES: [number, number, number, number][] = [
  [-30, -40, 80, -6],
  [-8, -12, 100, 6],
  [18, 22, 86, -6],
  [32, 44, 66, 6],
]

function HangingBasket(props: { x: number; y: number }) {
  const { x, y } = props
  return (
    <g>
      <path d={`M${x - 52} ${y - 64} H ${x + 10}`} stroke={C.slate} stroke-width="4" stroke-linecap="round" />
      <g class="swing">
        {/* symmetric about the hook so the swing pivots where the chains meet */}
        <rect x={x - 80} y={y - 64} width="160" height="200" fill="none" />
        <path
          d={`M${x} ${y - 64} L ${x - 34} ${y} M ${x} ${y - 64} L ${x + 34} ${y} M ${x} ${y - 64} L ${x} ${y - 4}`}
          stroke={C.slate}
          stroke-width="2"
        />
        <ellipse cx={x} cy={y - 6} rx="44" ry="18" fill={C.leafDark} />
        <Leaf x={x - 30} y={y - 6} angle={195} len={34} fill={C.leaf} vein={false} />
        <Leaf x={x + 30} y={y - 6} angle={-15} len={34} fill={C.leaf} vein={false} />
        <Leaf x={x - 20} y={y - 16} angle={240} len={34} fill={C.leafLight} vein={false} />
        <Leaf x={x + 20} y={y - 16} angle={-60} len={34} fill={C.leafLight} vein={false} />
        <Leaf x={x - 4} y={y - 20} angle={-100} len={32} fill={C.leaf} vein={false} />
        <Leaf x={x + 6} y={y - 18} angle={-75} len={28} fill={C.leafLight} vein={false} />

        {VINES.map(([sx, ex, ey, bend]) => {
          const pts = [0.28, 0.42, 0.56, 0.7, 0.84, 0.98].map((t) => [
            x + sx + (ex - sx) * t + bend * Math.sin(Math.PI * t),
            y + 6 + (ey - 6) * t,
          ])
          return (
            <g>
              <path
                d={`M${x + sx} ${y + 6} Q ${x + (sx + ex) / 2 + bend * 2} ${y + ey / 2} ${x + ex} ${y + ey}`}
                stroke={C.leafDark}
                stroke-width="2.5"
                fill="none"
                stroke-linecap="round"
              />
              {pts.map(([px, py], i) => (
                <Leaf x={px} y={py} angle={i % 2 ? 30 : 150} len={18 - i} fill={i % 2 ? C.leaf : C.leafLight} vein={false} />
              ))}
            </g>
          )
        })}

        <path d={`M${x - 38} ${y} C ${x - 36} ${y + 30} ${x + 36} ${y + 30} ${x + 38} ${y} Z`} fill={P.wicker} stroke={C.slate} stroke-width="3" stroke-linejoin="round" />
        <g stroke={P.wickerDark} stroke-width="2" fill="none" stroke-linecap="round">
          <path d={`M${x - 33} ${y + 9} C ${x - 20} ${y + 13} ${x + 20} ${y + 13} ${x + 33} ${y + 9}`} />
          <path d={`M${x - 24} ${y + 18} C ${x - 12} ${y + 21} ${x + 12} ${y + 21} ${x + 24} ${y + 18}`} />
          {[-24, -12, 0, 12, 24].map((dx) => (
            <path d={`M${x + dx} ${y + 3} l ${dx * 0.12} 18`} />
          ))}
        </g>
        <rect x={x - 41} y={y - 4} width="82" height="9" rx="4.5" fill={P.wickerDark} stroke={C.slate} stroke-width="2.5" />

        {BASKET_BLOOMS.map(([bx, by, fill, r, turn]) => (
          <Bloom x={x + bx} y={y + by} fill={P[fill]} r={r} turn={turn} />
        ))}
      </g>
    </g>
  )
}

export function Exterior(_props: ArtProps) {
  const visible = createVisibleSpan()
  return (
    <g>
      <defs>
        <linearGradient id="ext-sky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="900">
          <stop offset="0" stop-color={P.skyTop} />
          <stop offset="1" stop-color={P.skyBottom} />
        </linearGradient>
      </defs>
      <rect x="-400" y="-1200" width="2400" height="3400" fill="url(#ext-sky)" />
      {!night() && (
        <g>
          <circle cx={SUN.x} cy={SUN.y} r="124" fill={C.sunHalo} opacity="0.5" />
          <circle cx={SUN.x} cy={SUN.y} r="74" fill={C.sun} />
        </g>
      )}
      {clouds.map((c) => (
        <g class="cloud-across" style={cloudLoop(c, visible())}>
          <Cloud x={c.x} y={c.y} s={c.s} delay={-((1000 / c.speed) % 26)} />
        </g>
      ))}

      <path d="M-200 600 C 100 470 350 520 600 560 C 850 600 1100 470 1400 500 C 1600 520 1700 560 1800 580 V 900 H -200 Z" fill={C.sage} />
      <path d="M-200 660 C 200 570 500 650 800 640 C 1100 630 1300 570 1800 650 V 900 H -200 Z" fill={C.leafLight} />
      <Tree x={150} y={730} s={1.1} />
      <Tree x={330} y={725} s={1.2} delay={-2} kind="tall" />
      <Tree x={1300} y={725} s={1.3} delay={-1} />
      <Tree x={1480} y={735} s={0.95} delay={-3} kind="tall" />

      <rect x="-400" y="715" width="2400" height="2000" fill={P.stone} />
      {slabRows.slice(1).map((y) => (
        <line x1="-400" y1={y} x2="2000" y2={y} stroke={P.stoneJoint} stroke-width="3" />
      ))}
      {slabJoints.map((j) => (
        <line {...j} stroke={P.stoneJoint} stroke-width="3" />
      ))}
      {weeds.map((w) => (
        <g>
          <Leaf x={w.x} y={w.y} angle={-35} len={16} fill={C.leaf} vein={false} />
          <Leaf x={w.x} y={w.y} angle={30} len={14} fill={C.leafLight} vein={false} />
          <Leaf x={w.x} y={w.y} angle={0} len={20} fill={C.leafDark} vein={false} />
        </g>
      ))}

      <Shadow x={800} y={722} w={740} />
      {/* facade */}
      <rect x="470" y="150" width="660" height="570" rx="6" fill={C.cream} stroke={C.slate} stroke-width="5" />
      <rect x="450" y="126" width="700" height="32" rx="14" fill={C.slate} />
      {upperWindows.map((x) => (
        <UpperWindow x={x} y={UPPER_WINDOW.y} />
      ))}

      <rect x="472.5" y="356" width="655" height="361.5" rx="4" fill={P.green} />

      {/* awning */}
      <rect x="476" y="330" width="648" height="26" rx="6" fill={C.red} />
      {stripes.map((x, i) => (
        <path
          d={`M${x} 356 h40 v36 a20 20 0 0 1 -40 0 z`}
          fill={i % 2 ? C.cream : C.red}
          stroke={C.slate}
          stroke-width="2"
        />
      ))}
      <rect x="480" y="412" width="640" height="14" fill={C.slate} opacity="0.1" />

      <ShopSign />

      <Pilaster x={474} />
      <Pilaster x={1104} />
      <ShopWindow x={WINDOW.x} w={WINDOW.w} label="Bánh mì · Phở" />
      <HangingBasket x={1180} y={600} />

      {/* doorway */}
      <rect x={DOOR.x - 14} y={FRAME.y} width={DOOR.w + 28} height={FRAME.h} rx="6" fill={P.green} stroke={C.slate} stroke-width="5" />
      <rect x={DOOR.x} y={DOOR.y} width={DOOR.w} height={DOOR.h} fill={C.doorway} />
    </g>
  )
}

/** Night only: moon, stars and lamplight, drawn over the scene */
export function ExteriorGlow(_props: ArtProps) {
  const glassH = GLASS_BOTTOM - FRAME.y - 14
  return (
    <g>
      <defs>
        <linearGradient id="ext-spill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color={P.lamplight} stop-opacity="0.4" />
          <stop offset="1" stop-color={P.lamplight} stop-opacity="0" />
        </linearGradient>
      </defs>

      {stars.map(([x, y, s], i) => (
        <Twinkle x={x} y={y} s={s} delay={-((i * 1.7) % 4)} />
      ))}
      <Moon x={SUN.x} y={SUN.y} />

      <rect x={SIGN.x - 18} y={SIGN.y - 14} width={SIGN.w + 36} height={SIGN.h + 28} rx="26" fill={P.sign} opacity="0.18" />

      <g style={{ 'mix-blend-mode': 'screen' }}>
        <rect x={WINDOW.x + 14} y={FRAME.y + 14} width={WINDOW.w - 28} height={glassH} fill={P.lamplight} opacity="0.8" />
        {litUpperWindows.map((x) => (
          <rect x={x} y={UPPER_WINDOW.y} width={UPPER_WINDOW.size} height={UPPER_WINDOW.size} rx="4" fill={P.lamplight} opacity="0.75" />
        ))}
        <path
          d={`M${WINDOW.x + 14} 722 H ${WINDOW.x + WINDOW.w - 14} L ${WINDOW.x + WINDOW.w + 90} 900 H ${WINDOW.x - 90} Z`}
          fill="url(#ext-spill)"
        />
      </g>
    </g>
  )
}

export function ExteriorFront(props: ArtProps) {
  const open = () => smooth(range(props.u, 0, 0.3))

  return (
    <g>
      <g
        transform={`translate(${DOOR.x} 0) scale(${1 - 0.86 * open()} 1) translate(${-DOOR.x} 0)`}
        opacity={1 - range(props.u, 0.4, 0.7)}
      >
        <rect x={DOOR.x} y={DOOR.y} width={DOOR.w} height={DOOR.h} fill={C.red} />
        <rect
          x={DOOR.x + 10}
          y={DOOR.y + 10}
          width={DOOR.w - 20}
          height={DOOR.h - 20}
          rx="6"
          fill="none"
          stroke={C.redDeep}
          stroke-width="4"
        />
        <path d={star(DOOR.x + DOOR.w / 2, DOOR.y + 66, 34)} fill={C.yellow} />
        <circle cx={DOOR.x + DOOR.w - 16} cy={DOOR.y + 92} r="6" fill={C.yellowDeep} />
        <rect x={DOOR.x + 30} y={DOOR.y + 114} width="60" height="24" rx="5" fill={C.cream} />
        <text
          x={DOOR.x + DOOR.w / 2}
          y={DOOR.y + 131}
          text-anchor="middle"
          font-family="Fredoka, sans-serif"
          font-weight="600"
          font-size="12"
          fill={C.red}
        >
          MỞ CỬA
        </text>
        <rect x={DOOR.x} y={DOOR.y} width={DOOR.w} height={DOOR.h} fill={C.black} opacity={0.3 * open()} />
      </g>
      <Shadow x={DOOR.x + DOOR.w / 2} y={728} w={DOOR.w + 80} />
      <rect x={DOOR.x - 28} y="716" width={DOOR.w + 56} height="12" rx="5" fill={P.stoneJoint} />

      <PottedPlant x={DOOR.x - 70} y={810} s={0.8} />
      <PottedPlant x={DOOR.x + DOOR.w + 70} y={810} s={0.8} delay={-2.5} />

      <g>
        <Shadow x={1200} y={801} w={130} />
        <path d="M1150 800 L 1176 640 H 1224 L 1250 800" stroke={C.woodDark} stroke-width="8" fill="none" stroke-linecap="round" />
        <rect x="1158" y="650" width="84" height="112" rx="8" fill={C.slate} stroke={C.wood} stroke-width="6" />
        <text x="1200" y="702" text-anchor="middle" font-family="Yellowtail, cursive" font-size="34" fill={C.cream}>
          Phở
        </text>
        <text x="1200" y="728" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="13" fill={C.yellow}>
          hôm nay
        </text>
        <path d="M1176 742 q 12 -6 24 0 t 24 0" stroke={C.leafLight} stroke-width="3" fill="none" stroke-linecap="round" />
      </g>
      <Bicycle x={250} y={815} s={0.9} />

      <SkyToggle x={SUN.x} y={SUN.y} r={96} />
    </g>
  )
}

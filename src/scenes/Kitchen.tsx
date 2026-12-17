import { range } from '../journey/math'
import type { ArtProps } from '../journey/types'
import { night } from '../theme'
import { C, lit, palette } from './palette'
import { BanhMi, Leaf, Linh, LINH_SHOULDER, Moon, PottedPlant, Shadow, SkyToggle, Steam, Twinkle } from './parts'
import { LINH_FADE } from './Street'

const P = palette({
  windowSky: ['#CFEAF0', '#1C2A52'],
  sunbeam: ['#FFF3C4', '#9DB4E0'],
  grout: '#EEDDBB',
  flame: lit('#FF8A3D'),
  flameGold: lit('#F0B429'),
  pan: '#4A545B',
  sieve: '#E5B66C',
  broth: '#E9B46A',
  noodles: '#FFF4DA',
  beef: '#9B5B3F',
  lime: '#A6D46A',
  hoodFlue: '#C9D3D6',
  hood: '#D6DEE1',
  fishSauce: '#C67A2B',
  riceJar: '#F2E3C3',
  wok: '#3B4248',
  wokEdge: '#232A2F',
  cabinetLine: '#A9CB86',
  spotLens: ['#E4DFD2', '#FFF6D8'],
  spotBeam: lit('#FFE6A8'),
})

const LINH_AT = { x: 1125, y: 756 }
/** Sun or moon in the window's top-right pane */
const WINDOW_SKY = { x: 360, y: 170 }
/** Ceiling spot hanging right of the hood, aimed at Linh's chest */
const LINH_SPOT = { x: 1050, y: 40, aim: { x: 1118, y: 500 } }
const SPOT_LENGTH = 40
/** Lamps set into the underside of the hood, over the wok */
const HOOD_LIGHTS = [720, 880]
const HOOD_BOTTOM = 300
const WOK_RIM = { x: 800, y: 624 }
const COUNTER_TOP = 650
/** Narrow screens keep Linh in view, with as much of the wok beside her as fits */
export const COOKING = LINH_AT.x - 100
/** The wok swings about Linh's shoulder by the same angle as her arm, so the handle stays in her hand */
const SHOULDER = { x: LINH_AT.x + LINH_SHOULDER.x, y: LINH_AT.y + LINH_SHOULDER.y }

const flames: { x: number; s: number; fill: keyof typeof P }[] = [
  { x: -44, s: 0.7, fill: 'flame' },
  { x: -22, s: 1, fill: 'flameGold' },
  { x: 0, s: 1.2, fill: 'flame' },
  { x: 22, s: 1, fill: 'flameGold' },
  { x: 44, s: 0.7, fill: 'flame' },
]

/** `delay` staggers each piece's jump in seconds, `lift` is its peak height */
const veg: { x: number; y: number; fill: keyof typeof C; r: number; delay: number; lift: number }[] = [
  { x: -60, y: -6, fill: 'leaf', r: 10, delay: 0.06, lift: 30 },
  { x: -30, y: -16, fill: 'red', r: 8, delay: 0, lift: 42 },
  { x: -4, y: -8, fill: 'yellowDeep', r: 9, delay: 0.1, lift: 36 },
  { x: 24, y: -18, fill: 'leafLight', r: 11, delay: 0.03, lift: 28 },
  { x: 52, y: -6, fill: 'carrot', r: 8, delay: 0.13, lift: 38 },
  { x: 10, y: -30, fill: 'leaf', r: 7, delay: 0.08, lift: 46 },
]

function HangingTool(props: { x: number; kind: 'ladle' | 'pan' | 'sieve'; delay?: number }) {
  return (
    <g transform={`translate(${props.x} 150)`}>
      <g class="swing" style={{ '--delay': `${props.delay ?? 0}s` }}>
        <path d="M0 0 V 14" stroke={C.slate} stroke-width="4" />
        {props.kind === 'ladle' && (
          <>
            <path d="M0 14 V 110" stroke={C.woodDark} stroke-width="8" stroke-linecap="round" />
            <path d="M-22 110 A22 22 0 0 0 22 110 Z" fill={C.steel} stroke={C.slate} stroke-width="3" />
          </>
        )}
        {props.kind === 'pan' && (
          <>
            <path d="M0 14 V 60" stroke={C.slate} stroke-width="8" stroke-linecap="round" />
            <circle cx="0" cy="106" r="46" fill={P.pan} stroke={C.slate} stroke-width="4" />
            <circle cx="-12" cy="92" r="14" fill={C.white} opacity="0.15" />
          </>
        )}
        {props.kind === 'sieve' && (
          <>
            <path d="M0 14 V 70" stroke={C.wood} stroke-width="8" stroke-linecap="round" />
            <circle cx="0" cy="100" r="30" fill={P.sieve} stroke={C.woodDark} stroke-width="3" />
            <path d="M-20 88 H 20 M -24 100 H 24 M -20 112 H 20" stroke={C.woodDark} stroke-width="2" />
          </>
        )}
      </g>
    </g>
  )
}

/** Unit vector from a spot to what it lights */
function spotAxis(s: typeof LINH_SPOT) {
  const dx = s.aim.x - s.x
  const dy = s.aim.y - s.y
  const len = Math.hypot(dx, dy)
  return { x: dx / len, y: dy / len }
}

function Spot(props: { spot: typeof LINH_SPOT }) {
  const s = props.spot
  const axis = spotAxis(s)
  const turn = (Math.atan2(-axis.x, axis.y) * 180) / Math.PI
  return (
    <g>
      <path d={`M${s.x} -40 V ${s.y}`} stroke={C.slate} stroke-width="4" />
      <g transform={`translate(${s.x} ${s.y}) rotate(${turn})`}>
        <rect x="-15" y="-6" width="30" height={SPOT_LENGTH + 6} rx="7" fill={C.slate} />
        <ellipse cx="0" cy={SPOT_LENGTH} rx="13" ry="4.5" fill={P.spotLens} />
      </g>
      <circle cx={s.x} cy={s.y} r="5" fill={P.pan} stroke={C.slate} stroke-width="2" />
    </g>
  )
}

/** Night only: the spot's beam on Linh and the hood lamps' light on the wok */
export function KitchenGlow(props: ArtProps) {
  const axis = spotAxis(LINH_SPOT)
  const lens = { x: LINH_SPOT.x + axis.x * SPOT_LENGTH, y: LINH_SPOT.y + axis.y * SPOT_LENGTH }
  const side = { x: -axis.y, y: axis.x }
  const { aim } = LINH_SPOT
  const reach = (COUNTER_TOP - lens.y) / axis.y
  const end = { x: lens.x + axis.x * reach, y: COUNTER_TOP }
  const beam =
    `M${lens.x + side.x * 12} ${lens.y + side.y * 12} L ${end.x + side.x * 120} ${end.y + side.y * 120} ` +
    `L ${end.x - side.x * 120} ${end.y - side.y * 120} L ${lens.x - side.x * 12} ${lens.y - side.y * 12} Z`
  return (
    <g style={{ 'mix-blend-mode': 'screen' }}>
      <defs>
        <linearGradient id="k-spot-beam" gradientUnits="userSpaceOnUse" x1={lens.x} y1={lens.y} x2={end.x} y2={end.y}>
          <stop offset="0" stop-color={P.spotBeam} stop-opacity="0.5" />
          <stop offset="1" stop-color={P.spotBeam} stop-opacity="0.12" />
        </linearGradient>
        <radialGradient id="k-body">
          <stop offset="0" stop-color={P.spotBeam} stop-opacity="0.28" />
          <stop offset="1" stop-color={P.spotBeam} stop-opacity="0" />
        </radialGradient>
        <linearGradient id="k-hood-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color={P.spotBeam} stop-opacity="0.5" />
          <stop offset="1" stop-color={P.spotBeam} stop-opacity="0.14" />
        </linearGradient>
        <radialGradient id="k-pool">
          <stop offset="0" stop-color={P.spotBeam} stop-opacity="0.6" />
          <stop offset="1" stop-color={P.spotBeam} stop-opacity="0" />
        </radialGradient>
      </defs>

      <g opacity={range(props.u, -LINH_FADE[1], -LINH_FADE[0])}>
        <path d={beam} fill="url(#k-spot-beam)" />
        <ellipse cx={aim.x} cy={aim.y} rx="110" ry="150" fill="url(#k-body)" />
        <ellipse cx={end.x} cy={end.y} rx="150" ry="26" fill="url(#k-pool)" />
      </g>

      {HOOD_LIGHTS.map((x) => (
        <path d={`M${x - 16} ${HOOD_BOTTOM} H ${x + 16} L ${x + 84} ${WOK_RIM.y} H ${x - 84} Z`} fill="url(#k-hood-beam)" />
      ))}
      <ellipse cx={WOK_RIM.x} cy={WOK_RIM.y} rx="200" ry="64" fill="url(#k-pool)" />
    </g>
  )
}

function Pho(props: { x: number; y: number }) {
  return (
    <g transform={`translate(${props.x} ${props.y})`}>
      <Shadow y={1} w={160} ry={5} />
      <path d="M-86 -48 C -80 16 80 16 86 -48 Z" fill={C.cream} stroke={C.slate} stroke-width="4" />
      <path d="M-82 -32 C -40 -24 40 -24 82 -32" stroke={C.red} stroke-width="5" fill="none" stroke-dasharray="10 8" />
      <ellipse cx="0" cy="-48" rx="86" ry="15" fill={P.broth} stroke={C.slate} stroke-width="3" />
      <path d="M-50 -48 q 10 -8 20 0 t 20 0 t 20 0 t 20 0" stroke={P.noodles} stroke-width="5" fill="none" />
      <ellipse cx="-30" cy="-52" rx="20" ry="6" fill={P.beef} />
      <ellipse cx="14" cy="-54" rx="18" ry="6" fill={P.beef} />
      <Leaf x={40} y={-50} angle={-70} len={34} fill={C.leaf} vein={false} />
      <Leaf x={44} y={-48} angle={-110} len={30} fill={C.leafLight} vein={false} />
      <Leaf x={-56} y={-50} angle={70} len={30} fill={C.leaf} vein={false} />
      <path d="M58 -60 A16 16 0 0 1 88 -56 Z" fill={P.lime} stroke={C.leafDark} stroke-width="2" />
      <circle cx="-6" cy="-46" r="4" fill={C.red} />
      <circle cx="4" cy="-44" r="4" fill={C.red} />
      <Steam x={-10} y={-64} s={1} />
    </g>
  )
}

export function Kitchen(props: ArtProps) {
  return (
    <g>
      <defs>
        <pattern id="k-tiles" width="64" height="64" patternUnits="userSpaceOnUse">
          <rect width="64" height="64" fill={C.cream} />
          <path d="M0 0 H 64 M 0 0 V 64" stroke={P.grout} stroke-width="3" />
        </pattern>
        <clipPath id="k-window">
          <rect x="120" y="110" width="300" height="270" rx="14" />
        </clipPath>
      </defs>
      <rect x="-400" y="-1200" width="2400" height="1880" fill="url(#k-tiles)" />

      <rect x="120" y="110" width="300" height="270" rx="14" fill={P.windowSky} />
      <g clip-path="url(#k-window)">
        {night() ? (
          <g>
            <Twinkle x={190} y={150} s={0.6} />
            <Twinkle x={150} y={212} s={0.5} delay={-1.1} />
            <Twinkle x={300} y={214} s={0.5} delay={-2.3} />
            <Moon x={WINDOW_SKY.x} y={WINDOW_SKY.y} s={0.42} />
          </g>
        ) : (
          <circle cx={WINDOW_SKY.x} cy={WINDOW_SKY.y} r="40" fill={C.sunHalo} />
        )}
        <circle cx="170" cy="400" r="100" fill={C.leafLight} />
        <circle cx="330" cy="420" r="110" fill={C.leaf} />
      </g>
      <path d="M120 110 h300 v270 h-300 Z M 270 110 V 380 M 120 245 H 420" fill="none" stroke={C.wood} stroke-width="10" stroke-linejoin="round" />
      <path class="glow" d="M140 384 L 410 384 L 640 660 L 260 660 Z" fill={P.sunbeam} opacity="0.4" />
      <rect x="104" y="378" width="332" height="16" rx="6" fill={C.wood} />
      <PottedPlant x={170} y={380} s={0.42} />
      <PottedPlant x={270} y={380} s={0.38} pot={C.cream} rim={C.creamDeep} delay={-1.2} />
      <PottedPlant x={370} y={380} s={0.42} pot={C.dustyBlue} rim={C.slateSoft} delay={-2.4} />

      <rect x="740" y="-200" width="120" height="312" fill={P.hoodFlue} stroke={C.slate} stroke-width="5" />
      <path d="M620 110 H 980 L 1020 300 H 580 Z" fill={P.hood} stroke={C.slate} stroke-width="5" stroke-linejoin="round" />
      <rect x="590" y="284" width="420" height="16" rx="6" fill={C.slate} />
      {HOOD_LIGHTS.map((x) => (
        <ellipse cx={x} cy={HOOD_BOTTOM} rx="18" ry="5" fill={P.spotLens} />
      ))}
      <Spot spot={LINH_SPOT} />

      <line x1="1110" y1="150" x2="1490" y2="150" stroke={C.slate} stroke-width="6" stroke-linecap="round" />
      <HangingTool x={1150} kind="ladle" />
      <HangingTool x={1240} kind="pan" delay={-1} />
      <HangingTool x={1340} kind="sieve" delay={-2} />
      <HangingTool x={1430} kind="ladle" delay={-0.5} />

      <rect x="1100" y="380" width="400" height="14" rx="5" fill={C.wood} />
      {[
        { x: 1142, w: 54 },
        { x: 1200, w: 36 },
        { x: 1261, w: 60 },
        { x: 1340, w: 70 },
        { x: 1435, w: 80 },
      ].map((s) => (
        <Shadow x={s.x} y={380} w={s.w} ry={4} />
      ))}
      <g>
        <rect x="1120" y="320" width="44" height="60" rx="8" fill={C.white} opacity="0.8" stroke={C.slate} stroke-width="3" />
        <rect x="1124" y="340" width="36" height="36" rx="6" fill={C.red} />
        <path d="M1186 380 V 320 C 1186 304 1194 296 1194 286 H 1206 C 1206 296 1214 304 1214 320 V 380 Z" fill={P.fishSauce} stroke={C.slate} stroke-width="3" />
        <rect x="1190" y="338" width="20" height="22" fill={C.cream} />
        <rect x="1236" y="330" width="50" height="50" rx="8" fill={C.white} opacity="0.8" stroke={C.slate} stroke-width="3" />
        <path d="M1261 346 l 4 8 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1 Z" fill={C.woodDark} />
        {[0, 1, 2].map((i) => (
          <path d={`M1310 ${376 - i * 14} C 1312 ${386 - i * 14} 1368 ${386 - i * 14} 1370 ${376 - i * 14} Z`} fill={C.cream} stroke={C.slate} stroke-width="3" />
        ))}
        <rect x="1400" y="300" width="70" height="80" rx="12" fill={P.riceJar} stroke={C.slate} stroke-width="3" />
        <text x="1435" y="346" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="16" fill={C.slate}>
          GẠO
        </text>
      </g>

      <g opacity={range(props.u, -LINH_FADE[1], -LINH_FADE[0])}>
        <Linh x={LINH_AT.x} y={LINH_AT.y} pose="cook" />
      </g>

      <g transform="translate(800 652)">
        <Shadow y={2} w={172} ry={5} />
        <ellipse cx="0" cy="0" rx="74" ry="11" fill={C.slate} />
        {flames.map((f) => (
          <g transform={`translate(${f.x} -2) scale(${f.s})`}>
            <path class="flicker" d="M0 0 C -14 -16 -6 -34 0 -46 C 6 -34 14 -16 0 0 Z" fill={P[f.fill]} />
          </g>
        ))}
      </g>
      <g transform={`translate(${SHOULDER.x} ${SHOULDER.y})`}>
        <g class="wok-swing">
          <g transform={`translate(${-SHOULDER.x} ${-SHOULDER.y})`}>
            <g transform="translate(1000 572)">
              <g class="wok-tilt">
                <g transform="translate(-1000 -594)">
                  <g transform="translate(800 600)">
                    {veg.map((v) => (
                      <circle
                        class="toss"
                        style={{ '--delay': `${v.delay}s`, '--lift': `${-v.lift}px` }}
                        cx={v.x}
                        cy={v.y}
                        r={v.r}
                        fill={C[v.fill]}
                      />
                    ))}
                  </g>
                  <path d="M676 598 C 690 664 910 664 924 598 Z" fill={P.wok} stroke={P.wokEdge} stroke-width="4" />
                  <path d="M690 606 C 720 640 800 646 850 636" stroke={C.white} stroke-width="5" opacity="0.12" fill="none" stroke-linecap="round" />
                  <path d="M922 604 L 1000 594" stroke={P.wokEdge} stroke-width="10" stroke-linecap="round" />
                </g>
              </g>
            </g>
          </g>
        </g>
      </g>
      <Steam x={800} y={538} s={1.3} />

      <rect x="-200" y={COUNTER_TOP} width="2000" height="32" fill={C.wood} stroke={C.woodDark} stroke-width="3" />
      <rect x="-400" y="682" width="2400" height="2000" fill={C.sage} />
      {[-120, 220, 560, 900, 1240].map((x) => (
        <g>
          <rect x={x} y="710" width="300" height="200" rx="12" fill="none" stroke={P.cabinetLine} stroke-width="5" />
          <rect x={x + 130} y="726" width="40" height="10" rx="5" fill={C.woodDark} />
        </g>
      ))}

      <Pho x={1320} y={652} />
      <Shadow x={580} y={652} w={176} ry={5} />
      <rect x="500" y="638" width="160" height="14" rx="7" fill={C.woodDark} />
      <BanhMi x={580} y={626} s={0.4} angle={-7} />
      <g transform="translate(-1060 0)">
        <Shadow x={1308} y={650} w={50} ry={4} />
        <Shadow x={1360} y={650} w={46} ry={4} />
        <path d="M1290 650 V 590 C 1290 580 1296 572 1300 566 H 1316 C 1320 572 1326 580 1326 590 V 650 Z" fill={C.red} stroke={C.slate} stroke-width="3" />
        <rect x="1300" y="552" width="16" height="16" rx="3" fill={C.leaf} />
        <path d="M1344 650 V 596 C 1344 586 1350 580 1354 576 H 1366 C 1370 580 1376 586 1376 596 V 650 Z" fill={C.coffee} stroke={C.slate} stroke-width="3" />
        <rect x="1348" y="606" width="24" height="20" fill={C.cream} />
      </g>

      <PottedPlant x={1480} y={920} s={1.7} delay={-1} />

      <SkyToggle x={WINDOW_SKY.x} y={WINDOW_SKY.y} r={56} />
    </g>
  )
}

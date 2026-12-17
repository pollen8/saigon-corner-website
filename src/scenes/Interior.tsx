import { createSignal, onSettled, Show } from 'solid-js'
import type { ArtProps, Box } from '../journey/types'
import { clamp, lerp, range, smooth } from '../journey/math'
import { reducedMotion } from '../journey/motion'
import { C, lit, palette } from './palette'
import { Baguette, BanhMi, createVisibleSpan, PottedPlant, Shadow, Steam, star } from './parts'

const P = palette({
  mustard: '#EBBC45',
  shopfront: '#2E5A48',
  chair: '#2B3034',
  chairShine: '#4A5157',
  plankTan: '#B98A5A',
  plankBrown: '#A87648',
  plankLight: '#CDA06E',
  plankDark: '#9C6B40',
  plankHoney: '#C29263',
  plankMid: '#AD7C4C',
  plankLine: '#7A4E2E',
  plankNail: '#6A4329',
  rattanShade: lit('#EDB65E'),
  rattanEdge: lit('#A9692C'),
  rattanRim: lit('#FFF1C2'),
  rattanWeave: lit('#B9772F'),
  lampGlow: lit('#FFE7A6'),
  lampBeam: lit('#FFD27A'),
  napkinEdge: '#CFC9BC',
  napkinCup: '#B9C2C6',
  tabletop: '#D9A866',
  shutter: '#2F6B45',
  shutterSlat: '#22553A',
  displayGlass: '#DDEFF2',
  glassTop: ['#CFE7E9', '#16224A'],
  glassBottom: ['#E7F1E4', '#2A3A68'],
  wire: '#5F6B62',
  bulb: lit('#FFE9A6'),
  star: lit('#FFF1C2'),
  starEdge: lit('#E9C46A'),
  signEdge: '#1D2124',
  openSign: lit('#FF6A55'),
  sill: '#3A3F3C',
  sillSlat: '#2C302E',
  doorFrame: '#6B4A33',
  doorFrameSlat: '#4E3423',
  doorShade: '#8E1A14',
  doorGlass: '#9CC3D6',
  doorHandle: '#D9DEE0',
  ceiling: '#F8F4EC',
  cornice: '#E6DDCB',
  spotlight: lit('#FFFBEA'),
  spotlightRim: '#D9D2C2',
  trayRail: '#8E979C',
  tray: '#C9CED1',
  trayHole: '#9CA5AA',
  coffeeDark: '#3E2416',
  milk: '#F0DDB5',
  milkLight: '#F7EBCF',
  tile: '#EEECE7',
  tileLine: '#A3ABAF',
  tileDot: '#7C878D',
  tileGrout: '#D6D7D3',
  skirting: '#B8B4AA',
  tumbler: '#EEF7F8',
  dog: '#D9A066',
  dogDark: '#8C5A33',
  dogLight: '#F7E6C4',
  dogTongue: '#E86A6A',
  drip: '#7A4424',
  filter: '#DCE2E4',
  filterRim: '#C3CBCF',
  filterLine: '#B5BEC2',
})

/** Inside of the glass, which the coffee fills */
export const COFFEE = { x: 754, y: 584, w: 92, h: 98 }
/** Share of the glass already filled when you arrive */
const FILL_START = 0.42
/**
 * Depth of condensed milk under the coffee. A fresh glass starts here rather
 * than empty, as a shallower liquid is thinner than the portal's rounded
 * corners and the next scene would show above it.
 */
const MILK = 0.37
/** Seconds to drip from FILL_START to full; a fresh glass rises at the same rate */
const FILL_SECONDS = 24
const RISE = (1 - FILL_START) / FILL_SECONDS

/**
 * Share of the glass filled. It rises on a clock while the scene is framed,
 * resets once you are back outside, and jumps to full as the camera leaves so
 * returning finds the glass you left.
 */
const [level, setLevel] = createSignal(FILL_START)

/** Back to just the milk so the drip starts again */
const pourFresh = () => setLevel(MILK)

function createBrew(u: () => number) {
  onSettled(() => {
    let last = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      const dt = clamp((now - last) / 1000, 0, 0.05)
      last = now
      const v = u()
      if (reducedMotion() || v >= 0.2) setLevel(1)
      else if (v <= -1) setLevel(FILL_START)
      else setLevel((l) => Math.min(1, l + dt * RISE))
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  })
}

/** The coffee in the glass. It tops up before the zoom so the dive lands in a full glass. */
export function coffeeBox(u: number): Box {
  const fill = lerp(level(), 1, smooth(range(u, 0, 0.2)))
  const h = COFFEE.h * fill
  return { x: COFFEE.x, y: COFFEE.y + COFFEE.h - h, w: COFFEE.w, h }
}

export function CoffeeLiquid(props: ArtProps) {
  const box = () => coffeeBox(props.u)
  return (
    <rect
      x={box().x}
      y={box().y}
      width={box().w}
      height={box().h}
      clip-path="url(#coffee-glass)"
      fill="url(#coffee-liquid)"
    />
  )
}

const FLOOR_Y = 700
const CEILING_Y = 150
const WINDOW = { x: 880, y: 172, w: 500, h: 438 }

const spotlights = [180, 560, 1040, 1350]
const trayHangers = [-100, 260, 620, 980, 1340, 1700]
const bulbs = Array.from({ length: 14 }, (_, i) => -200 + i * 150)
const planks: (keyof typeof P)[] = ['plankTan', 'plankBrown', 'plankLight', 'plankDark', 'plankHoney', 'plankMid']

/** Strands of star lights hanging in the shopfront window */
const strands = [
  { x: 912, len: 150 },
  { x: 962, len: 250 },
  { x: 1012, len: 190 },
  { x: 1064, len: 300 },
  { x: 1116, len: 170 },
  { x: 1168, len: 270 },
  { x: 1220, len: 210 },
  { x: 1272, len: 120 },
  { x: 1340, len: 240 },
]

type Lamp = { x: number; y: number; w: number; h: number; delay?: number; lands: number }
/** Pendant lamps, by the bottom rim of the shade; `lands` is the surface their light falls on at night */
const lamps: Lamp[] = [
  { x: 470, y: 230, w: 84, h: 96, lands: 468 },
  { x: 1060, y: 250, w: 60, h: 70, delay: -1.3, lands: 562 },
  { x: 1250, y: 210, w: 92, h: 104, delay: -2.4, lands: 562 },
]
const coffeeLamp: Lamp = { x: 800, y: 360, w: 64, h: 74, delay: -0.7, lands: 690 }

/** On screens too narrow to show any of the other lamps, a lamp hangs over the coffee instead */
function createCoffeeLamp() {
  const visible = createVisibleSpan()
  return () => lamps.every((l) => l.x < visible().left || l.x > visible().right)
}
function lampShade({ x, y, w, h }: Lamp) {
  const top = w * 0.28
  return (
    `M${x - top / 2} ${y - h} H ${x + top / 2} ` +
    `C ${x + w * 0.42} ${y - h * 0.62} ${x + w / 2} ${y - h * 0.25} ${x + w / 2} ${y} ` +
    `H ${x - w / 2} C ${x - w / 2} ${y - h * 0.25} ${x - w * 0.42} ${y - h * 0.62} ${x - top / 2} ${y - h} Z`
  )
}

function RattanLamp(props: Lamp) {
  const shape = () => lampShade(props)
  return (
    <g>
      <ellipse
        class="glow"
        style={{ '--delay': `${props.delay ?? 0}s` }}
        cx={props.x}
        cy={props.y + 20}
        rx={props.w * 1.9}
        ry={props.w * 1.4}
        fill="url(#lamp-glow)"
      />
      <line x1={props.x} y1="-10" x2={props.x} y2={props.y - props.h} stroke={C.slate} stroke-width="3" />
      <path d={shape()} fill={P.rattanShade} />
      <path d={shape()} fill="url(#rattan)" />
      <path d={shape()} fill="none" stroke={P.rattanEdge} stroke-width="3" />
      <ellipse cx={props.x} cy={props.y} rx={props.w / 2} ry={props.w * 0.09} fill={P.rattanRim} stroke={P.rattanEdge} stroke-width="3" />
    </g>
  )
}

/** Black metal café chair, drawn front-on with its feet at the origin */
function TolixChair(props: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${props.x} ${props.y}) scale(${props.s})`} fill={P.chair} stroke={P.chair}>
      <Shadow w={104} />
      <path d="M-42 0 L -32 -112 M 42 0 L 32 -112 M -24 0 L -22 -108 M 24 0 L 22 -108" stroke-width="7" stroke-linecap="round" fill="none" />
      <path d="M-37 -42 H 37" stroke-width="4" fill="none" />
      <path d="M-26 -118 L -24 -150 M 26 -118 L 24 -150" stroke-width="6" fill="none" />
      <path
        fill-rule="evenodd"
        stroke="none"
        d="M-28 -150 L -32 -192 Q -32 -212 0 -212 Q 32 -212 32 -192 L 28 -150 Z M -16 -198 H 16 Q 21 -198 21 -192 Q 21 -186 16 -186 H -16 Q -21 -186 -21 -192 Q -21 -198 -16 -198 Z"
      />
      <path d="M-12 -176 V -158 M 0 -176 V -158 M 12 -176 V -158" stroke={P.chairShine} stroke-width="3" stroke-linecap="round" fill="none" />
      <rect x="-44" y="-124" width="88" height="14" rx="5" stroke="none" />
      <path d="M-24 -206 Q 0 -210 24 -206" stroke={P.chairShine} stroke-width="3" fill="none" stroke-linecap="round" />
    </g>
  )
}

/** Paper napkins standing in a steel cup */
function NapkinCup(props: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${props.x} ${props.y}) scale(${props.s})`}>
      <Shadow w={38} />
      <path d="M-10 -26 L -16 -54 L -4 -30 L 0 -58 L 6 -30 L 16 -52 L 12 -26 Z" fill={C.white} stroke={P.napkinEdge} stroke-width="2" />
      <path d="M-14 0 L -16 -28 H 16 L 14 0 Z" fill={P.napkinCup} stroke={C.slate} stroke-width="2.5" />
      <path d="M-10 -24 V -4" stroke={C.white} stroke-width="3" opacity="0.6" />
    </g>
  )
}

function CafeTable(props: { x: number; s: number }) {
  const s = () => props.s
  return (
    <g>
      <Shadow x={props.x} y={FLOOR_Y} w={110 * s()} />
      <rect x={props.x - 6 * s()} y={FLOOR_Y - 150 * s()} width={12 * s()} height={150 * s()} fill={P.chair} />
      <rect x={props.x - 40 * s()} y={FLOOR_Y - 8 * s()} width={80 * s()} height={8 * s()} rx={4 * s()} fill={P.chair} />
      <rect
        x={props.x - 125 * s()}
        y={FLOOR_Y - 162 * s()}
        width={250 * s()}
        height={14 * s()}
        rx={3 * s()}
        fill={P.tabletop}
        stroke={C.woodDark}
        stroke-width="2.5"
      />
      <NapkinCup x={props.x} y={FLOOR_Y - 162 * s()} s={s()} />
      <TolixChair x={props.x - 82 * s()} y={FLOOR_Y + 10 * s()} s={s()} />
      <TolixChair x={props.x + 82 * s()} y={FLOOR_Y + 10 * s()} s={s()} />
    </g>
  )
}

function Shutters(props: { x: number; y: number }) {
  return (
    <g transform={`translate(${props.x} ${props.y})`}>
      {[0, 82].map((dx) => (
        <g>
          <rect x={dx} y="0" width="76" height="200" rx="4" fill={P.shutter} stroke={C.slate} stroke-width="4" />
          {Array.from({ length: 13 }, (_, i) => (
            <path d={`M${dx + 10} ${18 + i * 13} H ${dx + 66}`} stroke={P.shutterSlat} stroke-width="4" stroke-linecap="round" />
          ))}
        </g>
      ))}
      <rect x="-12" y="-14" width="182" height="14" rx="5" fill={C.wood} />
    </g>
  )
}

function Counter() {
  return (
    <g>
      {planks.map((plank, r) => {
        const y = 484 + r * 36
        return (
          <g>
            <rect x="-200" y={y} width="900" height="36" fill={P[plank]} />
            {[0, 1, 2, 3]
              .map((k) => -120 + ((r * 137) % 230) + k * 250)
              .filter((x) => x < 680)
              .map((x) => (
                <g>
                  <path d={`M${x} ${y} V ${y + 36}`} stroke={P.plankLine} stroke-width="3" />
                  <circle cx={x - 9} cy={y + 18} r="2.5" fill={P.plankNail} />
                  <circle cx={x + 9} cy={y + 18} r="2.5" fill={P.plankNail} />
                </g>
              ))}
            <path d={`M-200 ${y} H 700`} stroke={P.plankLine} stroke-width="2" opacity="0.5" />
          </g>
        )
      })}
      <path d="M700 470 V 700" stroke={P.plankLine} stroke-width="5" />
      <rect x="-220" y="468" width="934" height="18" rx="4" fill={C.woodDark} />

      {/* glass display case */}
      <Shadow x={405} y={470} w={510} ry={6} />
      <rect x="160" y="456" width="490" height="14" rx="3" fill={C.slate} />
      <rect x="166" y="380" width="478" height="78" rx="6" fill={P.displayGlass} opacity="0.7" stroke={C.slate} stroke-width="4" />
      <path d="M170 420 H 640" stroke={C.slate} stroke-width="3" opacity="0.6" />
      {[237, 349, 461, 573].map((x, i) => (
        <Baguette x={x} y={448} s={0.52} angle={i % 2 ? 4 : -3} />
      ))}
      {[230, 330, 430, 530].map((x) => (
        <circle cx={x} cy="408" r="9" fill={C.leafLight} stroke={C.leafDark} stroke-width="2" />
      ))}
      <path d="M200 454 L 236 384 M 420 454 L 456 384" stroke={C.white} stroke-width="8" opacity="0.4" stroke-linecap="round" />

      <PottedPlant x={680} y={470} s={0.5} pot={C.dustyBlue} rim={C.slateSoft} delay={-0.8} />
    </g>
  )
}

function Shopfront() {
  const { x, y, w, h } = WINDOW
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="url(#int-glass)" />
      <path d={`M${x + 60} ${y + h} L ${x + 180} ${y} M ${x + 120} ${y + h} L ${x + 220} ${y} M ${x + 330} ${y + h} L ${x + 440} ${y}`} stroke={C.white} stroke-width="14" opacity="0.25" />
      {strands.map((st, i) => (
        <g>
          <path d={`M${st.x} ${y} V ${y + st.len}`} stroke={P.wire} stroke-width="1.5" />
          {Array.from({ length: Math.floor(st.len / 44) }, (_, j) => (
            <circle class="glow" style={{ '--delay': `${-(i * 0.7 + j * 0.4)}s` }} cx={st.x} cy={y + 24 + j * 44} r="3" fill={P.bulb} />
          ))}
          <path class="glow" style={{ '--delay': `${-i * 0.9}s` }} d={star(st.x, y + st.len + 12, 13)} fill={P.star} stroke={P.starEdge} stroke-width="2" />
        </g>
      ))}
      <path d={`M1292 ${y} L 1300 296 M 1352 ${y} L 1344 296`} stroke={P.wire} stroke-width="2" />
      <rect x="1282" y="296" width="80" height="34" rx="6" fill={P.chair} stroke={P.signEdge} stroke-width="3" />
      <text x="1322" y="320" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="19" fill={P.openSign}>
        OPEN
      </text>
      <path
        d={`M${x} ${y} h ${w} v ${h} h ${-w} Z M ${x + 125} ${y} V ${y + h} M ${x + 250} ${y} V ${y + h} M ${x + 375} ${y} V ${y + h} M ${x} ${y + 84} H ${x + w}`}
        fill="none"
        stroke={P.shopfront}
        stroke-width="10"
        stroke-linejoin="round"
      />
      <rect x={x - 10} y={y + h} width={w + 20} height={FLOOR_Y - y - h} fill={P.sill} />
      {Array.from({ length: 21 }, (_, i) => (
        <path d={`M${x + 4 + i * 24.6} ${y + h + 6} V ${FLOOR_Y}`} stroke={P.sillSlat} stroke-width="5" />
      ))}
    </g>
  )
}

function RedDoor() {
  return (
    <g>
      <rect x="1392" y="150" width="54" height={FLOOR_Y - 150} fill={P.doorFrame} />
      {Array.from({ length: 6 }, (_, i) => (
        <path d={`M${1398 + i * 9} 150 V ${FLOOR_Y}`} stroke={P.doorFrameSlat} stroke-width="3.5" />
      ))}
      <rect x="1446" y="176" width="190" height={FLOOR_Y - 176} fill={P.doorShade} />
      <rect x="1456" y="186" width="170" height={FLOOR_Y - 186} rx="4" fill={C.red} stroke={C.slate} stroke-width="4" />
      <rect x="1476" y="206" width="130" height="200" rx="6" fill={P.doorGlass} opacity="0.6" stroke={C.slate} stroke-width="3" />
      <rect x="1476" y="434" width="130" height="230" rx="6" fill="none" stroke={C.redDeep} stroke-width="4" />
      <rect x="1466" y="420" width="8" height="40" rx="4" fill={P.doorHandle} stroke={C.slate} stroke-width="2" />
    </g>
  )
}

function Ceiling() {
  return (
    <g>
      <rect x="-400" y="-1200" width="2400" height={1200 + CEILING_Y} fill={P.ceiling} />
      <rect x="-400" y={CEILING_Y - 6} width="2400" height="10" fill={P.cornice} />
      {spotlights.map((x) => (
        <g>
          <ellipse cx={x} cy={CEILING_Y - 30} rx="36" ry="14" fill={C.lamplight} opacity="0.5" />
          <ellipse cx={x} cy={CEILING_Y - 30} rx="9" ry="4" fill={P.spotlight} stroke={P.spotlightRim} stroke-width="2" />
        </g>
      ))}
      {trayHangers.map((x) => (
        <path d={`M${x} -20 V 40`} stroke={P.trayRail} stroke-width="4" />
      ))}
      <rect x="-300" y="40" width="2200" height="34" fill={P.tray} stroke={P.trayRail} stroke-width="3" />
      <rect x="-300" y="46" width="2200" height="22" fill="url(#tray-holes)" />
      <path
        d={`M-200 80 ${bulbs.map((x) => `Q ${x + 75} 108 ${x + 150} 80`).join(' ')}`}
        stroke={P.wire}
        stroke-width="2"
        fill="none"
      />
      {bulbs.map((x, i) => (
        <circle class="glow" style={{ '--delay': `${-i * 0.55}s` }} cx={x + 75} cy="96" r="4.5" fill={P.bulb} />
      ))}
    </g>
  )
}

export function Interior(props: ArtProps) {
  createBrew(() => props.u)
  const showCoffeeLamp = createCoffeeLamp()

  return (
    <g>
      <defs>
        <clipPath id="coffee-glass">
          <rect x={COFFEE.x} y={COFFEE.y} width={COFFEE.w} height={COFFEE.h} rx="10" />
        </clipPath>
        <linearGradient id="coffee-liquid" gradientUnits="userSpaceOnUse" x1="0" y1={COFFEE.y} x2="0" y2={COFFEE.y + COFFEE.h}>
          <stop offset="0" stop-color={P.coffeeDark} />
          <stop offset={0.97 - MILK} stop-color={C.coffee} />
          <stop offset={1 - MILK} stop-color={P.milk} />
          <stop offset="1" stop-color={P.milkLight} />
        </linearGradient>
        <radialGradient id="lamp-glow">
          <stop offset="0" stop-color={P.lampGlow} stop-opacity="0.85" />
          <stop offset="1" stop-color={P.lampGlow} stop-opacity="0" />
        </radialGradient>
        <linearGradient id="int-glass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color={P.glassTop} />
          <stop offset="1" stop-color={P.glassBottom} />
        </linearGradient>
        <pattern id="rattan" width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M0 0 L 10 10 M 10 0 L 0 10" stroke={P.rattanWeave} stroke-width="1.6" opacity="0.75" />
        </pattern>
        <pattern id="tray-holes" width="16" height="11" patternUnits="userSpaceOnUse">
          <rect x="3" y="2" width="9" height="6" rx="2" fill={P.trayHole} />
        </pattern>
        <pattern id="floor-tiles" width="120" height="120" patternUnits="userSpaceOnUse" patternTransform="scale(0.55)">
          <rect width="120" height="120" fill={P.tile} />
          <g fill="none" stroke={P.tileLine} stroke-width="3">
            <circle cx="30" cy="30" r="14" />
            <path d="M30 6 V 54 M 6 30 H 54" />
            <circle cx="90" cy="90" r="14" />
            <path d="M90 66 V 114 M 66 90 H 114" />
            <path d="M90 10 L 110 30 L 90 50 L 70 30 Z M 30 70 L 50 90 L 30 110 L 10 90 Z" />
          </g>
          <g fill={P.tileDot}>
            <circle cx="30" cy="30" r="5" />
            <circle cx="90" cy="90" r="5" />
            <circle cx="90" cy="30" r="6" />
            <circle cx="30" cy="90" r="6" />
          </g>
          <path d="M0 0 H 120 V 120 M 60 0 V 120 M 0 60 H 120" stroke={P.tileGrout} stroke-width="3" fill="none" />
        </pattern>
      </defs>

      <rect x="-400" y={CEILING_Y} width="2400" height={FLOOR_Y - CEILING_Y} fill={P.mustard} />
      <rect x="-400" y={FLOOR_Y} width="2400" height="2000" fill="url(#floor-tiles)" />
      <rect x="-400" y={FLOOR_Y} width="2400" height="10" fill={P.skirting} opacity="0.6" />

      <Shopfront />
      <RedDoor />
      <Ceiling />

      <Shutters x={500} y={196} />
      <g>
        <rect x="710" y="204" width="140" height="108" rx="4" fill={C.wood} stroke={C.woodDark} stroke-width="4" />
        <rect x="722" y="216" width="116" height="84" fill={C.cream} />
        <svg x="726" y="224" width="108" height="68" viewBox="22 118 356 164">
          <image href="/logo.png" width="400" height="400" />
        </svg>
      </g>

      <CafeTable x={1000} s={0.85} />
      <CafeTable x={1260} s={0.85} />

      <Shadow x={250} y={702} w={1000} />
      <Counter />

      {lamps.map((l) => (
        <RattanLamp {...l} />
      ))}
      <Show when={showCoffeeLamp()}>
        <RattanLamp {...coffeeLamp} />
      </Show>

      {/* table */}
      <rect x="380" y="708" width="24" height="220" fill={C.woodDark} />
      <rect x="1196" y="708" width="24" height="220" fill={C.woodDark} />
      <rect x="320" y="706" width="960" height="16" fill={C.woodDark} />
      <rect x="300" y="686" width="1000" height="26" rx="13" fill={P.tabletop} stroke={C.woodDark} stroke-width="3" />

      <PottedPlant x={560} y={690} s={0.55} pot={C.cream} rim={C.creamDeep} delay={-1} />
      <NapkinCup x={650} y={690} s={1.3} />

      <g>
        <BanhMi x={1050} y={672} s={0.56} angle={-8} served />
      </g>

      {/* the coffee */}
      <Shadow x={800} y={695} w={184} />
      <ellipse cx="800" cy="690" rx="80" ry="12" fill={C.cream} stroke={C.slate} stroke-width="3" />
      <rect x="748" y="572" width="104" height="116" rx="12" fill={P.tumbler} />
      <CoffeeLiquid u={props.u} />
    </g>
  )
}

/** Sitting pup, origin between its paws on the floor. Hovering shows a speech bubble. */
function Dog(props: { x: number; y: number; s?: number }) {
  return (
    <g class="dog" transform={`translate(${props.x} ${props.y}) scale(${props.s ?? 1})`}>
      <Shadow w={96} />
      <g transform="translate(24 -16)">
        <g class="wag">
          <path d="M0 0 C 14 -2 26 -16 20 -36" stroke={C.slate} stroke-width="14" stroke-linecap="round" fill="none" />
          <path d="M0 0 C 14 -2 26 -16 20 -36" stroke={P.dog} stroke-width="8" stroke-linecap="round" fill="none" />
        </g>
      </g>

      <g class="breathe">
        <ellipse cx="-26" cy="-9" rx="15" ry="10" fill={P.dog} stroke={C.slate} stroke-width="3" />
        <ellipse cx="26" cy="-9" rx="15" ry="10" fill={P.dog} stroke={C.slate} stroke-width="3" />
        <path d="M-30 0 C -36 -30 -26 -62 0 -64 C 26 -62 36 -30 30 0 Z" fill={P.dog} stroke={C.slate} stroke-width="3" />
        <path d="M-13 -6 C -17 -28 -10 -50 0 -52 C 10 -50 17 -28 13 -6 Z" fill={P.dogLight} />
        <rect x="-17" y="-34" width="12" height="34" rx="6" fill={P.dog} stroke={C.slate} stroke-width="3" />
        <rect x="5" y="-34" width="12" height="34" rx="6" fill={P.dog} stroke={C.slate} stroke-width="3" />
        <ellipse cx="-11" cy="-3" rx="9" ry="5" fill={P.dogLight} stroke={C.slate} stroke-width="2.5" />
        <ellipse cx="11" cy="-3" rx="9" ry="5" fill={P.dogLight} stroke={C.slate} stroke-width="2.5" />
        <path d="M-21 -57 Q 0 -49 21 -57" stroke={C.red} stroke-width="6" stroke-linecap="round" fill="none" />
        <circle cx="0" cy="-51" r="4.5" fill={C.yellow} stroke={C.slate} stroke-width="1.5" />

        <g class="dog__head">
          <ellipse cx="0" cy="-86" rx="28" ry="25" fill={P.dog} stroke={C.slate} stroke-width="3" />
          <path d="M-20 -104 C -38 -106 -46 -82 -38 -66 C -32 -60 -24 -68 -21 -80 Z" fill={P.dogDark} stroke={C.slate} stroke-width="3" stroke-linejoin="round" />
          <path d="M20 -104 C 38 -106 46 -82 38 -66 C 32 -60 24 -68 21 -80 Z" fill={P.dogDark} stroke={C.slate} stroke-width="3" stroke-linejoin="round" />
          <ellipse cx="0" cy="-76" rx="15" ry="11" fill={P.dogLight} />
          <path d="M-3 -72 Q 0 -63 3 -72 Z" fill={P.dogTongue} />
          <path d="M-7 -73 Q -3.5 -69 0 -73 Q 3.5 -69 7 -73" stroke={C.slate} stroke-width="2" stroke-linecap="round" fill="none" />
          <ellipse cx="0" cy="-81" rx="5" ry="3.5" fill={C.slate} />
          <g class="blink">
            <circle cx="-11" cy="-92" r="3.5" fill={C.slate} />
            <circle cx="11" cy="-92" r="3.5" fill={C.slate} />
          </g>
          <circle cx="-18" cy="-79" r="4" fill={C.blush} opacity="0.6" />
          <circle cx="18" cy="-79" r="4" fill={C.blush} opacity="0.6" />
        </g>
      </g>

      <rect x="-52" y="-112" width="104" height="118" fill="transparent" />
      <g class="dog__bubble">
        <path
          d="M-47 -158 H 47 A 17 17 0 0 1 47 -124 H 8 L -2 -112 L -6 -124 H -47 A 17 17 0 0 1 -47 -158 Z"
          fill={C.cream}
          stroke={C.slate}
          stroke-width="3"
          stroke-linejoin="round"
        />
        <text x="0" y="-135" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="16" fill={C.slate}>
          Dogs welcome!
        </text>
      </g>
    </g>
  )
}

/** Night only: cones of lamplight and the pools they leave on the counter and tables */
export function InteriorGlow(_props: ArtProps) {
  const showCoffeeLamp = createCoffeeLamp()
  return (
    <g style={{ 'mix-blend-mode': 'screen' }}>
      <defs>
        <linearGradient id="int-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color={P.lampBeam} stop-opacity="0.55" />
          <stop offset="1" stop-color={P.lampBeam} stop-opacity="0.12" />
        </linearGradient>
        <radialGradient id="int-pool">
          <stop offset="0" stop-color={P.lampBeam} stop-opacity="0.7" />
          <stop offset="1" stop-color={P.lampBeam} stop-opacity="0" />
        </radialGradient>
      </defs>
      {lamps.map((l) => (
        <LampLight {...l} />
      ))}
      <Show when={showCoffeeLamp()}>
        <LampLight {...coffeeLamp} />
      </Show>
    </g>
  )
}

function LampLight(l: Lamp) {
  return (
    <g class="glow" style={{ '--delay': `${l.delay ?? 0}s` }}>
      <path
        d={`M${l.x - l.w * 0.45} ${l.y} H ${l.x + l.w * 0.45} L ${l.x + l.w * 1.6} ${l.lands} H ${l.x - l.w * 1.6} Z`}
        fill="url(#int-beam)"
      />
      <ellipse cx={l.x} cy={l.lands} rx={l.w * 2} ry={l.w * 0.35} fill="url(#int-pool)" />
    </g>
  )
}

export function InteriorFront(props: ArtProps) {
  const lift = () => smooth(range(props.u, 0, 0.3))
  const fall = () => `${coffeeBox(props.u).y - 578}px`

  return (
    <g>
      <Dog x={1300} y={862} s={1.1} />
      <rect x="748" y="572" width="104" height="116" rx="12" fill="none" stroke={C.slate} stroke-width="4" />
      <rect x="760" y="594" width="8" height="76" rx="4" fill={C.white} opacity={0.7 * (1 - range(props.u, 0.2, 0.45))} />

      <g transform={`translate(0 ${-300 * lift()})`} opacity={1 - range(props.u, 0.12, 0.3)}>
        {['0s', '-1.4s'].map((d) => (
          <g class="drip" style={{ '--delay': d, '--fall': fall() }}>
            <path d="M800 568 C 802 573 805.5 577 805.5 581 A 5.5 5.5 0 0 1 794.5 581 C 794.5 577 798 573 800 568 Z" fill={P.drip} />
            <ellipse cx="798" cy="580" rx="1.4" ry="2.2" fill={C.white} opacity="0.55" />
          </g>
        ))}
        <ellipse cx="800" cy="568" rx="66" ry="10" fill={P.filterRim} stroke={C.slate} stroke-width="3" />
        <rect x="768" y="492" width="64" height="74" rx="6" fill={P.filter} stroke={C.slate} stroke-width="3" />
        <path d="M770 512 H 830 M 770 534 H 830" stroke={P.filterLine} stroke-width="3" />
        <path d="M776 500 V 558" stroke={C.white} stroke-width="5" opacity="0.6" stroke-linecap="round" />
        <ellipse cx="800" cy="490" rx="40" ry="8" fill={P.filterRim} stroke={C.slate} stroke-width="3" />
        <rect x="792" y="472" width="16" height="14" rx="4" fill={C.slate} />
        <Steam x={800} y={462} s={0.6} />
      </g>

      <rect
        class="coffee-hit"
        x="740"
        y="466"
        width="120"
        height="226"
        fill="transparent"
        onClick={pourFresh}
      />
    </g>
  )
}

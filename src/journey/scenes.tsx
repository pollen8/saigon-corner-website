import { range } from './math'
import type { SceneDef } from './types'
import { DOOR, Exterior, ExteriorFront, ExteriorGlow } from '../scenes/Exterior'
import { C, lit, palette } from '../scenes/palette'
import { COFFEE, CoffeeLiquid, coffeeBox, Interior, InteriorFront, InteriorGlow } from '../scenes/Interior'
import { COOKING, Kitchen, KitchenGlow } from '../scenes/Kitchen'
import { Plantation, PlantationFront, PlantationGlow, VAN_WINDOW, VAN_Y, vanBob, vanX } from '../scenes/Plantation'
import { LINH, SNAP_FOCUS, SNAP_HOLD, Street, StreetGlow } from '../scenes/Street'

const P = palette({
  doorLight: lit('#FFE3A3'),
})

const VIEW = { w: 1600, h: 900 }
/** Headroom so rounded portal corners still clear the screen corners */
const COVER = 1.15
const coverZoom = (w: number, h: number) => Math.max(VIEW.w / w, VIEW.h / h) * COVER

const vanWindow = (u: number) => ({
  x: vanX(0) + VAN_WINDOW.x,
  y: VAN_Y + VAN_WINDOW.y + vanBob(u),
})

export const scenes: SceneDef[] = [
  {
    id: 'exterior',
    nav: 'Welcome',
    Art: Exterior,
    Front: ExteriorFront,
    Glow: ExteriorGlow,
    transition: {
      kind: 'zoom',
      zoom: coverZoom(DOOR.w, DOOR.h),
      delay: 0.22,
      portal: () => DOOR,
      Tint: (p) => (
        <rect
          x={DOOR.x}
          y={DOOR.y}
          width={DOOR.w}
          height={DOOR.h}
          fill={P.doorLight}
          opacity={0.75 * (1 - range(p.u, 0.25, 0.6))}
        />
      ),
    },
    copy: {
      eyebrow: 'Xin chào!',
      title: 'Pull up a stool',
      body: 'Fresh Vietnamese street food on a corner in Stroud. Bánh mì, phở and big handfuls of herbs, made by hand every day.',
    },
  },
  {
    id: 'interior',
    nav: 'Inside',
    Art: Interior,
    Front: InteriorFront,
    Glow: InteriorGlow,
    raise: 110,
    transition: {
      kind: 'zoom',
      zoom: coverZoom(COFFEE.w, COFFEE.h),
      delay: 0.25,
      portal: (u) => ({ ...coffeeBox(u), r: 10 }),
      Tint: (p) => (
        <g opacity={1 - range(p.u, 0.3, 0.7)}>
          <CoffeeLiquid u={p.u} />
        </g>
      ),
    },
    copy: {
      eyebrow: 'Come on in',
      title: 'Slow coffee, warm welcome',
      body: 'Start with a cà phê phin: dark coffee dripping slowly onto sweet condensed milk. Take a seat. There’s no rush here.',
      action: { label: 'See the drinks', opens: 'drinks' },
    },
  },
  {
    id: 'highlands',
    nav: 'Highlands',
    Art: Plantation,
    Front: PlantationFront,
    Glow: PlantationGlow,
    scroll: 1.2,
    transition: {
      kind: 'zoom',
      zoom: coverZoom(VAN_WINDOW.w, VAN_WINDOW.h),
      delay: 0.38,
      portal: (u) => ({ ...vanWindow(u), w: VAN_WINDOW.w, h: VAN_WINDOW.h, r: 10 }),
      Tint: (p) => (
        <g opacity={1 - range(p.u, 0.42, 0.75)}>
          <rect x={vanWindow(p.u).x} y={vanWindow(p.u).y} width={VAN_WINDOW.w} height={VAN_WINDOW.h} rx="10" fill={C.sky} />
          <path
            d={`M${vanWindow(p.u).x + 18} ${vanWindow(p.u).y + VAN_WINDOW.h - 6} l 18 ${12 - VAN_WINDOW.h}`}
            stroke={C.white}
            stroke-width="7"
            stroke-linecap="round"
            opacity="0.6"
          />
        </g>
      ),
    },
    copy: {
      eyebrow: 'Where it begins',
      title: 'Grown in the highlands',
      body: 'Our beans come from misty hillsides in Vietnam’s Central Highlands. They’re picked ripe by hand, roasted with care, then loaded up for the road to Saigon.',
    },
  },
  {
    id: 'saigon',
    nav: 'Saigon',
    Art: Street,
    Glow: StreetGlow,
    centre: LINH.x,
    hold: SNAP_HOLD,
    transition: { kind: 'snap', focus: SNAP_FOCUS },
    copy: {
      eyebrow: 'Meet Linh',
      title: 'Raised on Saigon street food',
      body: 'Linh’s parents have run a street food café in Ho Chi Minh City for thirty years. Growing up there, she learned that a stall is only as good as its freshest herbs. One snap of the fingers and…',
    },
  },
  {
    id: 'kitchen',
    nav: 'Kitchen',
    Art: Kitchen,
    Glow: KitchenGlow,
    centre: COOKING,
    copy: {
      eyebrow: 'Our kitchen',
      title: 'Fresh herbs, honest food',
      body: 'Crunchy pickles, fragrant broths, meat from local butchers and plenty for vegans. Eat in or take away.',
      action: { label: 'See the menu', opens: 'menu' },
    },
  },
]

import { createSignal, onSettled } from "solid-js";
import { HOLD_SETTLED } from "../journey/createCamera";
import { clamp, range } from "../journey/math";
import { reducedMotion } from "../journey/motion";
import type { ArtProps } from "../journey/types";
import { night } from "../theme";
import { C, lit, palette } from "./palette";
import { Bird, Linh, Moon, PottedPlant, Shadow, SkyToggle, Steam, Tree, Twinkle } from "./parts";

const P = palette({
  skyTop: ["#FFEFC6", "#16224A"],
  skyHorizon: ["#FFCF85", "#34457A"],
  sun: "#FFE08A",
  skyline: "#F4C47F",
  houseSalmon: "#F2B8A2",
  houseSalmonTrim: "#D9826B",
  houseMustard: "#F6D36B",
  houseMustardTrim: "#E0A93B",
  houseSeafoam: "#A9D8C8",
  houseSeafoamTrim: "#6FB39E",
  houseIvory: "#F5EEDF",
  houseIvoryTrim: "#CFC3A8",
  houseApricot: "#EBA27E",
  houseApricotTrim: "#C9714B",
  housePowder: "#C9DDF0",
  housePowderTrim: "#8FB2D3",
  housePink: "#F6C9D6",
  housePinkTrim: "#E39AB0",
  houseButter: "#FFE3A3",
  houseButterTrim: "#E8BE5E",
  housePistachio: "#B9D9B0",
  housePistachioTrim: "#83B377",
  windowLit: ["#CFEAF0", "#FFD98A"],
  shutter: "#AEB6BB",
  shutterLine: "#949DA3",
  shutterBase: "#7F888E",
  interior: "#5E4636",
  shopGlow: lit("#FFD98A"),
  shelf: "#8B6A4E",
  groceryBlue: ["#2E6FB0", "#3E92EA"],
  groceryHalo: lit("#5AAEFF"),
  pharmacyGreen: ["#2F9E5B", "#36C470"],
  pharmacyHalo: lit("#52E592"),
  numberPlate: "#2E6FB0",
  bloom: "#F27DB5",
  bloomDeep: "#E0559B",
  plasticBlue: "#5AA9D6",
  airCon: "#E6E9EB",
  airConGrille: "#9AA3A8",
  awning: "#C8553D",
  awningLine: "#A8412D",
  tankBand: "#A7B0B8",
  pole: "#9AA3A8",
  transformer: "#B9C1C6",
  transformerLine: "#8C96A0",
  cable: "#3D4A52",
  scooter: "#7CC6B4",
  scooterDark: "#4F9D8B",
  scooterLight: "#B4E4D8",
  chrome: "#D9DEE3",
  hub: "#8C96A0",
  exhaust: "#A7B0B8",
  saddleSeam: "#7C5440",
  rice: "#FBF7EC",
  riceGrain: "#D8CDB2",
  riceGrainPale: "#E6DCC6",
  pork: "#B5652F",
  porkLight: "#C4733A",
  porkChar: "#6E3B1C",
  porkGlaze: "#E7A266",
  yolk: "#FFC93C",
  yolkEdge: "#E0A21A",
  yolkRim: "#D98A1E",
  daikon: "#F4EFE2",
  sauce: "#F0A25B",
  stove: "#B7764E",
  pot: "#C9D0D3",
  road: "#EBD7B4",
  roadLine: "#DEC69C",
  kerb: "#DCC294",
  tailorRed: ["#DE1313", "#FF3B2E"],
  signText: lit("#FFF8EA"),
  tailorHalo: lit("#FF5A48"),
  tailorLight: lit("#FFA28C"),
  burstRay: ["#F0B429", "#FFE066"],
  burstText: ["#DE1313", "#FF4436"],
  burstOutline: lit("#FFF8EA"),
  burstFlash: lit("#FFF2C4"),
  burstBloom: lit("#FFC83A"),
  fairyWarm: ["#F3E4B8", "#FFE27A"],
  fairyPink: ["#F2CBC6", "#FF8FA8"],
  fairyGreen: ["#D3E5C6", "#93F2A6"],
  fairyBlue: ["#CCDDEA", "#8FD3FF"],
});

export const LINH = { x: 990, y: 790 };
const HAND = { x: LINH.x + 104, y: LINH.y - 306 };
/** Before she snaps, the camera zooms in on Linh's raised hand and draws it towards the middle */
export const SNAP_FOCUS = { x: HAND.x, y: HAND.y, zoom: 1.6, to: { x: 840, y: 430 }, by: 0.28 };
/** Pause between the camera settling and the snap */
const SNAP_GAP_MS = 400;
const BURST_MS = 500;
/** The camera waits on her hand through the pause and the burst, then a beat more, before cutting to the kitchen */
export const SNAP_HOLD = { at: SNAP_FOCUS.by, ms: SNAP_GAP_MS + BURST_MS + 150 };
/**
 * Linh vanishes under the flash that cuts to the kitchen, where she
 * reappears over the mirror-image stretch of the transition.
 */
export const LINH_FADE = [0.44, 0.5] as const;

/**
 * Milliseconds since Linh snapped, negative before. The snap runs on the clock
 * so it can wait a beat after the zoom settles, and resets if you scroll back.
 */
const [sinceSnap, setSinceSnap] = createSignal(-Infinity);

const burst = () => clamp(sinceSnap() / BURST_MS);
/** How far the rays and "tách!" have flown out; with reduced motion they hold still and only fade */
const spread = () => (reducedMotion() ? 0.4 : burst());

function createSnap(u: () => number) {
  onSettled(() => {
    let settledAt: number | undefined;
    let frame = requestAnimationFrame(function tick(now) {
      const v = u();
      if (v < SNAP_FOCUS.by - HOLD_SETTLED || v >= 1) settledAt = undefined;
      else settledAt ??= now;
      setSinceSnap(settledAt === undefined ? -Infinity : now - settledAt - SNAP_GAP_MS);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  });
}

/*
 * Saigon tube houses: narrow, tall and each a little different. Upper floors
 * stack up from the shop level in fixed-height bands, so a house's height
 * decides how many floors it gets.
 */
type House = {
  x: number;
  w: number;
  top: number;
  color: keyof typeof P;
  trim: keyof typeof P;
  facade: "balcony" | "colonial" | "breeze" | "tiled";
  roof?: "tank" | "antenna" | "garden";
  ground: "shutter" | "half" | "grocery" | "pharmacy";
  tailor?: boolean;
  laundry?: boolean;
  no?: string;
};

const houses: House[] = [
  { x: -80, w: 230, top: 150, color: "houseSalmon", trim: "houseSalmonTrim", facade: "balcony", roof: "garden", ground: "half", no: "18" },
  { x: 150, w: 200, top: 40, color: "houseMustard", trim: "houseMustardTrim", facade: "colonial", ground: "shutter", no: "20" },
  { x: 350, w: 160, top: 270, color: "houseSeafoam", trim: "houseSeafoamTrim", facade: "breeze", roof: "tank", ground: "shutter" },
  { x: 510, w: 230, top: 160, color: "houseIvory", trim: "houseIvoryTrim", facade: "balcony", roof: "antenna", ground: "shutter", laundry: true },
  { x: 740, w: 180, top: 50, color: "houseApricot", trim: "houseApricotTrim", facade: "tiled", roof: "tank", ground: "half", tailor: true },
  { x: 920, w: 190, top: 140, color: "housePowder", trim: "housePowderTrim", facade: "colonial", ground: "shutter", no: "28" },
  { x: 1110, w: 170, top: 280, color: "housePink", trim: "housePinkTrim", facade: "breeze", roof: "tank", ground: "pharmacy" },
  { x: 1280, w: 230, top: 165, color: "houseButter", trim: "houseButterTrim", facade: "balcony", roof: "garden", ground: "grocery" },
  { x: 1510, w: 200, top: 265, color: "housePistachio", trim: "housePistachioTrim", facade: "tiled", roof: "antenna", ground: "half", no: "36" },
];

/** [x, y, size]; open sky above the rooftops */
const stars: [number, number, number][] = [
  [40, 60, 0.8], [-20, 110, 0.7], [260, -10, 0.9], [400, 120, 0.7], [470, 40, 1], [620, 70, 0.8],
  [880, -20, 0.9], [1010, 60, 0.7], [1180, 120, 0.8], [1300, 60, 1], [1600, 90, 0.8], [1680, 180, 0.7],
];

const tailor = houses.find((h) => h.tailor)!;
/** Hanging "MAY ĐO" sign, which lights Linh at night */
const TAILOR_SIGN = { x: tailor.x + tailor.w - 44, y: 300, w: 34, h: 132 };

/** Lightbox signs over the grocery and pharmacy shopfronts */
const SHOP_SIGN = { y: 548, h: 34, inset: 16 };
const shopSigns = houses.flatMap((h) =>
  h.ground === "grocery" || h.ground === "pharmacy"
    ? [{ x: h.x + h.w / 2, w: h.w - 2 * SHOP_SIGN.inset, halo: h.ground === "grocery" ? "groceryHalo" : "pharmacyHalo" } as const]
    : [],
);

/** Fairy light strands, each a row of `drops` sagging loops */
type Strand = { from: number; to: number; y: number; sag: number; drops: number };
const strands: Strand[] = [
  { from: 440, to: 840, y: 368, sag: 36, drops: 6 },
  { from: 504, to: 786, y: 664, sag: 24, drops: 4 },
];
const FAIRY_COLOURS = ["fairyWarm", "fairyPink", "fairyGreen", "fairyBlue"] as const;
const strandStep = (s: Strand) => (s.to - s.from) / s.drops;
/** Three bulbs per loop, along its curve */
const bulbs = strands.flatMap((s) =>
  Array.from({ length: s.drops }, (_, d) =>
    [0.2, 0.5, 0.8].map((t) => ({ x: s.from + (d + t) * strandStep(s), y: s.y + 2 * (1 - t) * t * s.sag })),
  ).flat(),
);

const SHOP_Y = 540;
const FLOOR_H = 116;
const floorsOf = (h: House) =>
  Array.from({ length: Math.floor((SHOP_Y - h.top - 20) / FLOOR_H) }, (_, i) => SHOP_Y - FLOOR_H * (i + 1));

const burstAngles = Array.from({ length: 8 }, (_, i) => i * 45);

function Louvres(props: { x: number; y: number; w: number; h: number }) {
  return (
    <g>
      <rect x={props.x} y={props.y} width={props.w} height={props.h} rx="2" fill={C.leaf} stroke={C.slate} stroke-width="2" />
      <path
        d={Array.from({ length: Math.floor(props.h / 8) - 1 }, (_, i) => `M${props.x + 3} ${props.y + 8 + i * 8} H ${props.x + props.w - 3}`).join(" ")}
        stroke={C.leafDark}
        stroke-width="2"
      />
    </g>
  );
}

/** Magenta bougainvillea spilling over a balcony edge at (x, y) */
function Bougainvillea(props: { x: number; y: number; flip?: boolean; delay?: number }) {
  const blooms = [
    [-18, -10], [-4, -16], [10, -8], [-10, 0], [6, 4], [20, -2], [-2, 12], [12, 16], [2, 26], [8, 36],
  ];
  return (
    <g transform={`translate(${props.x} ${props.y}) scale(${props.flip ? -1 : 1} 1)`}>
      <g class="sway-soft" style={{ "--delay": `${props.delay ?? 0}s` }}>
        {[[-14, -4], [14, 6], [0, 20], [6, 32]].map(([x, y]) => (
          <ellipse cx={x} cy={y} rx="9" ry="5" fill={C.leaf} transform={`rotate(${x * 2} ${x} ${y})`} />
        ))}
        {blooms.map(([x, y], i) => (
          <circle cx={x} cy={y} r={i % 3 ? 5.5 : 6.5} fill={i % 2 ? P.bloomDeep : P.bloom} />
        ))}
      </g>
    </g>
  );
}

function Shirt(props: { x: number; y: number; color: string; delay: number }) {
  return (
    <g transform={`translate(${props.x} ${props.y})`}>
      <g class="sway-soft" style={{ "--delay": `${props.delay}s` }}>
        <path d="M-8 0 L -15 5 -11 11 -7 9 V 24 H 7 V 9 L 11 11 15 5 8 0 Z" fill={props.color} stroke={C.slate} stroke-width="2" stroke-linejoin="round" />
      </g>
    </g>
  );
}

function AirCon(props: { x: number; y: number }) {
  return (
    <g>
      <rect x={props.x} y={props.y} width="34" height="20" rx="3" fill={P.airCon} stroke={C.slate} stroke-width="2" />
      <circle cx={props.x + 23} cy={props.y + 10} r="6" fill="none" stroke={P.airConGrille} stroke-width="2" />
      <path d={`M${props.x + 5} ${props.y + 6} H ${props.x + 13} M ${props.x + 5} ${props.y + 11} H ${props.x + 13}`} stroke={P.airConGrille} stroke-width="2" />
    </g>
  );
}

function BalconyFloor(props: { h: House; y: number; i: number }) {
  const { x, w } = props.h;
  const y = props.y;
  const door = { x: x + w * 0.22, w: w * 0.56 };
  return (
    <g>
      <rect x={door.x} y={y + 18} width={door.w} height="80" fill={props.i % 2 ? C.sky : P.windowLit} stroke={C.slate} stroke-width="3" />
      <path d={`M${door.x + door.w / 2} ${y + 18} V ${y + 98} M ${door.x} ${y + 38} H ${door.x + door.w}`} stroke={C.slate} stroke-width="2.5" />
      <path d={`M${door.x + 8} ${y + 90} L ${door.x + 22} ${y + 44}`} stroke={C.white} stroke-width="5" opacity="0.4" stroke-linecap="round" />
      {props.h.laundry && props.i === 2 && (
        <g>
          <path d={`M${x + 16} ${y + 46} Q ${x + w / 2} ${y + 54} ${x + w - 16} ${y + 46}`} stroke={C.slate} stroke-width="1.5" fill="none" />
          <Shirt x={x + w * 0.28} y={y + 48} color={C.red} delay={0} />
          <Shirt x={x + w * 0.46} y={y + 51} color={P.plasticBlue} delay={-1.5} />
          <Shirt x={x + w * 0.64} y={y + 50} color={C.yellow} delay={-3} />
        </g>
      )}
      <rect x={x + 8} y={y + 66} width={w - 16} height="5" rx="2" fill={C.slate} />
      <path
        d={Array.from({ length: Math.floor((w - 24) / 11) + 1 }, (_, k) => `M${x + 12 + k * 11} ${y + 70} V ${y + 96}`).join(" ")}
        stroke={C.slate}
        stroke-width="2.5"
      />
      <rect x={x + 2} y={y + 96} width={w - 4} height="9" rx="3" fill={P[props.h.trim]} stroke={C.slate} stroke-width="2.5" />
      {props.i % 2 ? (
        <PottedPlant x={x + w - 30} y={y + 96} s={0.3} delay={-props.i} />
      ) : (
        <Bougainvillea x={x + 26} y={y + 92} delay={-props.i * 1.3} />
      )}
    </g>
  );
}

function ColonialFloor(props: { h: House; y: number }) {
  const { x, w } = props.h;
  const y = props.y;
  const centres = w >= 190 ? [x + w * 0.3, x + w * 0.7] : [x + w / 2];
  return (
    <g>
      <rect x={x + 4} y={y + 4} width={w - 8} height="6" rx="2" fill={P[props.h.trim]} />
      {centres.map((cx) => (
        <g>
          <Louvres x={cx - 36} y={y + 26} w={16} h={72} />
          <Louvres x={cx + 20} y={y + 26} w={16} h={72} />
          <path
            d={`M${cx - 20} ${y + 98} V ${y + 46} A 20 20 0 0 1 ${cx + 20} ${y + 46} V ${y + 98} Z`}
            fill={C.sky}
            stroke={C.slate}
            stroke-width="3"
          />
          <path d={`M${cx} ${y + 26} V ${y + 98} M ${cx - 20} ${y + 56} H ${cx + 20}`} stroke={C.slate} stroke-width="2" />
          <rect x={cx - 26} y={y + 98} width="52" height="7" rx="2" fill={P[props.h.trim]} stroke={C.slate} stroke-width="2" />
        </g>
      ))}
    </g>
  );
}

function BreezeFloor(props: { h: House; y: number; i: number }) {
  const { x, w } = props.h;
  const y = props.y;
  const cols = Math.floor((w * 0.55) / 22);
  return (
    <g>
      <rect x={x + 14} y={y + 22} width={cols * 22} height="66" fill={P[props.h.trim]} stroke={C.slate} stroke-width="2.5" />
      {Array.from({ length: cols * 3 }, (_, k) => {
        const cx = x + 14 + (k % cols) * 22 + 11;
        const cy = y + 22 + Math.floor(k / cols) * 22 + 11;
        return (
          <g>
            <rect x={cx - 11} y={cy - 11} width="22" height="22" fill="none" stroke={P[props.h.color]} stroke-width="2" />
            <circle cx={cx} cy={cy} r="7" fill={P.interior} opacity="0.55" />
          </g>
        );
      })}
      <rect x={x + w * 0.66} y={y + 24} width={w * 0.24} height="56" fill={C.sky} stroke={C.slate} stroke-width="3" />
      <path d={`M${x + w * 0.78} ${y + 24} V ${y + 80}`} stroke={C.slate} stroke-width="2" />
      {props.i === 0 && <AirCon x={x + w * 0.66} y={y + 86} />}
      <rect x={x + 4} y={y + 106} width={w - 8} height="5" rx="2" fill={P[props.h.trim]} />
    </g>
  );
}

function TiledFloor(props: { h: House; y: number; i: number }) {
  const { x, w } = props.h;
  const y = props.y;
  const win = { x: x + w * 0.29, w: w * 0.42 };
  return (
    <g>
      <rect x={win.x} y={y + 34} width={win.w} height="56" fill={props.i % 2 ? P.windowLit : C.sky} stroke={C.slate} stroke-width="3" />
      <path d={`M${win.x + win.w / 2} ${y + 34} V ${y + 90} M ${win.x} ${y + 60} H ${win.x + win.w}`} stroke={C.slate} stroke-width="2" />
      <path
        d={`M${win.x - 14} ${y + 32} H ${win.x + win.w + 14} L ${win.x + win.w + 4} ${y + 12} H ${win.x - 4} Z`}
        fill={P.awning}
        stroke={C.slate}
        stroke-width="2.5"
        stroke-linejoin="round"
      />
      <path
        d={Array.from({ length: Math.floor((win.w + 8) / 9) }, (_, k) => `M${win.x - 2 + k * 9} ${y + 14} L ${win.x - 6 + k * 9} ${y + 30}`).join(" ")}
        stroke={P.awningLine}
        stroke-width="2"
      />
      <rect x={win.x - 6} y={y + 90} width={win.w + 12} height="11" rx="3" fill={C.terracotta} stroke={C.slate} stroke-width="2" />
      {[0.15, 0.4, 0.65, 0.9].map((f, k) => (
        <circle cx={win.x - 2 + (win.w + 4) * f} cy={y + 88} r="5" fill={k % 2 ? C.redSoft : C.leaf} />
      ))}
      {props.i % 2 === 1 && <AirCon x={x + w - 46} y={y + 70} />}
    </g>
  );
}

function Roof(props: { h: House }) {
  const { x, w, top } = props.h;
  if (props.h.facade === "colonial") {
    return (
      <g>
        <path
          d={`M${x + w * 0.22} ${top - 8} L ${x + w / 2} ${top - 44} L ${x + w * 0.78} ${top - 8} Z`}
          fill={P[props.h.color]}
          stroke={C.slate}
          stroke-width="4"
          stroke-linejoin="round"
        />
        <circle cx={x + w / 2} cy={top - 22} r="7" fill={P[props.h.trim]} stroke={C.slate} stroke-width="2" />
        <rect x={x - 8} y={top - 12} width={w + 16} height="16" rx="4" fill={P[props.h.trim]} stroke={C.slate} stroke-width="3" />
      </g>
    );
  }
  return (
    <g>
      {props.h.roof === "tank" && (
        <g>
          <path d={`M${x + w * 0.6} ${top - 16} V ${top - 32} M ${x + w * 0.6 + 50} ${top - 16} V ${top - 32}`} stroke={C.slate} stroke-width="4" />
          <rect x={x + w * 0.6 - 7} y={top - 60} width="64" height="30" rx="15" fill={P.chrome} stroke={C.slate} stroke-width="3" />
          <path d={`M${x + w * 0.6 + 12} ${top - 60} V ${top - 30} M ${x + w * 0.6 + 38} ${top - 60} V ${top - 30}`} stroke={P.tankBand} stroke-width="2" />
          <path d={`M${x + w * 0.6 + 2} ${top - 52} H ${x + w * 0.6 + 46}`} stroke={C.white} stroke-width="3" opacity="0.7" stroke-linecap="round" />
        </g>
      )}
      {props.h.roof === "antenna" && (
        <path
          d={`M${x + w * 0.3} ${top - 16} V ${top - 84} M ${x + w * 0.3 - 24} ${top - 74} H ${x + w * 0.3 + 24} M ${x + w * 0.3 - 18} ${top - 62} H ${x + w * 0.3 + 18} M ${x + w * 0.3 - 12} ${top - 50} H ${x + w * 0.3 + 12}`}
          stroke={C.slate}
          stroke-width="3"
          stroke-linecap="round"
        />
      )}
      {props.h.roof === "garden" && (
        <>
          <PottedPlant x={x + 30} y={top - 14} s={0.34} />
          <PottedPlant x={x + 70} y={top - 14} s={0.28} delay={-1.5} />
        </>
      )}
      <rect x={x - 8} y={top - 16} width={w + 16} height="20" rx="8" fill={C.slate} />
    </g>
  );
}

function Shopfront(props: { h: House }) {
  const { x, w } = props.h;
  const open = { x: x + 14, w: w - 28 };
  const signed = props.h.ground === "grocery" || props.h.ground === "pharmacy";
  const doorTop = signed ? 588 : 560;
  const shutterTo = props.h.ground === "shutter" ? 720 : props.h.ground === "half" ? 612 : doorTop;
  return (
    <g>
      <rect x={open.x} y={doorTop} width={open.w} height={720 - doorTop} fill={P.interior} />
      <rect x={open.x + 8} y={doorTop + 20} width={open.w - 16} height={700 - doorTop} fill={P.shopGlow} opacity="0.4" />

      {props.h.ground === "grocery" && (
        <g>
          {[620, 652, 684].map((sy, r) => (
            <g>
              <rect x={open.x + 10} y={sy} width={open.w - 20} height="4" fill={P.shelf} />
              {Array.from({ length: Math.floor((open.w - 24) / 15) }, (_, k) => (
                <rect
                  x={open.x + 13 + k * 15}
                  y={sy - 16 + ((k + r) % 3) * 2}
                  width="11"
                  height={16 - ((k + r) % 3) * 2}
                  rx="2"
                  fill={[C.red, C.yellow, P.plasticBlue, C.leaf, C.cream][(k * 2 + r) % 5]}
                />
              ))}
            </g>
          ))}
        </g>
      )}
      {props.h.ground === "half" && (
        <g>
          <path d={`M${open.x + 18} 720 L ${open.x + 22} 690 H ${open.x + 46} L ${open.x + 50} 720`} stroke={C.red} stroke-width="5" fill="none" />
          <path d={`M${open.x + 18} 692 L ${open.x + 22} 662 H ${open.x + 46} L ${open.x + 50} 692`} stroke={P.plasticBlue} stroke-width="5" fill="none" />
        </g>
      )}

      {shutterTo > doorTop && (
        <g>
          <rect x={open.x} y={doorTop} width={open.w} height={shutterTo - doorTop} fill={P.shutter} />
          <path
            d={Array.from({ length: Math.floor((shutterTo - doorTop) / 7) }, (_, k) => `M${open.x} ${doorTop + 7 + k * 7} H ${open.x + open.w}`).join(" ")}
            stroke={P.shutterLine}
            stroke-width="2"
          />
          <rect x={open.x} y={shutterTo - 6} width={open.w} height="6" fill={P.shutterBase} />
        </g>
      )}
      <rect x={open.x} y={doorTop} width={open.w} height={720 - doorTop} fill="none" stroke={C.slate} stroke-width="3" />

      {props.h.ground === "grocery" && (
        <g>
          <rect x={x + SHOP_SIGN.inset} y={SHOP_SIGN.y} width={w - 2 * SHOP_SIGN.inset} height={SHOP_SIGN.h} rx="6" fill={P.groceryBlue} stroke={C.slate} stroke-width="3" />
          <text
            x={x + w / 2}
            y="573"
            text-anchor="middle"
            font-family="Fredoka, sans-serif"
            font-weight="700"
            font-size="20"
            letter-spacing="3"
            fill={P.signText}
          >
            TẠP HÓA
          </text>
        </g>
      )}
      {props.h.ground === "pharmacy" && (
        <g>
          <rect x={x + SHOP_SIGN.inset} y={SHOP_SIGN.y} width={w - 2 * SHOP_SIGN.inset} height={SHOP_SIGN.h} rx="6" fill={P.pharmacyGreen} stroke={C.slate} stroke-width="3" />
          <path
            d={`M${x + w / 2 - 5} 554 h 10 v 8 h 8 v 10 h -8 v 8 h -10 v -8 h -8 v -10 h 8 Z`}
            fill={P.signText}
          />
        </g>
      )}
      {props.h.no && (
        <g>
          <rect x={x + w - 46} y="570" width="24" height="16" rx="2" fill={P.numberPlate} stroke={C.white} stroke-width="1.5" />
          <text x={x + w - 34} y="582" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="11" fill={C.white}>
            {props.h.no}
          </text>
        </g>
      )}
    </g>
  );
}

/** Hanging vertical tailor's sign, read top to bottom */
function TailorSign() {
  const { x, y, w, h } = TAILOR_SIGN;
  return (
    <g>
      <path d={`M${x + w / 2} ${y - 10} V ${y}`} stroke={C.slate} stroke-width="3" />
      <rect x={x} y={y} width={w} height={h} rx="5" fill={P.tailorRed} stroke={C.slate} stroke-width="3" />
      {["M", "A", "Y", "Đ", "O"].map((ch, i) => (
        <text
          x={x + w / 2}
          y={y + 24 + i * 24 + (i > 2 ? 6 : 0)}
          text-anchor="middle"
          font-family="Fredoka, sans-serif"
          font-weight="700"
          font-size="19"
          fill={P.signText}
        >
          {ch}
        </text>
      ))}
    </g>
  );
}

function TubeHouse(props: { h: House }) {
  const h = props.h;
  return (
    <g>
      <rect x={h.x} y={h.top} width={h.w} height={720 - h.top} fill={P[h.color]} stroke={C.slate} stroke-width="4" />
      <Roof h={h} />
      {floorsOf(h).map((y, i) => (
        <>
          {h.facade === "balcony" && <BalconyFloor h={h} y={y} i={i} />}
          {h.facade === "colonial" && <ColonialFloor h={h} y={y} />}
          {h.facade === "breeze" && <BreezeFloor h={h} y={y} i={i} />}
          {h.facade === "tiled" && <TiledFloor h={h} y={y} i={i} />}
        </>
      ))}
      <rect x={h.x - 4} y={SHOP_Y - 6} width={h.w + 8} height="10" rx="3" fill={P[h.trim]} stroke={C.slate} stroke-width="2.5" />
      <Shopfront h={h} />
      {h.tailor && <TailorSign />}
    </g>
  );
}

/** Concrete pole with a crossarm, a transformer and the usual tangle of cable */
function UtilityPole(props: { x: number }) {
  const x = props.x;
  const wires = [
    `M${x - 4} 212 Q 560 300 -200 236`,
    `M${x - 4} 224 Q 480 336 -200 276`,
    `M${x - 4} 240 Q 640 350 -200 330`,
    `M${x - 2} 298 Q ${x - 140} 380 ${x - 290} 330`,
    `M${x + 4} 212 Q 1460 280 1800 232`,
    `M${x + 4} 228 Q 1500 300 1800 282`,
    `M${x + 4} 242 Q 1400 330 1800 342`,
    `M${x + 2} 300 Q ${x + 80} 346 ${x + 150} 320`,
  ];
  return (
    <g>
      <rect x={x - 6} y="186" width="12" height="534" fill={P.pole} stroke={C.slate} stroke-width="3" />
      <rect x={x - 32} y="204" width="64" height="8" rx="2" fill={C.slate} />
      {[-26, -10, 10, 26].map((dx) => (
        <circle cx={x + dx} cy="202" r="4" fill={C.cream} stroke={C.slate} stroke-width="2" />
      ))}
      <rect x={x + 8} y="252" width="28" height="40" rx="4" fill={P.transformer} stroke={C.slate} stroke-width="3" />
      <path d={`M${x + 14} 262 H ${x + 30} M ${x + 14} 270 H ${x + 30}`} stroke={P.transformerLine} stroke-width="2" />
      <g stroke={P.cable} stroke-width="3" fill="none">
        {wires.map((d) => (
          <path d={d} />
        ))}
        <ellipse cx={x} cy="316" rx="22" ry="9" />
        <ellipse cx={x - 4} cy="322" rx="18" ry="8" />
        <ellipse cx={x + 3} cy="328" rx="15" ry="7" />
      </g>
    </g>
  );
}

function Wheel(props: { x: number }) {
  return (
    <g transform={`translate(${props.x} -22)`}>
      <circle r="22" fill={C.slate} />
      <circle r="13" fill={P.chrome} stroke={P.hub} stroke-width="2" />
      <path d="M0 -12 V 12 M -12 0 H 12 M -8.5 -8.5 L 8.5 8.5 M 8.5 -8.5 L -8.5 8.5" stroke={P.hub} stroke-width="1.5" />
      <circle r="4" fill={C.slate} />
    </g>
  );
}

/** Vespa-style scooter facing right, resting on y */
function Scooter(props: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${props.x} ${props.y}) scale(${props.s ?? 1})`} stroke-linejoin="round">
      <Shadow y={2} w={216} />

      {/* behind the body: exhaust, kickstand, fork, rack strut */}
      <path d="M-96 -26 H -46 V -14 H -96 a6 6 0 0 1 0 -12 Z" fill={P.exhaust} stroke={C.slate} stroke-width="3" />
      <path d="M-4 -34 L -16 0" stroke={C.slate} stroke-width="4" stroke-linecap="round" />
      <path d="M54 -50 L 64 -22" stroke={C.slate} stroke-width="7" stroke-linecap="round" />
      <path d="M-98 -102 L -96 -80" stroke={C.slate} stroke-width="3" stroke-linecap="round" />

      <Wheel x={-62} />
      <Wheel x={64} />

      <path d="M40 -38 C 42 -60 86 -62 92 -38 L 84 -36 C 80 -50 52 -50 48 -36 Z" fill={P.scooter} stroke={C.slate} stroke-width="3" />

      {/* one-piece body: rear hump, step-through floor and leg shield */}
      <path
        d="M-106 -46 C -112 -76 -92 -98 -60 -100 C -36 -102 -16 -96 -12 -82 C -10 -66 -6 -52 6 -50 L 30 -50 C 38 -72 44 -98 50 -122 L 68 -122 C 66 -92 60 -62 52 -42 C 50 -35 46 -32 40 -32 L -16 -32 C -40 -30 -92 -28 -106 -46 Z"
        fill={P.scooter}
        stroke={C.slate}
        stroke-width="3.5"
      />
      <path d="M-12 -78 C -10 -60 -4 -44 8 -40 H 40" stroke={P.scooterDark} stroke-width="2.5" fill="none" stroke-linecap="round" />
      <path d="M6 -44 H 34" stroke={P.scooterDark} stroke-width="5" stroke-linecap="round" />
      <path d="M-92 -82 C -78 -92 -52 -94 -32 -88" stroke={P.scooterLight} stroke-width="5" fill="none" stroke-linecap="round" />
      <path d="M44 -52 C 50 -74 56 -98 60 -116" stroke={P.scooterLight} stroke-width="4" fill="none" stroke-linecap="round" />
      <path d="M-102 -50 C -82 -40 -46 -40 -20 -44" stroke={P.chrome} stroke-width="3" fill="none" stroke-linecap="round" />
      <path d="M-76 -72 h 22 M -78 -65 h 26 M -76 -58 h 22" stroke={P.scooterDark} stroke-width="3" stroke-linecap="round" />
      <path d="M-108 -72 C -114 -70 -114 -58 -108 -56 Z" fill={C.red} stroke={C.slate} stroke-width="2" />

      {/* saddle sunk into the hump */}
      <path
        d="M-94 -96 C -96 -110 -24 -114 -14 -100 C -14 -94 -40 -96 -60 -96 C -78 -96 -90 -93 -94 -96 Z"
        fill={C.doorway}
        stroke={C.slate}
        stroke-width="3"
      />
      <path d="M-84 -104 C -62 -108 -38 -108 -24 -104" stroke={P.saddleSeam} stroke-width="2.5" fill="none" stroke-linecap="round" />

      {/* handlebar cowl growing out of the leg shield */}
      <path d="M70 -128 L 64 -150" stroke={C.slate} stroke-width="3" stroke-linecap="round" />
      <ellipse cx="62" cy="-153" rx="8" ry="6" fill={P.chrome} stroke={C.slate} stroke-width="2.5" />
      <path d="M48 -120 C 42 -128 46 -136 58 -137 C 70 -138 80 -132 80 -124 C 80 -118 72 -116 68 -120 Z" fill={P.scooter} stroke={C.slate} stroke-width="3" />
      <path d="M50 -130 L 30 -137" stroke={C.slate} stroke-width="6" stroke-linecap="round" />
      <circle cx="80" cy="-126" r="8" fill={C.lamplight} stroke={C.slate} stroke-width="3" />
      <circle cx="82" cy="-128" r="3" fill={C.white} />

      {/* rack and crate */}
      <path d="M-104 -102 H -70" stroke={C.slate} stroke-width="3" stroke-linecap="round" />
      <rect x="-114" y="-134" width="44" height="32" rx="5" fill={C.wood} stroke={C.woodDark} stroke-width="3" />
      <path d="M-114 -118 H -70" stroke={C.woodDark} stroke-width="2.5" />
      <circle cx="-102" cy="-138" r="8" fill={C.redSoft} />
      <circle cx="-86" cy="-140" r="7" fill={C.yellow} />
      <path d="M-80 -142 q 6 -8 12 -4" stroke={C.leaf} stroke-width="3" fill="none" stroke-linecap="round" />
    </g>
  );
}

/** Cơm tấm spread in the cart's glass case: broken rice, grilled pork, fried eggs, pickled carrot */
function CartFood() {
  return (
    <g stroke-linejoin="round" stroke-linecap="round">
      {[[522, 58], [584, 58], [646, 46]].map(([x, w]) => (
        <rect x={x} y="646" width={w} height="10" rx="4" fill={P.chrome} stroke={C.slate} stroke-width="3" />
      ))}

      <path d="M526 647 C 528 626 542 614 551 614 C 562 614 576 626 578 647 Z" fill={P.rice} stroke={C.slate} stroke-width="3" />
      <path d="M538 632 l 4 -2 M 550 624 l 4 1 M 562 634 l 3 -3 M 546 640 l 4 0 M 566 642 l 3 1 M 556 630 l 2 3" stroke={P.riceGrain} stroke-width="2.5" />

      <path d="M588 646 C 584 634 594 624 608 626 C 620 622 632 628 630 640 C 628 648 600 650 588 646 Z" fill={P.pork} stroke={C.slate} stroke-width="3" />
      <path d="M604 640 C 600 626 614 616 628 620 C 640 618 646 630 640 640 C 634 648 610 648 604 640 Z" fill={P.porkLight} stroke={C.slate} stroke-width="3" />
      <path d="M612 632 l 10 -6 M 618 638 l 12 -8 M 594 638 l 8 -5" stroke={P.porkChar} stroke-width="2.5" />
      <path d="M610 628 q 8 -5 18 -4" stroke={P.porkGlaze} stroke-width="2.5" fill="none" />
      {[[598, 630], [624, 628], [634, 636]].map(([x, y]) => (
        <circle cx={x} cy={y} r="2.2" fill={C.leafLight} />
      ))}

      <path d="M650 646 C 646 636 656 630 664 632 C 672 628 684 634 680 644 Z" fill={C.white} stroke={C.slate} stroke-width="2.5" />
      <circle cx="665" cy="637" r="5.5" fill={P.yolk} stroke={P.yolkEdge} stroke-width="1.5" />
      <path d="M664 646 C 662 638 672 634 680 637 C 688 636 694 642 690 646 Z" fill={C.white} stroke={C.slate} stroke-width="2.5" />
      <circle cx="679" cy="641" r="4.5" fill={P.yolk} stroke={P.yolkEdge} stroke-width="1.5" />

      <path d="M698 640 H 724 C 723 652 699 652 698 640 Z" fill={C.white} stroke={C.slate} stroke-width="2.5" />
      <path d="M702 640 l -2 -9 M 707 640 l 1 -11 M 712 640 l 3 -10 M 718 640 l 4 -8" stroke={C.carrot} stroke-width="3" />
      <path d="M705 640 l 2 -8 M 715 640 l -1 -9" stroke={P.daikon} stroke-width="3" />
    </g>
  );
}

function Cart() {
  const segments = Array.from({ length: 6 }, (_, i) => 440 + i * (400 / 6));
  return (
    <g>
      <Shadow x={650} y={810} w={300} />
      <line
        x1="640"
        y1="592"
        x2="640"
        y2="270"
        stroke={C.slate}
        stroke-width="7"
      />
      {segments.map((x0, i) => (
        <path
          d={`M640 262 L ${x0} 368 Q ${x0 + 33} 388 ${x0 + 66.7} 368 Z`}
          fill={i % 2 ? C.cream : C.red}
          stroke={C.slate}
          stroke-width="3"
          stroke-linejoin="round"
        />
      ))}
      <circle cx="640" cy="258" r="8" fill={C.slate} />
      <circle cx="560" cy="780" r="30" fill={C.slate} />
      <circle cx="560" cy="780" r="12" fill={C.cream} />
      <circle cx="740" cy="780" r="30" fill={C.slate} />
      <circle cx="740" cy="780" r="12" fill={C.cream} />
      <rect
        x="500"
        y="660"
        width="290"
        height="100"
        rx="10"
        fill={C.red}
        stroke={C.slate}
        stroke-width="4"
      />
      <text
        x="645"
        y="724"
        text-anchor="middle"
        font-family="Fredoka, sans-serif"
        font-weight="700"
        font-size="34"
        letter-spacing="2"
        fill={C.cream}
      >
        CƠM TẤM
      </text>
      <rect
        x="516"
        y="586"
        width="258"
        height="76"
        rx="6"
        fill={C.sky}
        opacity="0.75"
        stroke={C.slate}
        stroke-width="4"
      />
      <CartFood />
      <rect
        x="728"
        y="604"
        width="30"
        height="50"
        rx="6"
        fill={C.white}
        opacity="0.8"
        stroke={C.slate}
        stroke-width="2"
      />
      <rect x="732" y="620" width="22" height="30" rx="4" fill={P.sauce} />
      <FairyLights />
    </g>
  );
}

function FairyLights() {
  return (
    <g>
      <path
        d={strands
          .flatMap((s) =>
            Array.from({ length: s.drops }, (_, d) => {
              const a = s.from + d * strandStep(s);
              return `M${a} ${s.y} Q ${a + strandStep(s) / 2} ${s.y + s.sag} ${a + strandStep(s)} ${s.y}`;
            }),
          )
          .join(" ")}
        stroke={C.slate}
        stroke-width="2"
        fill="none"
      />
      {bulbs.map((b, i) => (
        <g>
          <rect x={b.x - 2.5} y={b.y - 1} width="5" height="4" rx="1" fill={C.slate} />
          <ellipse cx={b.x} cy={b.y + 7} rx="4" ry="5.5" fill={P[FAIRY_COLOURS[i % FAIRY_COLOURS.length]!]} stroke={C.slate} stroke-width="1.5" />
        </g>
      ))}
    </g>
  );
}

function PotStall() {
  return (
    <g>
      <Shadow x={880} y={792} w={110} />
      <path
        d="M840 790 L 850 720 H 910 L 920 790"
        stroke={C.red}
        stroke-width="10"
        fill="none"
        stroke-linecap="round"
      />
      <rect x="838" y="706" width="84" height="18" rx="8" fill={C.red} />
      <path
        d="M846 706 L 852 662 H 908 L 914 706 Z"
        fill={P.stove}
        stroke={C.slate}
        stroke-width="3"
      />
      <rect
        x="842"
        y="606"
        width="76"
        height="58"
        rx="10"
        fill={P.pot}
        stroke={C.slate}
        stroke-width="4"
      />
      <rect
        x="836"
        y="600"
        width="88"
        height="12"
        rx="6"
        fill={C.steel}
        stroke={C.slate}
        stroke-width="3"
      />
      <path
        d="M852 620 V 650"
        stroke={C.white}
        stroke-width="5"
        opacity="0.5"
        stroke-linecap="round"
      />
      <Steam x={880} y={590} s={1.1} />
    </g>
  );
}

function Stool(props: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${props.x} ${props.y})`}>
      <Shadow y={2} w={76} />
      <path
        d="M-28 0 L -22 -46 H 22 L 28 0"
        fill="none"
        stroke={props.color}
        stroke-width="8"
        stroke-linejoin="round"
      />
      <rect x="-30" y="-56" width="60" height="14" rx="6" fill={props.color} />
    </g>
  );
}

/** Cơm tấm: broken rice with a fried egg and pickled carrot on a plate */
function ComTam(props: { x: number; y: number; flip?: boolean }) {
  return (
    <g transform={`translate(${props.x} ${props.y})`}>
      <Shadow w={72} ry={4} />
      <ellipse cx="0" cy="-2" rx="28" ry="5" fill={C.creamDeep} stroke={C.slate} stroke-width="3" />
      <ellipse cx="0" cy="-6" rx="38" ry="8" fill={C.cream} stroke={C.slate} stroke-width="3" />
      <ellipse cx="0" cy="-6.5" rx="32" ry="5.5" fill="none" stroke={C.red} stroke-width="1.5" />
      <g transform={props.flip ? "scale(-1 1)" : undefined}>
        <path
          d="M-24 -6 C -26 -22 -14 -30 -4 -30 C 8 -30 16 -20 14 -6 Z"
          fill={C.cloud}
          stroke={C.slate}
          stroke-width="2.5"
          stroke-linejoin="round"
        />
        <path
          d="M-16 -20 h 3 M -8 -25 h 3 M 2 -22 h 3 M -12 -12 h 3 M 4 -13 h 3"
          stroke={P.riceGrainPale}
          stroke-width="2"
          stroke-linecap="round"
        />
        <g fill={C.leaf}>
          <circle cx="-11" cy="-25" r="1.8" />
          <circle cx="-3" cy="-27.5" r="1.6" />
          <circle cx="5" cy="-24" r="1.8" />
          <circle cx="-7" cy="-19" r="1.5" />
        </g>
        <path
          d="M-33 -8 L -23 -5 M -31 -12 L -21 -9 M -27 -4 L -17 -3"
          stroke={C.slate}
          stroke-width="5.5"
          stroke-linecap="round"
        />
        <path
          d="M-33 -8 L -23 -5 M -31 -12 L -21 -9 M -27 -4 L -17 -3"
          stroke={C.carrot}
          stroke-width="3"
          stroke-linecap="round"
        />
        <path
          d="M4 -8 C 2 -16 12 -20 20 -18 C 30 -17 35 -10 29 -6 C 23 -3 8 -3 4 -8 Z"
          fill={C.white}
          stroke={C.slate}
          stroke-width="2.5"
          stroke-linejoin="round"
        />
        <ellipse cx="18" cy="-11.5" rx="6" ry="4.5" fill={C.yellowDeep} stroke={P.yolkRim} stroke-width="1.5" />
        <circle cx="16" cy="-13" r="1.5" fill={C.white} opacity="0.8" />
      </g>
      <Steam x={-4} y={-32} s={0.4} />
    </g>
  );
}

/** Night only: moon and stars, the tailor's sign lighting Linh, and the cart's fairy lights */
export function StreetGlow(props: ArtProps) {
  const sign = TAILOR_SIGN;
  const right = sign.x + sign.w;
  return (
    <g>
      {stars.map(([x, y, s], i) => (
        <Twinkle x={x} y={y} s={s} delay={-((i * 1.3) % 4)} />
      ))}
      <Moon x={1460} y={140} s={0.9} />

      <g style={{ "mix-blend-mode": "screen" }}>
        <defs>
          <radialGradient id="street-sign-halo">
            <stop offset="0" stop-color={P.tailorHalo} stop-opacity="0.6" />
            <stop offset="1" stop-color={P.tailorHalo} stop-opacity="0" />
          </radialGradient>
          <linearGradient
            id="street-sign-beam"
            gradientUnits="userSpaceOnUse"
            x1={right}
            y1={sign.y + sign.h / 2}
            x2={LINH.x + 60}
            y2={LINH.y - 100}
          >
            <stop offset="0" stop-color={P.tailorLight} stop-opacity="0.45" />
            <stop offset="1" stop-color={P.tailorLight} stop-opacity="0.08" />
          </linearGradient>
          <radialGradient id="street-sign-pool">
            <stop offset="0" stop-color={P.tailorLight} stop-opacity="0.3" />
            <stop offset="1" stop-color={P.tailorLight} stop-opacity="0" />
          </radialGradient>
        </defs>
        <ellipse
          class="glow"
          cx={sign.x + sign.w / 2}
          cy={sign.y + sign.h / 2}
          rx={sign.w * 2.4}
          ry={sign.h * 0.9}
          fill="url(#street-sign-halo)"
        />
        <defs>
          {shopSigns.map((s) => (
            <radialGradient id={`street-${s.halo}`}>
              <stop offset="0" stop-color={P[s.halo]} stop-opacity="0.55" />
              <stop offset="1" stop-color={P[s.halo]} stop-opacity="0" />
            </radialGradient>
          ))}
        </defs>
        {shopSigns.map((s, i) => (
          <ellipse
            class="glow"
            style={{ "--delay": `${-1.7 * (i + 1)}s` }}
            cx={s.x}
            cy={SHOP_SIGN.y + SHOP_SIGN.h / 2}
            rx={s.w * 0.8}
            ry="64"
            fill={`url(#street-${s.halo})`}
          />
        ))}

        <g opacity={1 - range(props.u, LINH_FADE[0], LINH_FADE[1])}>
          <path
            d={`M${right} ${sign.y + 14} L ${LINH.x + 170} ${LINH.y - 280} L ${LINH.x + 120} ${LINH.y} H ${LINH.x - 70} L ${right - 4} ${sign.y + sign.h - 4} Z`}
            fill="url(#street-sign-beam)"
          />
          <ellipse cx={LINH.x + 20} cy={LINH.y - 190} rx="120" ry="200" fill="url(#street-sign-pool)" />
          <ellipse cx={LINH.x + 20} cy={LINH.y} rx="150" ry="22" fill="url(#street-sign-pool)" />
        </g>

        <defs>
          {FAIRY_COLOURS.map((c) => (
            <radialGradient id={`street-${c}`}>
              <stop offset="0" stop-color={P[c]} stop-opacity="0.7" />
              <stop offset="0.35" stop-color={P[c]} stop-opacity="0.25" />
              <stop offset="1" stop-color={P[c]} stop-opacity="0" />
            </radialGradient>
          ))}
        </defs>
        {bulbs.map((b, i) => (
          <circle
            class="glow"
            style={{ "--delay": `${-((i * 0.7) % 4)}s` }}
            cx={b.x}
            cy={b.y + 7}
            r="20"
            fill={`url(#street-${FAIRY_COLOURS[i % FAIRY_COLOURS.length]})`}
          />
        ))}

        <g transform={`translate(${HAND.x} ${HAND.y - 20})`} opacity={burst() > 0 ? 1 - burst() : 0}>
          <defs>
            <radialGradient id="street-snap-flash">
              <stop offset="0" stop-color={P.burstFlash} stop-opacity="0.95" />
              <stop offset="0.4" stop-color={P.burstFlash} stop-opacity="0.4" />
              <stop offset="1" stop-color={P.burstFlash} stop-opacity="0" />
            </radialGradient>
          </defs>
          <circle r={110 + 130 * spread()} fill="url(#street-snap-flash)" />
          {burstAngles.map((a) => (
            <line
              y1={-(34 + 36 * spread())}
              y2={-(58 + 60 * spread())}
              transform={`rotate(${a})`}
              stroke={P.burstBloom}
              stroke-width="26"
              stroke-linecap="round"
              opacity="0.6"
            />
          ))}
        </g>
      </g>
    </g>
  );
}

export function Street(props: ArtProps) {
  createSnap(() => props.u);
  const snapped = () => sinceSnap() >= 0;

  return (
    <g>
      <defs>
        <linearGradient
          id="street-sky"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2="0"
          y2="900"
        >
          <stop offset="0" stop-color={P.skyTop} />
          <stop offset="1" stop-color={P.skyHorizon} />
        </linearGradient>
      </defs>
      <rect
        x="-400"
        y="-1200"
        width="2400"
        height="3400"
        fill="url(#street-sky)"
      />
      {!night() && <circle cx="1460" cy="140" r="64" fill={P.sun} />}
      <g fill={P.skyline}>
        <rect x="380" y="190" width="70" height="300" />
        <rect x="460" y="230" width="46" height="260" />
        <rect x="1130" y="200" width="56" height="300" />
        <rect x="1196" y="240" width="70" height="260" />
        <rect x="1250" y="160" width="90" height="300" />
        <path d="M1380 470 V 220 C 1380 160 1400 110 1428 60 C 1440 110 1458 160 1460 220 V 470 Z" />
        <ellipse cx="1420" cy="210" rx="44" ry="9" />
        <rect x="1490" y="200" width="70" height="260" />
      </g>
      <Bird x={760} y={70} s={0.8} />
      <Bird x={800} y={92} s={0.6} delay={-0.5} />

      {houses.map((h) => (
        <TubeHouse h={h} />
      ))}
      <UtilityPole x={1110} />

      <rect x="-400" y="720" width="2400" height="2000" fill={P.road} />
      {Array.from({ length: 21 }, (_, i) => -200 + i * 100).map((x) => (
        <line
          x1={x}
          y1="720"
          x2={x - 60}
          y2="900"
          stroke={P.roadLine}
          stroke-width="3"
        />
      ))}
      <rect x="-200" y="860" width="2000" height="10" fill={P.kerb} />
      <Shadow x={800} y={722} w={2400} />

      <Tree x={90} y={770} s={1.6} />
      <Cart />
      <PotStall />
      <Scooter x={340} y={832} s={1.5} />

      <g>
        <Shadow x={1295} y={792} w={250} />
        <rect x="1180" y="696" width="230" height="14" rx="6" fill={P.plasticBlue} />
        <path
          d="M1196 710 L 1190 790 M 1394 710 L 1400 790"
          stroke={P.plasticBlue}
          stroke-width="8"
          stroke-linecap="round"
        />
        <ComTam x={1248} y={696} />
        <ComTam x={1342} y={696} flip />
        <Stool x={1150} y={800} color={C.red} />
        <Stool x={1450} y={800} color={P.plasticBlue} />
      </g>

      <g opacity={1 - range(props.u, LINH_FADE[0], LINH_FADE[1])}>
        <Linh x={LINH.x} y={LINH.y} pose="snap" snapped={snapped()} />
      </g>

      <g
        transform={`translate(${HAND.x} ${HAND.y - 20})`}
        opacity={burst() > 0 ? 1 - burst() : 0}
      >
        {burstAngles.map((a) => (
          <line
            x1="0"
            y1={-(34 + 36 * spread())}
            x2="0"
            y2={-(58 + 60 * spread())}
            transform={`rotate(${a})`}
            stroke={P.burstRay}
            stroke-width="8"
            stroke-linecap="round"
          />
        ))}
        <text
          x="0"
          y={-132 - 30 * spread()}
          text-anchor="middle"
          font-family="Fredoka, sans-serif"
          font-weight="700"
          font-size="40"
          fill={P.burstText}
          stroke={P.burstOutline}
          stroke-width="6"
          paint-order="stroke"
        >
          tách!
        </text>
      </g>

      <SkyToggle x={1460} y={140} r={80} />
    </g>
  );
}

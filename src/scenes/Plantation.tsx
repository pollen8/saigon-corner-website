import { createMemo, createSignal, onSettled } from "solid-js";
import { clamp, range } from "../journey/math";
import { reducedMotion } from "../journey/motion";
import type { ArtProps, Span } from "../journey/types";
import { night } from "../theme";
import { C, lit, palette } from "./palette";
import { Bird, Cloud, CoffeeBush, Moon, Shadow, SkyToggle, Tree, Twinkle } from "./parts";

const P = palette({
  skyTop: ["#BFE3EE", "#16224A"],
  skyHorizon: ["#FFF1CC", "#3A4A7E"],
  grass: "#A3CF8A",
  grassDeep: "#5E9E46",
  road: "#EBD3A6",
  roadNear: "#D9AE76",
  roadEdge: "#C79A62",
  ruts: "#C99B65",
  roadDash: "#F6E7BE",
  mist: "#FFF6DE",
  farHills: "#B9D6CF",
  hillLine: "#8EBF77",
  furrow: "#B97A4E",
  towerBack: ["#ABC8C7", "#2E3A5C"],
  towerFront: ["#97B6B8", "#26304E"],
  towerWindow: ["#B4CFCE", "#FFD98A"],
  hat: "#F4E2B2",
  hatEdge: "#C9AE6E",
  stone: "#FAF6EA",
  tread: "#5B6B78",
  luggage: "#EBD5A8",
  luggageEdge: "#B99A63",
  tailLight: lit("#DE1313"),
  beam: lit("#FFF1B8"),
  tailGlow: lit("#FF4A3D"),
});

/** Where the sun sits by day and the moon by night */
const SUN = { x: 1230, y: 150 };
/** [x, y, size]; all above the hills */
const stars: [number, number, number][] = [
  [80, 90, 0.9], [260, 40, 0.7], [380, 170, 0.8], [520, 60, 1], [820, 120, 0.7],
  [900, 40, 0.9], [1060, 90, 0.8], [1400, 70, 1], [1520, 190, 0.7], [1640, 60, 0.8], [-40, 200, 0.7],
];

/** Night only: moon and stars over the darkened sky, and the van's tail lights glowing */
export function PlantationGlow(props: ArtProps) {
  return (
    <g>
      {stars.map(([x, y, s], i) => (
        <Twinkle x={x} y={y} s={s} delay={-((i * 1.3) % 4)} />
      ))}
      <Moon x={SUN.x} y={SUN.y} s={0.8} />
      <g
        transform={`translate(${VAN_ANCHOR_X} ${VAN_Y + vanBob(props.u)})`}
        style={{ "mix-blend-mode": "screen" }}
        opacity={1 - range(props.u, 0.3, 0.45)}
      >
        <defs>
          <radialGradient id="plant-tail-glow">
            <stop offset="0" stop-color={P.tailGlow} stop-opacity="0.9" />
            <stop offset="1" stop-color={P.tailGlow} stop-opacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="-81" cy="-72" rx="56" ry="36" fill="url(#plant-tail-glow)" />
        <ellipse cx="81" cy="-72" rx="56" ry="36" fill="url(#plant-tail-glow)" />
      </g>
    </g>
  );
}

export const VAN_ANCHOR_X = 800;
export const VAN_Y = 760;
export const vanX = (_u: number) => VAN_ANCHOR_X;
/** Rear window, relative to the van anchor */
export const VAN_WINDOW = { x: -48, y: -168, w: 96, h: 42 };

/** World units driven per second while the scene is on screen */
const SPEED = 0.5;

/**
 * Distance driven so far. It runs on a clock rather than scroll, so the
 * drive stays slow however fast the camera moves, and stops while the scene
 * is out of view or motion is reduced.
 */
const [travel, setTravel] = createSignal(0);

/**
 * Vertical suspension offset of the van body. The window portal and its rim
 * follow it, and it settles before the camera zooms in so the zoom stays
 * steady.
 */
export const vanBob = (u: number) => {
  const t = travel();
  const settle = 1 - range(u, 0.26, 0.36);
  const bump = Math.max(0, Math.sin(t * 3.3)) ** 14;
  return settle * (2 * Math.sin(t * 16) + 0.9 * Math.sin(t * 39 + 1.3) - 6 * bump);
};

function createDrive(u: () => number) {
  onSettled(() => {
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const dt = clamp((now - last) / 1000, 0, 0.05);
      last = now;
      if (!reducedMotion() && Math.abs(u()) < 1) setTravel((t) => t + dt * SPEED);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  });
}

/**
 * Pinhole projection onto the road: X is sideways and z is distance ahead,
 * both in units of the camera's height. z = 1 lands on the bottom edge.
 */
const HORIZON = 400;
const FOCAL = 900 - HORIZON;
const VANISH_X = 800;
/** How far the road drifts right as it nears the horizon */
const BEND = 120;
const Z_NEAR = 0.55;
/** Depth of road drawn ahead; the far end fades out into the mist at the horizon */
const SPAN = 20;

const centreX = (z: number) => VANISH_X + BEND * (1 - 1 / Math.max(z, 1)) ** 2;
const project = (X: number, z: number) => ({
  x: centreX(z) + (X * FOCAL) / z,
  y: HORIZON + FOCAL / z,
  k: FOCAL / z,
});
const wrap = (z0: number, travel: number) =>
  Z_NEAR + ((((z0 - Z_NEAR - travel) % SPAN) + SPAN) % SPAN);

const samples = Array.from({ length: 30 }, (_, i) => 0.8 * 1.17 ** i);
const pt = (X: number, z: number) => {
  const p = project(X, z);
  return `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
};
/** Ground-plane band between X0 and X1, from under the camera to the horizon */
const band = (X0: number, X1: number) =>
  `M${samples.map((z) => pt(X0, z)).join(" L")} L${[...samples]
    .reverse()
    .map((z) => pt(X1, z))
    .join(" L")} Z`;

const ROAD = 0.5;
const ROWS = [0.95, 1.4, 1.9, 2.5, 3.2];

type Kind = "bush" | "tree" | "farmer" | "marker";
type Item = { kind: Kind; X: number; z0: number; v: number };

/** Natural size of each drawing per unit of world size */
const SCALE: Record<Kind, number> = {
  bush: 0.0044,
  tree: 0.0052,
  farmer: 0.0034,
  marker: 0.0042,
};

const items: Item[] = [
  ...ROWS.flatMap((X, r) =>
    [-1, 1].flatMap((side) =>
      Array.from({ length: Math.round(SPAN / 0.9) }, (_, j) => ({
        kind: "bush" as const,
        X: side * X,
        z0: Z_NEAR + j * 0.9 + ((r + (side > 0 ? 1 : 0)) % 2) * 0.45,
        v: j + r * 7,
      })),
    ),
  ),
  ...Array.from({ length: 6 }, (_, j) => ({
    kind: "tree" as const,
    X: (j % 2 ? 1 : -1) * (3.9 + (j % 3) * 0.5),
    z0: Z_NEAR + 1.4 + j * 3.1,
    v: j,
  })),
  ...Array.from({ length: 3 }, (_, j) => ({
    kind: "marker" as const,
    X: ROAD + 0.16,
    z0: Z_NEAR + 2 + j * 7,
    v: j,
  })),
  { kind: "farmer", X: -1.17, z0: 7, v: 0 },
  { kind: "farmer", X: 1.65, z0: 19, v: 1 },
];
items.sort((a, b) => b.z0 - a.z0);

const dashes = Array.from({ length: SPAN / 2 }, (_, j) => Z_NEAR + j * 2);

function Farmer() {
  return (
    <g>
      <Shadow y={-30} w={64} />
      <path
        d="M-26 -30 L -20 -82 C -18 -98 18 -98 20 -82 L 26 -30 Z"
        fill={C.dustyBlue}
        stroke={C.slate}
        stroke-width="3"
      />
      <circle cx="0" cy="-106" r="16" fill={C.skin} />
      <path
        d="M-50 -104 L 0 -148 L 50 -104 Q 0 -94 -50 -104 Z"
        fill={P.hat}
        stroke={P.hatEdge}
        stroke-width="3"
      />
      <path
        d="M14 -62 h 40 l -6 36 h -28 z"
        fill={C.wood}
        stroke={C.woodDark}
        stroke-width="3"
      />
      <circle cx="26" cy="-64" r="5" fill={C.red} />
      <circle cx="36" cy="-66" r="5" fill={C.red} />
      <circle cx="46" cy="-64" r="5" fill={C.red} />
    </g>
  );
}

/** White kilometre stone with a red cap, as on Vietnamese highways */
function Marker() {
  return (
    <g stroke={C.slate} stroke-width="2.5">
      <Shadow y={1} w={40} />
      <path d="M-14 0 V -30 A 14 14 0 0 1 14 -30 V 0 Z" fill={P.stone} />
      <path d="M-14 -26 V -30 A 14 14 0 0 1 14 -30 V -26 Z" fill={C.red} />
    </g>
  );
}

/** Half the width of each drawing, so an item stays drawn until it is wholly off screen */
const REACH: Record<Kind, number> = {
  bush: 80,
  tree: 140,
  farmer: 60,
  marker: 24,
};

function Roadside(props: { item: Item; travel: number; view?: Span }) {
  const it = props.item;
  const size = it.kind === "bush" ? 0.9 + (it.v % 3) * 0.1 : 1;
  const flip = it.kind === "bush" && it.v % 2 ? -1 : 1;
  const spot = createMemo(() => {
    const z = wrap(it.z0, props.travel);
    const p = project(it.X, z);
    const s = SCALE[it.kind] * p.k * size;
    const reach = REACH[it.kind] * s;
    const shown = !props.view || (p.x + reach > props.view.left && p.x - reach < props.view.right);
    return { z, x: p.x, y: p.y, s, shown };
  });
  const transform = () => {
    const { x, y, s, shown } = spot();
    return shown ? `translate(${x} ${y}) scale(${s * flip} ${s})` : undefined;
  };
  return (
    <g
      transform={transform()}
      opacity={clamp((Z_NEAR + SPAN - spot().z) / 10)}
      display={spot().shown ? undefined : "none"}
    >
      {it.kind === "bush" && <CoffeeBush x={0} y={0} />}
      {it.kind === "tree" && <Tree x={0} y={0} delay={it.v * -0.7} />}
      {it.kind === "farmer" && <Farmer />}
      {it.kind === "marker" && <Marker />}
    </g>
  );
}

function Dash(props: { z0: number; travel: number }) {
  const d = () => {
    const z = wrap(props.z0, props.travel);
    const far = z + 0.7;
    return `M${pt(-0.025, z)} L${pt(0.025, z)} L${pt(0.025, far)} L${pt(-0.025, far)} Z`;
  };
  return <path d={d()} fill={P.roadDash} />;
}

/** Hazy Saigon skyline where the road meets the horizon; the near hills hide its base */
const BLOCKS_BACK = [
  [796, 22, 352], [832, 26, 340], [858, 18, 330], [904, 24, 336], [990, 28, 332], [1030, 20, 346], [1062, 30, 356],
];
const BLOCKS_FRONT = [
  [804, 14, 364], [820, 18, 350], [842, 22, 336], [900, 20, 344], [924, 16, 326],
  [978, 22, 340], [1004, 18, 352], [1026, 26, 334], [1058, 16, 360], [1080, 20, 370],
];

function Skyline() {
  return (
    <g>
      <g fill={P.towerBack}>
        {BLOCKS_BACK.map(([x, w, top]) => (
          <rect x={x} y={top} width={w} height={400 - top} />
        ))}
      </g>
      <g fill={P.towerFront}>
        {BLOCKS_FRONT.map(([x, w, top]) => (
          <rect x={x} y={top} width={w} height={400 - top} />
        ))}
        <path d="M947 400 V 300 H 950 V 280 H 953 V 264 H 956 V 252 L 960 228 L 964 252 V 264 H 967 V 280 H 970 V 300 H 973 V 400 Z" />
        <path d="M869 400 L 871 312 Q 880 298 889 312 L 891 400 Z" />
        <ellipse cx="888" cy="318" rx="9" ry="2.5" />
        <path d="M880 304 V 290 M 1038 334 V 298 M 1028 300 H 1068 M 1062 300 V 312" stroke={P.towerFront} stroke-width="2" />
      </g>
      <path d="M953 300 H 967 M 953 320 H 967 M 953 340 H 967 M 874 330 H 886 M 874 350 H 886" stroke={P.towerWindow} stroke-width="2" />
    </g>
  );
}

function Tyre(props: { x: number; roll: number }) {
  const treads = () =>
    Array.from({ length: 5 }, (_, i) => -52 + ((i * 12 + props.roll) % 60)).filter(
      (y) => y > -52 && y < -4,
    );
  return (
    <g transform={`translate(${props.x} 0)`}>
      <rect x="-19" y="-56" width="38" height="56" rx="10" fill={C.slate} />
      {treads().map((y) => (
        <path
          d={`M-13 ${y} H 13`}
          stroke={P.tread}
          stroke-width="3"
          stroke-linecap="round"
        />
      ))}
    </g>
  );
}

/** Where the van's headlights sit, and how far up the road their beams reach */
const BEAM = { X: 0.13, zNear: 1.6, zFar: 5.6 };
const beamSamples = [1.6, 2, 2.5, 3.1, 3.9, 4.7, 5.6];

/** One headlight's pool of light on the road, spreading as it reaches ahead */
const beamPath = (side: number) => {
  const edge = (out: number) =>
    beamSamples.map((z) => {
      const t = z - BEAM.zNear;
      return pt(side * BEAM.X * (1 + 0.35 * t) + out * (0.07 + 0.08 * t), z);
    });
  return `M${edge(-1).join(" L")} L${edge(1).reverse().join(" L")} Z`;
};
const BEAMS = [beamPath(-1), beamPath(1)];

/**
 * Night only: headlight beams lighting the road ahead of the van. They pitch
 * with the suspension, reaching further as the nose lifts, and fade as the
 * camera zooms into the rear window.
 */
function Headlights(props: { u: number }) {
  const bob = () => vanBob(props.u);
  const near = project(0, BEAM.zNear);
  const far = project(0, BEAM.zFar);
  return (
    <g opacity={1 - range(props.u, 0.3, 0.45)}>
      <defs>
        <linearGradient id="plant-beam" gradientUnits="userSpaceOnUse" x1="0" y1={near.y} x2="0" y2={far.y}>
          <stop offset="0" stop-color={P.beam} stop-opacity="0.8" />
          <stop offset="0.55" stop-color={P.beam} stop-opacity="0.4" />
          <stop offset="1" stop-color={P.beam} stop-opacity="0" />
        </linearGradient>
        <radialGradient id="plant-beam-haze">
          <stop offset="0" stop-color={P.beam} stop-opacity="0.35" />
          <stop offset="1" stop-color={P.beam} stop-opacity="0" />
        </radialGradient>
      </defs>
      <g transform={`translate(0 ${bob() * 1.6})`}>
        <ellipse cx={centreX(3)} cy={project(0, 3).y - 20} rx="190" ry="90" fill="url(#plant-beam-haze)" />
        {BEAMS.map((d) => (
          <path d={d} fill="url(#plant-beam)" />
        ))}
      </g>
    </g>
  );
}

function VanRear(props: { travel: number; u: number }) {
  const roll = () => (props.travel * 90) % 12;
  const bob = () => vanBob(props.u);
  const settle = () => 1 - range(props.u, 0.26, 0.36);
  /** Roof load lags the body and rocks a little on its straps */
  const load = (i: number) => {
    const t = props.travel;
    const y = 1.6 * Math.sin(t * 16 - 0.9 + i);
    const tilt = 2.2 * Math.sin(t * 11 + i * 2.1);
    return `translate(0 ${settle() * y}) rotate(${settle() * tilt})`;
  };
  return (
    <g transform={`translate(${VAN_ANCHOR_X} ${VAN_Y})`}>
      <Shadow y={2} w={264 + bob() * 3} ry={13} />
      <Tyre x={-76} roll={roll()} />
      <Tyre x={76} roll={roll()} />
      <g transform={`translate(0 ${bob()})`}>
        <circle class="puff" cx="-70" cy="-30" r="10" fill={C.cream} />
        <circle
          class="puff"
          style={{ "--delay": "-0.8s" }}
          cx="-66"
          cy="-34"
          r="9"
          fill={C.cream}
        />
        <path
          d="M-104 -188 H 104 M -80 -188 V -180 M 80 -188 V -180"
          stroke={C.slate}
          stroke-width="5"
          stroke-linecap="round"
        />
        {[-58, 0, 58].map((x, i) => (
          <g transform={`translate(${x} -188)`}>
            <rect
              x="-26"
              y="-30"
              width="52"
              height="30"
              rx="14"
              fill={P.luggage}
              stroke={P.luggageEdge}
              stroke-width="3"
              transform={load(i)}
            />
          </g>
        ))}
        <path
          d="M-98 -38 C -106 -38 -112 -46 -112 -58 V -158 C -112 -172 -100 -182 -84 -182 H 84 C 100 -182 112 -172 112 -158 V -58 C 112 -46 106 -38 98 -38 Z"
          fill={C.yellow}
          stroke={C.slate}
          stroke-width="5"
        />
        <rect x="-102" y="-100" width="204" height="12" fill={C.red} />
        <text
          x="0"
          y="-108"
          text-anchor="middle"
          font-family="Yellowtail, cursive"
          font-size="20"
          fill={C.red}
        >
          Sàigòn Corner
        </text>
        <rect
          x={VAN_WINDOW.x}
          y={VAN_WINDOW.y}
          width={VAN_WINDOW.w}
          height={VAN_WINDOW.h}
          rx="10"
          fill={C.sky}
          stroke={C.slate}
          stroke-width="4"
        />
        <path
          d={`M${VAN_WINDOW.x + 18} ${VAN_WINDOW.y + VAN_WINDOW.h - 6} l 18 ${12 - VAN_WINDOW.h}`}
          stroke={C.white}
          stroke-width="7"
          opacity="0.5"
          stroke-linecap="round"
        />
        <rect x="-96" y="-82" width="30" height="20" rx="6" fill={P.tailLight} stroke={C.slate} stroke-width="3" />
        <rect x="66" y="-82" width="30" height="20" rx="6" fill={P.tailLight} stroke={C.slate} stroke-width="3" />
        <rect x="-30" y="-78" width="60" height="22" rx="4" fill={C.cream} stroke={C.slate} stroke-width="3" />
        <text
          x="0"
          y="-61"
          text-anchor="middle"
          font-family="Fredoka, sans-serif"
          font-weight="600"
          font-size="13"
          fill={C.slate}
        >
          49C·1975
        </text>
        <rect x="-116" y="-46" width="232" height="14" rx="7" fill={C.slate} />
      </g>
    </g>
  );
}

export function Plantation(props: ArtProps) {
  createDrive(() => props.u);

  return (
    <g>
      <defs>
        <linearGradient id="plant-sky" gradientUnits="userSpaceOnUse" x1="0" y1="-300" x2="0" y2={HORIZON}>
          <stop offset="0" stop-color={P.skyTop} />
          <stop offset="1" stop-color={P.skyHorizon} />
        </linearGradient>
        <linearGradient id="plant-ground" gradientUnits="userSpaceOnUse" x1="0" y1={HORIZON} x2="0" y2="900">
          <stop offset="0" stop-color={P.grass} />
          <stop offset="1" stop-color={P.grassDeep} />
        </linearGradient>
        <linearGradient id="plant-road" gradientUnits="userSpaceOnUse" x1="0" y1={HORIZON} x2="0" y2="900">
          <stop offset="0" stop-color={P.road} />
          <stop offset="1" stop-color={P.roadNear} />
        </linearGradient>
        <linearGradient id="plant-mist" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color={P.mist} stop-opacity="0" />
          <stop offset="0.5" stop-color={P.mist} stop-opacity="0.7" />
          <stop offset="1" stop-color={P.mist} stop-opacity="0" />
        </linearGradient>
      </defs>

      <rect x="-400" y="-1200" width="2400" height="3400" fill="url(#plant-sky)" />
      {!night() && (
        <g>
          <circle cx={SUN.x} cy={SUN.y} r="96" fill={C.sunHalo} opacity="0.4" />
          <circle cx={SUN.x} cy={SUN.y} r="58" fill={C.sun} />
        </g>
      )}
      <Cloud x={560} y={120} s={0.75} delay={-4} />
      <Cloud x={1000} y={200} s={0.55} delay={-12} />
      <Bird x={700} y={180} />
      <Bird x={745} y={200} s={0.8} delay={-0.4} />

      <path
        d="M-200 330 C 60 250 260 230 460 290 C 620 336 720 250 900 260 C 1080 270 1180 330 1360 280 C 1520 236 1680 290 1800 320 V 460 H -200 Z"
        fill={P.farHills}
      />
      <Skyline />
      <path
        d="M-200 372 C 120 320 360 330 600 360 C 760 380 860 396 920 398 C 1000 396 1120 350 1300 336 C 1500 322 1680 352 1800 366 V 460 H -200 Z"
        fill={P.grass}
      />
      <path
        d="M-120 378 C 120 344 360 350 580 372 M 1180 352 C 1360 336 1560 344 1760 366 M -80 392 C 180 370 400 374 640 388 M 1100 374 C 1300 360 1520 362 1720 380"
        stroke={P.hillLine}
        stroke-width="4"
        fill="none"
        stroke-linecap="round"
      />

      <rect x="-400" y={HORIZON} width="2400" height="900" fill="url(#plant-ground)" />
      {ROWS.flatMap((X) => [
        <path d={band(-X - 0.2, -X + 0.2)} fill={P.furrow} opacity="0.35" />,
        <path d={band(X - 0.2, X + 0.2)} fill={P.furrow} opacity="0.35" />,
      ])}

      <path d={band(-ROAD - 0.08, ROAD + 0.08)} fill={P.roadEdge} />
      <path d={band(-ROAD, ROAD)} fill="url(#plant-road)" />
      <path d={band(-0.32, -0.22)} fill={P.ruts} opacity="0.45" />
      <path d={band(0.22, 0.32)} fill={P.ruts} opacity="0.45" />
      {dashes.map((z0) => (
        <Dash z0={z0} travel={travel()} />
      ))}
      <rect x="-400" y={HORIZON - 60} width="2400" height="110" fill="url(#plant-mist)" />

      {night() && <Headlights u={props.u} />}

      {items.map((item) => (
        <Roadside item={item} travel={travel()} view={props.view} />
      ))}

      <VanRear travel={travel()} u={props.u} />
    </g>
  );
}

export function PlantationFront(props: ArtProps) {
  return (
    <g>
      <rect
        x={VAN_ANCHOR_X + VAN_WINDOW.x}
        y={VAN_Y + VAN_WINDOW.y + vanBob(props.u)}
        width={VAN_WINDOW.w}
        height={VAN_WINDOW.h}
        rx="10"
        fill="none"
        stroke={C.slate}
        stroke-width="4"
      />
      <SkyToggle x={SUN.x} y={SUN.y} r={80} />
    </g>
  );
}

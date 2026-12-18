import type { JSX } from '@solidjs/web'

/**
 * `u` is the scene's local camera position: 0 when the scene is framed,
 * 0→1 while the camera leaves it, and -1→0 while it is seen through the
 * previous scene's portal.
 */
export type ArtProps = {
  u: number
  /** Stretch of scene x on screen this frame, after cropping, the camera and any portal */
  view?: Span
}
export type Span = { left: number; right: number }
export type Art = (props: ArtProps) => JSX.Element

/** Rounded rectangle in the 1600×900 scene space */
export type Box = { x: number; y: number; w: number; h: number; r?: number }

export type ZoomTransition = {
  kind: 'zoom'
  /** Scale at which the portal covers the whole viewBox */
  zoom: number
  /** Fraction of the transition spent animating before the camera moves */
  delay: number
  portal: (u: number) => Box
  /** Drawn over the portal, under the scene's front layer */
  Tint?: (props: { u: number }) => JSX.Element
}

export type SnapTransition = {
  kind: 'snap'
  /**
   * Before the flash the camera zooms to `zoom` on the point x, y, carrying it
   * to `to` on screen, and holds once the transition is `by` of the way through.
   */
  focus?: { x: number; y: number; zoom: number; to: { x: number; y: number }; by: number }
}

export type SceneDef = {
  id: string
  nav: string
  Art: Art
  /** Parts drawn in front of the portal, such as the door leaf */
  Front?: Art
  /** Lights drawn over the back layer at night only, such as the moon and stars */
  Glow?: Art
  transition?: ZoomTransition | SnapTransition
  /** Scene x to pan to the middle when a narrow screen crops the sides, such as where a character stands */
  centre?: number
  /** Scene units to raise the camera by on portrait screens, showing more above and less floor */
  raise?: number
  /** Scroll needed to move on from this scene, relative to the others */
  scroll?: number
  /**
   * Moving on from this scene, the camera stops `at` this far through the
   * transition and waits `ms` once it has settled before carrying on.
   */
  hold?: Hold
  copy: {
    eyebrow: string
    title: string
    body: string
    /** Button under the copy that opens the menu on one of its tabs */
    action?: { label: string; opens: MenuTab }
  }
}

export type MenuTab = 'menu' | 'drinks'

export type Hold = { at: number; ms: number }

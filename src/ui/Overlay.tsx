import { createSignal, onSettled, Show } from 'solid-js'
import { clamp } from '../journey/math'
import { scenes } from '../journey/scenes'
import type { MenuTab } from '../journey/types'
import { night, toggleNight } from '../theme'

const FADE = 1 / 3

/** How far into leaving a scene its card is gone; before a snap's zoom settles, so the card is clear of it */
const fadeOut = (index: number) => {
  const t = scenes[index]!.transition
  return t?.kind === 'snap' && t.focus ? t.focus.by * 0.75 : FADE
}

const visibility = (position: number, index: number) => {
  const d = position - index
  return clamp(1 - Math.abs(d) / (d > 0 ? fadeOut(index) : FADE))
}

export type Panel = MenuTab | 'directions' | 'hours'

const panels: { id: Panel; label: string; icon: string }[] = [
  { id: 'menu', label: 'Menu', icon: 'M3 10 H 17 C 17 14 14 17 10 17 C 6 17 3 14 3 10 Z M 7 7 L 9 2 M 11 7 L 13 2' },
  { id: 'directions', label: 'Directions', icon: 'M10 18 C 6 13 4 10 4 7.5 A 6 6 0 0 1 16 7.5 C 16 10 14 13 10 18 Z M 10 5.5 A 2 2 0 1 0 10.01 5.5' },
  { id: 'hours', label: 'Opening times', icon: 'M10 2.5 A 7.5 7.5 0 1 0 10.01 2.5 M 10 6 V 10 L 13 12' },
]

const SUN_ICON =
  'M12 7.5 A 4.5 4.5 0 1 0 12.01 7.5 M12 2 V 4 M12 20 V 22 M2 12 H 4 M20 12 H 22 M4.9 4.9 L 6.3 6.3 M17.7 17.7 L 19.1 19.1 M4.9 19.1 L 6.3 17.7 M17.7 6.3 L 19.1 4.9'
const MOON_ICON = 'M20 14.5 A 8 8 0 1 1 9.5 4 A 6.5 6.5 0 0 0 20 14.5 Z'

export function SiteHeader(props: { goTo: (index: number) => void; onOpen: (panel: Panel) => void }) {
  const [open, setOpen] = createSignal(false)
  let root: HTMLDivElement | undefined

  onSettled(() => {
    const dismiss = (e: Event) => {
      if (!root?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    window.addEventListener('wheel', dismiss, { passive: true })
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      window.removeEventListener('wheel', dismiss)
      window.removeEventListener('keydown', onKey)
    }
  })

  const choose = (panel: Panel) => {
    setOpen(false)
    props.onOpen(panel)
  }

  return (
    <header class="site-header">
      <button type="button" class="brand" onClick={() => props.goTo(0)} aria-label="Sàigòn Corner, back to the start">
        <img src="/logo.png" alt="" width="72" height="72" />
      </button>
      <div class="header-actions">
        <button
          type="button"
          class="pill-button pill-button--light theme-toggle"
          onClick={toggleNight}
          aria-label={night() ? 'Switch to day' : 'Switch to night'}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={night() ? MOON_ICON : SUN_ICON} />
          </svg>
        </button>
        <div class="header-menu" ref={root}>
          <button
            type="button"
            class={{ 'pill-button': true, 'header-menu__toggle': true, 'is-open': open() }}
            aria-expanded={open() ? 'true' : 'false'}
            aria-controls="header-menu-list"
            onClick={() => setOpen((o) => !o)}
          >
            Menu
            <svg class="header-menu__chevron" viewBox="0 0 12 8" aria-hidden="true">
              <path d="M1.5 1.5 L 6 6 L 10.5 1.5" />
            </svg>
          </button>
          <Show when={open()}>
            <ul id="header-menu-list" class="header-menu__list">
              {panels.map((p) => (
                <li>
                  <button type="button" class="header-menu__item" onClick={() => choose(p.id)}>
                    <svg viewBox="0 0 20 20" aria-hidden="true">
                      <path d={p.icon} />
                    </svg>
                    {p.label}
                  </button>
                </li>
              ))}
            </ul>
          </Show>
        </div>
      </div>
    </header>
  )
}

export function SceneCopy(props: { position: number; onOpen: (tab: MenuTab) => void }) {
  return (
    <div class="copy-layer">
      {scenes.map((scene, i) => (
        <article
          class="copy-card"
          data-scene={scene.id}
          style={{
            opacity: visibility(props.position, i),
            transform: `translateY(${(props.position - i) * -48}px)`,
            'pointer-events': visibility(props.position, i) > 0.5 ? 'auto' : 'none',
          }}
          aria-hidden={visibility(props.position, i) > 0.5 ? 'false' : 'true'}
        >
          <p class="copy-card__eyebrow">{scene.copy.eyebrow}</p>
          <h2 class="copy-card__title">{scene.copy.title}</h2>
          <p class="copy-card__body">{scene.copy.body}</p>
          {scene.copy.action && (
            <div class="copy-card__actions">
              <button type="button" class="pill-button" onClick={() => props.onOpen(scene.copy.action!.opens)}>
                {scene.copy.action.label}
              </button>
            </div>
          )}
        </article>
      ))}
    </div>
  )
}

export function SceneNav(props: { position: number; goTo: (index: number) => void }) {
  const active = () => Math.round(props.position)
  let nav: HTMLElement | undefined
  /** Each pill's centre from the nav's inner left edge, so the progress line runs dot to dot */
  const [centres, setCentres] = createSignal<number[]>([])
  onSettled(() => {
    const observer = new ResizeObserver(() => {
      const left = nav!.getBoundingClientRect().left + nav!.clientLeft
      setCentres(
        [...nav!.querySelectorAll('.scene-nav__item')].map((pill) => {
          const r = pill.getBoundingClientRect()
          return r.left + r.width / 2 - left
        }),
      )
    })
    observer.observe(nav!)
    return () => observer.disconnect()
  })

  const track = () => {
    const c = centres()
    return c.length < 2 ? undefined : { left: `${c[0]}px`, right: 'auto', width: `${c.at(-1)! - c[0]!}px` }
  }
  /** Share of the track filled: the line ends under the current pill's dot, and moves between dots as you scroll */
  const filled = () => {
    const c = centres()
    if (c.length < 2) return props.position / (scenes.length - 1)
    const i = clamp(Math.floor(props.position), 0, c.length - 2)
    const x = c[i]! + (c[i + 1]! - c[i]!) * clamp(props.position - i)
    return (x - c[0]!) / (c.at(-1)! - c[0]!)
  }

  return (
    <nav class="scene-nav" aria-label="Jump to a scene" ref={nav}>
      <div class="scene-nav__track" style={track()} aria-hidden="true">
        <div class="scene-nav__fill" style={{ transform: `scaleX(${filled()})` }} />
      </div>
      {scenes.map((scene, i) => (
        <button
          type="button"
          class={{ 'scene-nav__item': true, 'is-active': active() === i, 'is-visited': i < active() }}
          aria-current={active() === i ? 'step' : undefined}
          onClick={() => props.goTo(i)}
        >
          <span class="scene-nav__dot" />
          <span class="scene-nav__label">{scene.nav}</span>
        </button>
      ))}
    </nav>
  )
}

export function ScrollHint(props: { position: number }) {
  return (
    <div class="scroll-hint" style={{ opacity: clamp(1 - props.position * 6) }} aria-hidden="true">
      <span class="scroll-hint__mouse">
        <span />
      </span>
      Scroll to step inside
    </div>
  )
}

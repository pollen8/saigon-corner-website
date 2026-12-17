import { onSettled, type ParentProps } from 'solid-js'

type Content = ParentProps['children']

/**
 * Modal card over the scene; closes on Escape, the × button or a click outside.
 * The header sits centred in a bar with the close button that stays put as the card scrolls.
 */
export function Sheet(props: ParentProps<{ label: string; onClose: () => void; class?: string; header?: Content }>) {
  let closeButton: HTMLButtonElement | undefined

  onSettled(() => {
    closeButton?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') props.onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div class="menu-backdrop" onClick={(e) => e.target === e.currentTarget && props.onClose()}>
      <section class={`menu-sheet ${props.class ?? ''}`} role="dialog" aria-modal="true" aria-label={props.label}>
        <div class="menu-sheet__scroll">
          <div class="menu-sheet__bar">
            <span aria-hidden="true" />
            <div class="menu-sheet__bar-main">{props.header}</div>
            <button type="button" class="menu-sheet__close" ref={closeButton} onClick={props.onClose} aria-label={`Close ${props.label.toLowerCase()}`}>
              ×
            </button>
          </div>
          {props.children}
        </div>
      </section>
    </div>
  )
}

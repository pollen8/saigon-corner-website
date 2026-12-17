import { createSignal } from 'solid-js'
import { drinks, menu, type MenuSection } from '../data/menu'
import type { MenuTab } from '../journey/types'
import { Sheet } from './Sheet'

function Section(props: { section: MenuSection }) {
  const section = props.section
  return (
    <div class="menu-section">
      <h3 class="menu-section__title">
        {section.title}
        {section.glutenFree && (
          <span class="badge" title="Gluten free">
            GF
          </span>
        )}
      </h3>
      {section.description && <p class="menu-section__desc">{section.description}</p>}
      <ul class="menu-items">
        {section.items.map((item) => (
          <li class="menu-item">
            <span class="menu-item__name">
              {item.name}
              {item.vegan && <span class="menu-item__ve"> (Ve)</span>}
            </span>
            <span class="menu-item__dots" aria-hidden="true" />
            <span class="menu-item__price">{item.price}</span>
            {item.note && <span class="menu-item__note">{item.note}</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}

const tabs: { id: MenuTab; label: string; sections: MenuSection[]; footer: string }[] = [
  { id: 'menu', label: 'Menu', sections: menu, footer: 'All our meat is supplied by local butchers.' },
  {
    id: 'drinks',
    label: 'Drinks',
    sections: drinks,
    footer: 'Our coffee is sourced and imported directly from our family’s plantation in Gia Lai, Vietnam.',
  },
]

export function MenuSheet(props: { tab: MenuTab; onClose: () => void }) {
  const [tab, setTab] = createSignal(props.tab)
  const current = () => tabs.find((t) => t.id === tab())!
  let panel: HTMLDivElement | undefined

  const select = (id: MenuTab, focus = false) => {
    setTab(id)
    panel?.closest('.menu-sheet__scroll')?.scrollTo({ top: 0 })
    if (focus) document.getElementById(`menu-tab-${id}`)?.focus()
  }
  /** Arrow keys move between tabs, as in the WAI-ARIA tabs pattern */
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    const i = tabs.findIndex((t) => t.id === tab())
    select(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]!.id, true)
  }

  return (
    <Sheet
      label="Menu"
      onClose={props.onClose}
      header={
        <div class="menu-tabs" role="tablist" aria-label="Menu" onKeyDown={onKeyDown}>
          {tabs.map((t) => (
            <button
              type="button"
              role="tab"
              id={`menu-tab-${t.id}`}
              class={{ 'menu-tabs__tab': true, 'is-active': tab() === t.id }}
              aria-selected={tab() === t.id ? 'true' : 'false'}
              aria-controls="menu-tab-panel"
              tabindex={tab() === t.id ? 0 : -1}
              onClick={() => select(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      }
    >
      <div id="menu-tab-panel" role="tabpanel" aria-labelledby={`menu-tab-${tab()}`} ref={panel}>
        {current().sections.map((section) => (
          <Section section={section} />
        ))}
        <p class="menu-sheet__footer">{current().footer}</p>
      </div>
    </Sheet>
  )
}

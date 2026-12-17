import { createSignal, flush } from 'solid-js'
import { reducedMotion } from './journey/motion'

const KEY = 'saigon-corner:theme'

function stored() {
  try {
    return localStorage.getItem(KEY) === 'dark'
  } catch {
    return false
  }
}

const [isNight, setNight] = createSignal(stored())
document.documentElement.dataset.theme = isNight() ? 'dark' : 'light'

/** Night mode: dark UI, and the scenes after dark. Remembered between visits. */
export const night = isNight

/** Switches between day and night, crossfading the whole page where the browser can */
export function toggleNight() {
  const next = !isNight()
  const apply = () => {
    setNight(next)
    flush()
    document.documentElement.dataset.theme = next ? 'dark' : 'light'
    try {
      localStorage.setItem(KEY, next ? 'dark' : 'light')
    } catch {
      // Private browsing can refuse storage; the switch still works for this visit
    }
  }
  if (reducedMotion() || !document.startViewTransition) apply()
  else document.startViewTransition(apply)
}

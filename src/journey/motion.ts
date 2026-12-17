import { createSignal } from 'solid-js'

const query = window.matchMedia('(prefers-reduced-motion: reduce)')
const [reduced, setReduced] = createSignal(query.matches)
query.addEventListener('change', (e) => setReduced(e.matches))

/** Whether the visitor has asked for less motion. Follows the system setting live. */
export const reducedMotion = reduced

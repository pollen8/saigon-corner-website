import { createSignal, Show } from 'solid-js'
import { createCamera } from './journey/createCamera'
import { scenes } from './journey/scenes'
import { Stage } from './journey/Stage'
import { DirectionsSheet, HoursSheet } from './ui/InfoSheets'
import { MenuSheet } from './ui/MenuSheet'
import { SceneCopy, SceneNav, ScrollHint, SiteHeader, type Panel } from './ui/Overlay'
import './App.css'

function App() {
  const [panel, setPanel] = createSignal<Panel | null>(null)
  const close = () => setPanel(null)
  const camera = createCamera(
    scenes.map((s) => s.scroll ?? 1),
    () => panel() !== null,
    scenes.map((s) => s.hold),
  )

  return (
    <main class="journey">
      <Stage position={camera.position()} />
      <SceneCopy position={camera.position()} onOpen={setPanel} />
      <ScrollHint position={camera.position()} />
      <SiteHeader goTo={camera.goTo} onOpen={setPanel} />
      <SceneNav position={camera.position()} goTo={camera.jumpTo} />
      <Show when={panel() === 'menu' || panel() === 'drinks'}>
        <MenuSheet tab={panel() === 'drinks' ? 'drinks' : 'menu'} onClose={close} />
      </Show>
      <Show when={panel() === 'directions'}>
        <DirectionsSheet onClose={close} />
      </Show>
      <Show when={panel() === 'hours'}>
        <HoursSheet onClose={close} />
      </Show>
    </main>
  )
}

export default App

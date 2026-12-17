import { address, directions, openingHours } from '../data/info'
import { Sheet } from './Sheet'

/** "11:00" as "11am", "21:30" as "9:30pm" */
function formatTime(time: string) {
  const [h, m] = time.split(':').map(Number) as [number, number]
  const hour = h % 12 || 12
  return `${hour}${m ? `:${String(m).padStart(2, '0')}` : ''}${h < 12 ? 'am' : 'pm'}`
}

/** Weekday name and minutes past midnight at the shop, whatever the visitor's time zone */
function shopNow() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date())
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return { day: get('weekday'), minutes: Number(get('hour')) * 60 + Number(get('minute')) }
}

const toMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number) as [number, number]
  return h * 60 + m
}

function SheetHeader(props: { script: string; title: string }) {
  return (
    <header class="menu-sheet__header">
      <p class="menu-sheet__script">{props.script}</p>
      <h2 class="menu-sheet__title">{props.title}</h2>
    </header>
  )
}

export function DirectionsSheet(props: { onClose: () => void }) {
  return (
    <Sheet
      label="Directions"
      onClose={props.onClose}
      class="info-sheet"
      header={<SheetHeader script="Come and find us" title="Directions" />}
    >
      <address class="info-sheet__address">
        <strong>Sàigòn Corner</strong>
        {address.map((line) => (
          <span>{line}</span>
        ))}
      </address>
      <div class="info-sheet__actions">
        <a class="pill-button" href={directions.google} target="_blank" rel="noopener">
          Google Maps
        </a>
        <a class="pill-button pill-button--light" href={directions.apple} target="_blank" rel="noopener">
          Apple Maps
        </a>
      </div>
    </Sheet>
  )
}

export function HoursSheet(props: { onClose: () => void }) {
  const now = shopNow()
  const todayHours = openingHours.find((d) => d.day === now.day)
  const openNow =
    !!todayHours?.open &&
    !!todayHours.close &&
    now.minutes >= toMinutes(todayHours.open) &&
    now.minutes < toMinutes(todayHours.close)

  return (
    <Sheet
      label="Opening times"
      onClose={props.onClose}
      class="info-sheet"
      header={<SheetHeader script="Pull up a stool" title="Opening times" />}
    >
      <p class={{ 'info-sheet__status': true, 'is-open': openNow }}>{openNow ? 'Open now' : 'Closed now'}</p>
      <table class="info-sheet__hours">
        <tbody>
          {openingHours.map((d) => (
            <tr class={{ 'is-today': d.day === now.day }}>
              <th scope="row">{d.day}</th>
              <td>{d.open && d.close ? `${formatTime(d.open)} – ${formatTime(d.close)}` : 'Closed'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Sheet>
  )
}

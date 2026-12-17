export const address = ['16 George Street', 'Stroud', 'GL5 3DY']

const destination = encodeURIComponent(`Sàigòn Corner, ${address.join(', ')}`)
export const directions = {
  google: `https://www.google.com/maps/dir/?api=1&destination=${destination}`,
  apple: `https://maps.apple.com/?daddr=${destination}`,
}

export type OpeningDay = { day: string; open?: string; close?: string }

/** Monday first, 24-hour times. PLACEHOLDER: replace with the real hours before going live. */
export const openingHours: OpeningDay[] = [
  { day: 'Monday' },
  { day: 'Tuesday', open: '11:00', close: '21:00' },
  { day: 'Wednesday', open: '11:00', close: '21:00' },
  { day: 'Thursday', open: '11:00', close: '21:00' },
  { day: 'Friday', open: '11:00', close: '21:00' },
  { day: 'Saturday', open: '11:00', close: '21:00' },
  { day: 'Sunday', open: '11:00', close: '16:00' },
]

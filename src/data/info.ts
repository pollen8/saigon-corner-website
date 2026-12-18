export const address = ['16 George Street', 'Stroud', 'GL5 3DY']

const destination = encodeURIComponent(`Sàigòn Corner, ${address.join(', ')}`)
export const directions = {
  google: `https://www.google.com/maps/dir/?api=1&destination=${destination}`,
  apple: `https://maps.apple.com/?daddr=${destination}`,
}

export type OpeningDay = { day: string; open?: string; close?: string }

/** Monday first, 24-hour times */
export const openingHours: OpeningDay[] = [
  { day: 'Monday', open: '11:00', close: '15:30' },
  { day: 'Tuesday', open: '11:00', close: '15:30' },
  { day: 'Wednesday', open: '11:00', close: '15:30' },
  { day: 'Thursday', open: '11:00', close: '15:30' },
  { day: 'Friday', open: '11:00', close: '15:30' },
  { day: 'Saturday', open: '09:00', close: '15:30' },
  { day: 'Sunday' },
]

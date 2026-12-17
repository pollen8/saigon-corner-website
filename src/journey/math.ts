export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v))

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export const smooth = (t: number) => {
  const x = clamp(t)
  return x * x * (3 - 2 * x)
}

/** Maps u from [a, b] onto [0, 1], clamped */
export const range = (u: number, a: number, b: number) => clamp((u - a) / (b - a))

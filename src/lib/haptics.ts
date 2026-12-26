/** Vibración corta (si el dispositivo la admite y está activada en ajustes) */
let enabled = true

export const setHaptics = (on: boolean) => {
  enabled = on
}

export function buzz(pattern: number | number[] = 12) {
  if (enabled) navigator.vibrate?.(pattern)
}

export const BUZZ = {
  tap: 12,
  hit: 30,
  banish: [60, 40, 120],
  win: [100, 60, 100, 60, 300],
}

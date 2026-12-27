/** Pixels of the canvas for one pixel of the page. The painted lines of the plate need no more than this. */
export const FULL_SHARPNESS = 2.5
const LOWEST_SHARPNESS = 1.4
/** At 60 frames a second one takes 17 ms; anything above this missed its turn. */
const LATE_MS = 24
/** A longer gap is a pause between two movements, not a slow frame. */
const PAUSE_MS = 250

export type Pace = { sharpness: number; late: number }

/** A phone that cannot keep up draws fewer pixels while the plate moves. Once it stops, the picture is sharp again. */
export function keepPace({ sharpness, late }: Pace, gap: number): Pace {
  if (gap > PAUSE_MS) return { sharpness, late }
  if (gap < LATE_MS) return { sharpness, late: Math.max(0, late - 0.25) }
  if (late < 5) return { sharpness, late: late + 1 }
  return { sharpness: Math.max(LOWEST_SHARPNESS, sharpness * 0.75), late: 0 }
}

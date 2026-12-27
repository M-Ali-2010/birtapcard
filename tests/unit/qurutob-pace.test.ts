import { describe, expect, it } from 'vitest'
import { FULL_SHARPNESS, keepPace, type Pace } from '../../components/restaurant/qurutob/pace'

const after = (gaps: number[], from: Pace = { sharpness: FULL_SHARPNESS, late: 0 }) => gaps.reduce(keepPace, from)
const frames = (count: number, gap: number) => Array.from({ length: count }, () => gap)

describe('sharpness of the lit plate while it moves', () => {
  it('stays full on a phone that keeps up', () => {
    expect(after(frames(300, 16.7)).sharpness).toBe(FULL_SHARPNESS)
  })

  it('gives up pixels, not frames, on a phone that does not', () => {
    const soon = after(frames(8, 45)).sharpness
    expect(soon).toBeLessThan(FULL_SHARPNESS)
    expect(after(frames(60, 45)).sharpness).toBeLessThan(soon)
  })

  it('never becomes a blur', () => {
    expect(after(frames(1000, 80)).sharpness).toBeGreaterThanOrEqual(1.4)
  })

  it('does not punish a hiccup, or the pause between two movements', () => {
    expect(after([...frames(20, 16.7), 60, ...frames(20, 16.7), 50, ...frames(20, 16.7), 48]).sharpness).toBe(FULL_SHARPNESS)
    expect(after(frames(30, 4000)).sharpness).toBe(FULL_SHARPNESS)
  })
})

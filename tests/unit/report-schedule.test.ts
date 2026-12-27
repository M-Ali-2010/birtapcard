import { describe, expect, it } from 'vitest'
import { isReportDue } from '@/lib/telegram/report-schedule'

/** A moment in December 2026 on a Tashkent clock (UTC+5). */
const at = (day: number, hour: number, minute = 0) => Date.UTC(2026, 11, day, hour - 5, minute)

/** Runs the job at each moment and returns the moments when the report went out. */
function run(moments: number[], options: { reportHour: number; hourly: boolean; lastSentAt?: number }) {
  let lastSentAt = options.lastSentAt ?? null
  return moments.filter((now) => {
    const due = isReportDue({ now, lastSentAt, reportHour: options.reportHour, hourly: options.hourly })
    if (due) lastSentAt = now
    return due
  })
}

const everyHour = (fromDay: number, toDay: number) =>
  Array.from({ length: (toDay - fromDay + 1) * 24 }, (_, index) => at(fromDay, index))

describe('daily report with one run a day (Vercel Hobby)', () => {
  const mornings = Array.from({ length: 10 }, (_, index) => at(index + 1, 8))

  it.each([8, 9, 20])('reaches a venue that chose %i:00 every day, not every other day', (reportHour) => {
    expect(run(mornings, { reportHour, hourly: false })).toEqual(mornings)
  })

  it('does not skip a day when the run is almost an hour late once', () => {
    const uneven = [at(1, 8, 59), at(2, 8, 1), at(3, 8, 40)]
    expect(run(uneven, { reportHour: 8, hourly: false })).toEqual(uneven)
  })

  it('sends nothing on a repeated run the same day', () => {
    expect(run([at(1, 8), at(1, 8, 30), at(1, 23)], { reportHour: 8, hourly: false })).toEqual([at(1, 8)])
  })
})

describe('daily report with an hourly run', () => {
  it('comes once a day at the chosen hour', () => {
    expect(run(everyHour(1, 4), { reportHour: 20, hourly: true })).toEqual([at(1, 20), at(2, 20), at(3, 20), at(4, 20)])
  })

  it('catches up later the same day when the chosen hour was missed', () => {
    expect(run([at(1, 7), at(1, 11), at(1, 12)], { reportHour: 9, hourly: true })).toEqual([at(1, 11)])
  })

  it('moves to a new hour the next day without a second report today', () => {
    expect(run(everyHour(2, 3), { reportHour: 20, hourly: true, lastSentAt: at(2, 0) })).toEqual([at(3, 20)])
  })
})

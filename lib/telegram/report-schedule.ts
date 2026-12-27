/**
 * lib/telegram/report-schedule.ts
 *
 * Когда заведению пора отправить утренний отчёт. Правило одно: не больше и не меньше
 * одного отчёта за календарный день по Ташкенту. Считать «прошло больше N часов» нельзя:
 * при запуске раз в сутки отчёт тогда уходит через день.
 */

const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000

/** Дата и час на ташкентских часах (UTC+5, без перевода стрелок) */
function tashkentClock(ts: number): { day: string; hour: number } {
  const local = new Date(ts + TASHKENT_OFFSET_MS)
  return { day: local.toISOString().slice(0, 10), hour: local.getUTCHours() }
}

/**
 * REPORTS_HOURLY=1 означает, что /api/cron/daily-report вызывают каждый час (cron на своём
 * сервере или платный план Vercel). Без неё запуск один, утром, и час, выбранный заведением,
 * соблюсти нельзя: бот в этом случае выбор часа не предлагает.
 */
export function reportsRunHourly(): boolean {
  return process.env.REPORTS_HOURLY === '1'
}

export function isReportDue(options: {
  now: number
  lastSentAt: number | null
  /** Час по Ташкенту, выбранный заведением */
  reportHour: number
  hourly: boolean
}): boolean {
  const now = tashkentClock(options.now)
  if (options.lastSentAt !== null && tashkentClock(options.lastSentAt).day === now.day) return false
  return !options.hourly || now.hour >= options.reportHour
}

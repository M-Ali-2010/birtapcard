/**
 * lib/telegram/mini-app.ts
 *
 * Что показывает Telegram Mini App: сборка ответа из строк базы и демо для тех, кто ещё не клиент.
 * Права доступа проверяет app/api/tma/data/route.ts.
 */

import {
  buildDailyChartSeries, buildHourlyDistribution, calculateBranchSummaries, calculateKpiSummary,
  calculateTargetBreakdown, generateAttentionSignals, getPeriodDates,
  type BranchRaw, type ClickEventRaw, type PeriodRange, type ReviewSnapshotRaw, type ScanEventRaw,
} from '@/lib/analytics-engine'

const DAY_MS = 86400000

export type MiniAppPeriod = Extract<PeriodRange, '7' | '30' | '90'>

export interface MiniAppRows {
  branches: BranchRaw[]
  currentScans: ScanEventRaw[]
  previousScans: ScanEventRaw[]
  currentClicks: ClickEventRaw[]
  previousClicks: ClickEventRaw[]
  snapshots: ReviewSnapshotRaw[]
}

/** Все цифры экрана из готовых строк */
export function buildMiniAppReport(period: MiniAppPeriod, rows: MiniAppRows, now: Date) {
  const { currentStart, daysCount } = getPeriodDates(period)
  const summary = calculateKpiSummary({ ...rows, periodStart: currentStart, now })
  const branchStats = calculateBranchSummaries({ ...rows, now })
  return {
    period,
    daysCount,
    summary,
    branchStats,
    dailyChart: buildDailyChartSeries(rows.currentScans, rows.previousScans, daysCount, now),
    attentionSignals: generateAttentionSignals({ metricSummary: summary, branchStats }),
    targetBreakdown: calculateTargetBreakdown(rows.currentClicks),
    hourlyDistribution: buildHourlyDistribution(rows.currentScans),
    updatedAt: now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tashkent' }),
  }
}

export type MiniAppData = ReturnType<typeof buildMiniAppReport> & {
  ok: true
  isDemo: boolean
  user: { role: string; fullName: string | null }
  company: { id: string; name: string; logoUrl: string | null }
  /** Только у администратора платформы */
  availableCompanies: { id: string; name: string }[]
  notifications: { daily: boolean; reviews: boolean } | null
  branches: { id: string; name: string; nfcUrl?: string; qrUrl?: string; qrImageUrl?: string }[]
}

// ─── Демо ────────────────────────────────────────────────────────────────────

/** Числа от 0 до 1, одинаковые при каждом открытии: демо не должно прыгать */
function steadyRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Часы по UTC, в которые «Демо-кафе» людно: обед и вечер по Ташкенту */
const BUSY_HOURS = [7, 7, 8, 8, 9, 11, 13, 14, 14, 14, 15, 15, 16]
const TARGETS = ['google', 'google', 'google', 'google', 'instagram', 'instagram', 'telegram', 'wifi']

/** Придуманное заведение. Человеку, который ещё не клиент, чужие настоящие цифры показывать нельзя. */
export function buildDemoReport(period: MiniAppPeriod, now: Date): MiniAppData {
  const { currentStart, daysCount } = getPeriodDates(period)
  const branches: BranchRaw[] = [
    { id: 'demo-hall', name: 'Зал', active: true, companies: { name: 'Демо-кафе' } },
    { id: 'demo-bar', name: 'Бар', active: true, companies: { name: 'Демо-кафе' } },
  ]
  const scans: ScanEventRaw[] = []
  const clicks: ClickEventRaw[] = []
  const snapshots: ReviewSnapshotRaw[] = []

  for (let ago = daysCount * 2; ago >= 0; ago--) {
    const random = steadyRandom(1000 - ago)
    const day = new Date(now.getTime() - ago * DAY_MS).toISOString().slice(0, 10)
    // Дела идут в гору: к сегодняшнему дню касаний становится больше
    const taps = Math.round(9 + 9 * random() + 8 * (1 - ago / (daysCount * 2)))
    for (let i = 0; i < taps; i++) {
      const hour = BUSY_HOURS[Math.floor(random() * BUSY_HOURS.length)]
      const at = `${day}T${String(hour).padStart(2, '0')}:${String(Math.floor(random() * 60)).padStart(2, '0')}:00.000Z`
      const branchId = random() < 0.62 ? 'demo-hall' : 'demo-bar'
      const nfc = random() < 0.66
      const clicked = random() < 0.72
      const target = TARGETS[Math.floor(random() * TARGETS.length)]
      if (new Date(at) > now) continue
      scans.push({ id: `demo-${ago}-${i}`, branch_id: branchId, scan_type: nfc ? 'nfc' : 'qr', scanned_at: at })
      if (clicked) clicks.push({ branch_id: branchId, target, clicked_at: at })
    }
    snapshots.push({ branch_id: 'demo-hall', rating: 4.8, review_count: 240 - Math.round(ago * 0.7), captured_at: `${day}T02:30:00.000Z` })
  }

  const inPeriod = (at?: string) => new Date(at ?? 0) >= currentStart
  const report = buildMiniAppReport(period, {
    branches,
    currentScans: scans.filter(s => inPeriod(s.scanned_at)),
    previousScans: scans.filter(s => !inPeriod(s.scanned_at)),
    currentClicks: clicks.filter(c => inPeriod(c.clicked_at)),
    previousClicks: clicks.filter(c => !inPeriod(c.clicked_at)),
    snapshots,
  }, now)

  return {
    ok: true,
    isDemo: true,
    user: { role: 'guest', fullName: null },
    company: { id: 'demo', name: 'Демо-кафе', logoUrl: null },
    availableCompanies: [],
    notifications: null,
    branches: branches.map(b => ({ id: b.id, name: b.name })),
    ...report,
  }
}

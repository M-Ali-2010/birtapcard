import { describe, expect, it } from 'vitest'
import {
  buildDailyChartSeries, calculateBranchSummaries, calculateKpiSummary, generateAttentionSignals, summarizeTouchPoints,
  type BranchRaw, type ReviewSnapshotRaw, type ScanEventRaw,
} from '@/lib/analytics-engine'

const NOW = new Date('2026-12-10T09:00:00Z')
const PERIOD_START = new Date('2026-11-10T09:00:00Z')
const minutesAgo = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000).toISOString()
const DAY = 24 * 60

let nextId = 0
const scan = (branch: string, minutes: number, type = 'nfc'): ScanEventRaw => ({
  id: String(nextId++), branch_id: branch, scan_type: type, scanned_at: minutesAgo(minutes),
})
const branch = (id: string, extra: Partial<BranchRaw> = {}): BranchRaw => ({ id, name: `Branch ${id}`, active: true, created_at: '2026-01-01', ...extra })
const snapshot = (id: string, count: number, at: string, rating: number | null = 4.5): ReviewSnapshotRaw => ({
  branch_id: id, review_count: count, rating, captured_at: at,
})

function kpi(options: { branches?: BranchRaw[]; scans?: ScanEventRaw[]; previous?: ScanEventRaw[]; snapshots?: ReviewSnapshotRaw[] }) {
  return calculateKpiSummary({
    currentScans: options.scans ?? [], previousScans: options.previous ?? [], currentClicks: [], previousClicks: [],
    branches: options.branches ?? [], snapshots: options.snapshots ?? [], periodStart: PERIOD_START, now: NOW,
  })
}

describe('points with a card', () => {
  it('counts the venue’s real points, one per branch', () => {
    const { points } = kpi({ branches: [branch('a'), branch('b')], scans: [scan('a', 10), scan('b', 60)] })
    expect(points).toEqual({ total: 2, active: 2, silent: [] })
  })

  it('names a point without scans for a week and says how long, when it is known', () => {
    const { points } = kpi({ branches: [branch('a'), branch('b')], scans: [scan('a', 9 * DAY + 5)], previous: [] })
    expect(points.silent).toEqual([
      { branchId: 'a', branchName: 'Branch a', daysSilent: 9 },
      { branchId: 'b', branchName: 'Branch b', daysSilent: null },
    ])
    expect(points.active).toBe(0)
  })

  it('does not alarm about a switched-off point or one opened this week', () => {
    const { points } = kpi({ branches: [branch('off', { active: false }), branch('new', { created_at: minutesAgo(DAY) })] })
    expect(points).toEqual({ total: 1, active: 1, silent: [] })
  })

  it('does not count other branches as silent when one is selected', () => {
    expect(kpi({ branches: [branch('a')], scans: [scan('a', 10)] }).points.silent).toEqual([])
  })
})

describe('Google reviews', () => {
  it('adds up the growth of each branch instead of comparing different branches', () => {
    const { googleReviews } = kpi({
      snapshots: [
        snapshot('big', 612, '2026-11-09T03:00:00Z', 4.8), snapshot('small', 10, '2026-11-09T03:00:00Z', 4.0),
        snapshot('big', 620, '2026-12-09T03:00:00Z', 4.8), snapshot('small', 13, '2026-12-10T03:00:00Z', 4.0),
      ],
    })
    expect(googleReviews.newReviews).toBe(8 + 3)
    expect(googleReviews.totalReviews).toBe(620 + 13)
    expect(googleReviews.currentRating).toBeCloseTo((4.8 * 620 + 4.0 * 13) / 633, 5)
  })

  it('compares with the last count before the period', () => {
    const { googleReviews } = kpi({
      snapshots: [snapshot('a', 90, '2026-11-08T03:00:00Z'), snapshot('a', 100, '2026-11-10T03:00:00Z'), snapshot('a', 104, '2026-12-01T03:00:00Z')],
    })
    expect(googleReviews.newReviews).toBe(4)
  })
})

describe('branch table', () => {
  const lastSeen = (minutes: number) =>
    calculateBranchSummaries({ branches: [branch('a')], currentScans: [scan('a', minutes)], previousScans: [], currentClicks: [], now: NOW })[0].statusText

  it.each([[0, 'только что'], [7, '7 мин назад'], [3 * 60, '3 ч назад'], [30 * 60, 'вчера'], [5 * DAY, '5 дн. назад']])(
    'tells the real time of the last scan (%i min)', (minutes, text) => {
      expect(lastSeen(minutes)).toBe(text)
    })

  it('shows the scans of each touch point of a branch', () => {
    expect(summarizeTouchPoints('a', [scan('a', 5, 'nfc'), scan('a', 50, 'nfc'), scan('a', 90, 'qr'), scan('b', 1, 'qr')], NOW)).toEqual([
      { type: 'nfc', scans: 2, lastSeen: '5 мин назад' },
      { type: 'qr', scans: 1, lastSeen: '1 ч назад' },
    ])
  })
})

describe('signals', () => {
  const silentSignal = (branches: BranchRaw[]) =>
    generateAttentionSignals({ metricSummary: kpi({ branches }), branchStats: [] }).find((signal) => signal.kind === 'risk')

  it('names the silent point and nothing that does not exist', () => {
    expect(silentSignal([branch('a')])?.text).toContain('Branch a')
    expect(silentSignal([branch('a')])?.text).not.toMatch(/устройств/)
  })

  it('stays quiet when every point is used', () => {
    expect(silentSignal([])).toBeUndefined()
  })
})

describe('daily chart', () => {
  it('puts a scan after midnight on its Tashkent date', () => {
    const night: ScanEventRaw = { id: 'n', branch_id: 'a', scan_type: 'qr', scanned_at: '2026-12-08T20:30:00Z' }
    const days = buildDailyChartSeries([night], [], 7, NOW)
    expect(days.at(-1)?.dayLabel).toBe('10.12')
    expect(days.filter((day) => day.total).map((day) => day.dayLabel)).toEqual(['09.12'])
  })
})

/**
 * BirTapCard Analytics Engine
 * Единый продуктовый движок расчёта метрик, сигналов и агрегаций (Hybrid E + A).
 * Реализует строгую модель данных (Slide 03):
 * 1. Сканирование — открытие ссылки устройства через NFC или QR
 * 2. Переход — нажатие на целевую ссылку (Google, Instagram, Telegram, Меню, Wi-Fi)
 * 3. Конверсия = Переходы / Сканирования (с правилом малой базы < 20)
 * 4. Уникальные устройства — оценка по анонимному отпечатку браузера
 * 5. Отзывы Google — внешние данные Google Business Profile (не воронка)
 */

import { plural } from './format'

const DAY_MS = 86400000
const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000
/** Столько без касаний — повод проверить, на месте ли карточка */
const SILENT_AFTER_MS = 7 * DAY_MS

/** Дата (2026-12-31) и час на ташкентских часах: сервер живёт по UTC, а гости и владельцы — нет */
function tashkentTime(moment: string | number | Date): { date: string; hour: number } {
  const local = new Date(new Date(moment).getTime() + TASHKENT_OFFSET_MS)
  return { date: local.toISOString().slice(0, 10), hour: local.getUTCHours() }
}

export type ScanEventRaw = {
  id: string
  branch_id: string
  scan_type: string // 'nfc' | 'qr'
  device?: string
  browser_lang?: string
  is_unique?: boolean
  scanned_at: string
  branches?: {
    id?: string
    name: string
    companies?: { id?: string; name: string } | null
  } | null
}

export type ClickEventRaw = {
  id?: string
  branch_id: string
  target: string
  clicked_at?: string
}

export type BranchRaw = {
  id: string
  company_id?: string
  name: string
  companies?: { id?: string; name: string } | null
  active?: boolean
  created_at?: string
}

export type ReviewSnapshotRaw = {
  branch_id: string
  rating: number | null
  review_count: number
  captured_at: string
}

export type PeriodRange = '7' | '30' | '90' | 'custom'

export interface PeriodDates {
  currentStart: Date
  currentEnd: Date
  previousStart: Date
  previousEnd: Date
  daysCount: number
}

/** Расчёт дат текущего и сравнительного предыдущего периода */
export function getPeriodDates(
  range: PeriodRange,
  customFrom?: string,
  customTo?: string
): PeriodDates {
  const now = new Date()
  let daysCount = 30

  if (range === '7') daysCount = 7
  else if (range === '30') daysCount = 30
  else if (range === '90') daysCount = 90
  else if (range === 'custom' && customFrom && customTo) {
    const f = new Date(customFrom + 'T00:00:00')
    const t = new Date(customTo + 'T23:59:59')
    daysCount = Math.max(1, Math.round((t.getTime() - f.getTime()) / 86400000))
    const currentStart = f
    const currentEnd = t
    const prevEnd = new Date(currentStart.getTime() - 1000)
    const prevStart = new Date(prevEnd.getTime() - daysCount * 86400000)
    return { currentStart, currentEnd, previousStart: prevStart, previousEnd: prevEnd, daysCount }
  }

  const currentEnd = now
  const currentStart = new Date(now.getTime() - daysCount * 86400000)
  const previousEnd = new Date(currentStart.getTime() - 1)
  const previousStart = new Date(previousEnd.getTime() - daysCount * 86400000)

  return { currentStart, currentEnd, previousStart, previousEnd, daysCount }
}

export interface MetricSummary {
  scans: {
    total: number
    nfc: number
    qr: number
    prevTotal: number
    deltaPct: number | null
    isSmallSample: boolean
  }
  clicks: {
    total: number
    prevTotal: number
    deltaPct: number | null
    conversionRate: number | null // clicks / scans * 100%
    isSmallSample: boolean
  }
  points: PointActivity
  googleReviews: ReviewGrowth
}

export interface PointActivity {
  /** Включённые точки с карточкой */
  total: number
  /** Из них без долгой тишины */
  active: number
  /** Точки, где касаний нет больше недели; daysSilent = null — последнее касание старше загруженных данных */
  silent: { branchId: string; branchName: string; daysSilent: number | null }[]
}

export interface ReviewGrowth {
  newReviews: number
  /** Средний рейтинг точек с учётом числа отзывов */
  currentRating: number | null
  totalReviews: number
}

/** Время последнего касания каждой точки */
function lastScanByBranch(scans: ScanEventRaw[]): Map<string, number> {
  const last = new Map<string, number>()
  for (const scan of scans) {
    const at = new Date(scan.scanned_at).getTime()
    if (at > (last.get(scan.branch_id) ?? 0)) last.set(scan.branch_id, at)
  }
  return last
}

function measurePoints(branches: BranchRaw[], scans: ScanEventRaw[], now: Date): PointActivity {
  const enabled = branches.filter(b => b.active !== false)
  const lastScan = lastScanByBranch(scans)
  const silent: PointActivity['silent'] = []

  for (const b of enabled) {
    const openedAt = b.created_at ? new Date(b.created_at).getTime() : 0
    const last = lastScan.get(b.id)
    if (now.getTime() - Math.max(last ?? 0, openedAt) <= SILENT_AFTER_MS) continue
    silent.push({ branchId: b.id, branchName: b.name, daysSilent: last ? Math.floor((now.getTime() - last) / DAY_MS) : null })
  }
  return { total: enabled.length, active: enabled.length - silent.length, silent }
}

/** Прирост считается по каждой точке отдельно: сравнивать снимки разных точек между собой нельзя */
function measureReviews(snapshots: ReviewSnapshotRaw[], periodStart: Date): ReviewGrowth {
  const byBranch = new Map<string, ReviewSnapshotRaw[]>()
  for (const s of snapshots) byBranch.set(s.branch_id, [...(byBranch.get(s.branch_id) ?? []), s])

  let newReviews = 0
  let totalReviews = 0
  let ratingSum = 0
  let rated = 0
  for (const list of byBranch.values()) {
    list.sort((a, b) => a.captured_at.localeCompare(b.captured_at))
    const latest = list[list.length - 1]
    const before = list.findLast(s => new Date(s.captured_at) <= periodStart) ?? list[0]
    newReviews += Math.max(0, latest.review_count - before.review_count)
    totalReviews += latest.review_count
    if (latest.rating !== null) {
      ratingSum += Number(latest.rating) * latest.review_count
      rated += latest.review_count
    }
  }
  return { newReviews, totalReviews, currentRating: rated > 0 ? ratingSum / rated : null }
}

/** Расчет сводных KPI для Dashboard */
export function calculateKpiSummary(params: {
  currentScans: ScanEventRaw[]
  previousScans: ScanEventRaw[]
  currentClicks: ClickEventRaw[]
  previousClicks: ClickEventRaw[]
  /** Точки, по которым показываем цифры: все или одна выбранная */
  branches: BranchRaw[]
  snapshots: ReviewSnapshotRaw[]
  periodStart: Date
  now?: Date
}): MetricSummary {
  const { currentScans, previousScans, currentClicks, previousClicks, branches, snapshots, periodStart } = params
  const now = params.now ?? new Date()

  const totalScans = currentScans.length
  const nfcScans = currentScans.filter(s => s.scan_type === 'nfc').length
  const qrScans = currentScans.filter(s => s.scan_type === 'qr').length
  const prevTotalScans = previousScans.length

  const scansDelta = prevTotalScans > 0 && totalScans >= 20
    ? Math.round(((totalScans - prevTotalScans) / prevTotalScans) * 100)
    : null

  const isScansSmall = totalScans < 20

  const totalClicks = currentClicks.length
  const prevTotalClicks = previousClicks.length

  const conversionRate = totalScans >= 20
    ? Math.min(100, Math.round((totalClicks / totalScans) * 100))
    : null

  const clicksDelta = prevTotalClicks > 0 && totalClicks >= 20
    ? Math.round(((totalClicks - prevTotalClicks) / prevTotalClicks) * 100)
    : null

  const isClicksSmall = totalScans < 20

  return {
    scans: {
      total: totalScans,
      nfc: nfcScans,
      qr: qrScans,
      prevTotal: prevTotalScans,
      deltaPct: scansDelta,
      isSmallSample: isScansSmall,
    },
    clicks: {
      total: totalClicks,
      prevTotal: prevTotalClicks,
      deltaPct: clicksDelta,
      conversionRate,
      isSmallSample: isClicksSmall,
    },
    points: measurePoints(branches, [...currentScans, ...previousScans], now),
    googleReviews: measureReviews(snapshots, periodStart),
  }
}

export interface DayChartPoint {
  date: string
  dayLabel: string
  nfc: number
  qr: number
  total: number
  prevTotal?: number
}

/** Построение временного ряда по дням с поддержкой линии предыдущего периода */
export function buildDailyChartSeries(
  currentScans: ScanEventRaw[],
  previousScans: ScanEventRaw[],
  daysCount: number,
  now = new Date(),
): DayChartPoint[] {
  const points: DayChartPoint[] = []

  // Создаём пустые слоты на каждый день
  for (let i = daysCount - 1; i >= 0; i--) {
    const dateStr = tashkentTime(now.getTime() - i * DAY_MS).date
    const dayLabel = `${dateStr.slice(8)}.${dateStr.slice(5, 7)}`

    points.push({
      date: dateStr,
      dayLabel,
      nfc: 0,
      qr: 0,
      total: 0,
      prevTotal: 0,
    })
  }

  const pointMap = new Map<string, DayChartPoint>()
  points.forEach(p => pointMap.set(p.date, p))

  currentScans.forEach(s => {
    const p = pointMap.get(tashkentTime(s.scanned_at).date)
    if (p) {
      if (s.scan_type === 'nfc') p.nfc++
      else p.qr++
      p.total++
    }
  })

  // Рассчитываем эквивалентный сдвиг для прошлого периода
  const prevMap = new Map<number, number>()
  previousScans.forEach(s => {
    const d = new Date(s.scanned_at)
    // Индекс дня внутри прошлого периода
    const diffDays = Math.floor((d.getTime() - (now.getTime() - daysCount * 2 * 86400000)) / 86400000)
    if (diffDays >= 0 && diffDays < daysCount) {
      prevMap.set(diffDays, (prevMap.get(diffDays) || 0) + 1)
    }
  })

  points.forEach((p, index) => {
    p.prevTotal = prevMap.get(index) || 0
  })

  return points
}

/** Касания по часам суток, на ташкентских часах */
export function buildHourlyDistribution(scans: ScanEventRaw[]): { hour: string; nfc: number; qr: number; total: number }[] {
  const hours = Array.from({ length: 24 }, (_, h) => ({ hour: `${String(h).padStart(2, '0')}:00`, nfc: 0, qr: 0, total: 0 }))
  for (const s of scans) {
    const slot = hours[tashkentTime(s.scanned_at).hour]
    if (s.scan_type === 'nfc') slot.nfc++
    else slot.qr++
    slot.total++
  }
  return hours
}

export interface AttentionSignal {
  id: string
  kind: 'risk' | 'spike' | 'opportunity' | 'info'
  title: string
  text: string
  actionLabel?: string
  actionHref?: string
  badgeText?: string
}

/** Автоматическая генерация продуктовых сигналов (Concept C & E) */
export function generateAttentionSignals(params: {
  metricSummary: MetricSummary
  branchStats: BranchSummaryRow[]
}): AttentionSignal[] {
  const { metricSummary, branchStats } = params
  const signals: AttentionSignal[] = []

  // 1. Сигнал риска: точки без касаний
  const { silent } = metricSummary.points
  if (silent.length > 0) {
    const [first] = silent
    const howLong = first.daysSilent === null
      ? 'касаний не было больше недели'
      : `нет касаний ${first.daysSilent} ${plural(first.daysSilent, ['день', 'дня', 'дней'])}`
    signals.push({
      id: 'silent-points',
      kind: 'risk',
      title: 'Точки без касаний',
      text: silent.length === 1
        ? `${first.branchName}: ${howLong}. Проверьте, на месте ли карточка.`
        : `${silent.length} ${plural(silent.length, ['точка', 'точки', 'точек'])} без касаний больше недели, например ${first.branchName}. Проверьте, на месте ли карточки.`,
      actionLabel: 'Открыть филиалы',
      actionHref: '/branches',
      badgeText: 'Внимание',
    })
  }

  // 2. Сигнал всплеска / лучшего результата
  const bestGrowthBranch = [...branchStats]
    .filter(b => b.scans >= 20 && b.deltaPct !== null && b.deltaPct > 15)
    .sort((a, b) => (b.deltaPct || 0) - (a.deltaPct || 0))[0]

  if (bestGrowthBranch) {
    signals.push({
      id: 'growth-spike',
      kind: 'spike',
      title: 'Лидер роста',
      text: `${bestGrowthBranch.name}: +${bestGrowthBranch.deltaPct}% сканирований за период. Отличный результат работы персонала.`,
      actionLabel: 'Разобрать рост',
      badgeText: 'Рост',
    })
  }

  // 3. Сигнал соотношения QR/NFC
  if (metricSummary.scans.total >= 30) {
    const qrShare = Math.round((metricSummary.scans.qr / metricSummary.scans.total) * 100)
    if (qrShare > 40) {
      signals.push({
        id: 'qr-opportunity',
        kind: 'opportunity',
        title: 'Высокая доля QR',
        text: `${qrShare}% сканирований по QR-коду против среднего. Возможно, NFC-таблички установлены в труднодоступном месте.`,
        actionLabel: 'Сравнить точки',
        badgeText: 'Совет',
      })
    }
  }

  // 4. Малая база
  if (metricSummary.scans.isSmallSample) {
    signals.push({
      id: 'small-sample',
      kind: 'info',
      title: 'Накопление статистики',
      text: `Всего ${metricSummary.scans.total} сканирований. Проценты и глубокие выводы появятся после 20 касаний.`,
      badgeText: 'Инфо',
    })
  }

  return signals.slice(0, 3)
}

export interface BranchSummaryRow {
  id: string
  name: string
  company: string
  scans: number
  nfc: number
  qr: number
  clicks: number
  conversionRate: number | null
  deltaPct: number | null
  lastScannedAt?: string
  statusText: string
}

/** Когда точкой пользовались в последний раз: «7 мин назад», «вчера» */
function describeLastScan(lastScannedAt: string | undefined, now: Date): string {
  if (!lastScannedAt) return 'нет касаний'
  const minutes = Math.floor((now.getTime() - new Date(lastScannedAt).getTime()) / 60000)
  if (minutes < 1) return 'только что'
  if (minutes < 60) return `${minutes} мин назад`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} ч назад`
  return hours < 48 ? 'вчера' : `${Math.floor(hours / 24)} дн. назад`
}

export interface TouchPoint {
  type: 'nfc' | 'qr'
  scans: number
  lastSeen: string
}

/** У каждой точки две метки, NFC и QR: сколько раз и когда каждой пользовались */
export function summarizeTouchPoints(branchId: string, scans: ScanEventRaw[], now = new Date()): TouchPoint[] {
  return (['nfc', 'qr'] as const).map(type => {
    const own = scans.filter(s => s.branch_id === branchId && s.scan_type === type)
    const last = own.reduce<string | undefined>((max, s) => (!max || new Date(s.scanned_at) > new Date(max) ? s.scanned_at : max), undefined)
    return { type, scans: own.length, lastSeen: describeLastScan(last, now) }
  })
}

/** Сводка показателей по филиалам */
export function calculateBranchSummaries(params: {
  branches: BranchRaw[]
  currentScans: ScanEventRaw[]
  previousScans: ScanEventRaw[]
  currentClicks: ClickEventRaw[]
  now?: Date
}): BranchSummaryRow[] {
  const { branches, currentScans, previousScans, currentClicks } = params
  const now = params.now ?? new Date()

  const scanMap = new Map<string, { nfc: number; qr: number; total: number; latest: string }>()
  const prevScanMap = new Map<string, number>()
  const clickMap = new Map<string, number>()

  currentScans.forEach(s => {
    const bId = s.branch_id
    const cur = scanMap.get(bId) || { nfc: 0, qr: 0, total: 0, latest: s.scanned_at }
    if (s.scan_type === 'nfc') cur.nfc++
    else cur.qr++
    cur.total++
    if (new Date(s.scanned_at) > new Date(cur.latest)) cur.latest = s.scanned_at
    scanMap.set(bId, cur)
  })

  previousScans.forEach(s => {
    prevScanMap.set(s.branch_id, (prevScanMap.get(s.branch_id) || 0) + 1)
  })

  currentClicks.forEach(c => {
    clickMap.set(c.branch_id, (clickMap.get(c.branch_id) || 0) + 1)
  })

  return branches.map(b => {
    const stats = scanMap.get(b.id) || { nfc: 0, qr: 0, total: 0, latest: '' }
    const prev = prevScanMap.get(b.id) || 0
    const clicks = clickMap.get(b.id) || 0

    const deltaPct = prev > 0 && stats.total >= 10
      ? Math.round(((stats.total - prev) / prev) * 100)
      : null

    const conversionRate = stats.total >= 10
      ? Math.min(100, Math.round((clicks / stats.total) * 100))
      : null

    return {
      id: b.id,
      name: b.name,
      company: b.companies?.name || 'Заведение',
      scans: stats.total,
      nfc: stats.nfc,
      qr: stats.qr,
      clicks,
      conversionRate,
      deltaPct,
      lastScannedAt: stats.latest,
      statusText: describeLastScan(stats.latest || undefined, now),
    }
  }).sort((a, b) => b.scans - a.scans)
}

/** Распределение кликов по целевым ссылкам */
export function calculateTargetBreakdown(clicks: ClickEventRaw[]): {
  key: string
  label: string
  count: number
  percent: number
  color: string
}[] {
  const TARGET_SPECS: Record<string, { label: string; color: string }> = {
    google: { label: 'Отзыв в Google', color: '#3DDBA8' },
    instagram: { label: 'Instagram', color: '#E1306C' },
    telegram: { label: 'Telegram', color: '#229ED9' },
    bot: { label: 'Telegram-бот', color: '#4F6BED' },
    website: { label: 'Меню / Сайт', color: '#D2BE8F' },
    wifi: { label: 'Гостевой Wi-Fi', color: '#3B82F6' },
  }

  const counts: Record<string, number> = {}
  clicks.forEach(c => {
    const k = c.target || 'other'
    counts[k] = (counts[k] || 0) + 1
  })

  const total = clicks.length || 1
  return Object.entries(counts)
    .map(([key, count]) => {
      const spec = TARGET_SPECS[key] || { label: key, color: 'var(--text-muted)' }
      return {
        key,
        label: spec.label,
        count,
        percent: Math.round((count / total) * 100),
        color: spec.color,
      }
    })
    .sort((a, b) => b.count - a.count)
}

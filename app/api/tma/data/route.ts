/**
 * app/api/tma/data/route.ts
 *
 * Данные для Telegram Mini App. Кто открыл приложение, говорит только подписанная строка
 * initData; заведение и филиал берём из нашей базы по этому человеку. Номер заведения из
 * запроса учитывается лишь для администратора платформы. Не клиент видит демо.
 */

import { NextRequest, NextResponse } from 'next/server'
import { db, findProfile } from '@/lib/telegram/db'
import { verifyInitData } from '@/lib/telegram/init-data'
import { buildDemoReport, buildMiniAppReport, type MiniAppData, type MiniAppPeriod } from '@/lib/telegram/mini-app'
import {
  getPeriodDates, type BranchRaw, type ClickEventRaw, type ReviewSnapshotRaw, type ScanEventRaw,
} from '@/lib/analytics-engine'

export const dynamic = 'force-dynamic'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type BranchRow = BranchRaw & { nfc_url?: string; qr_url?: string; qr_image_url?: string }

export async function POST(req: NextRequest) {
  const now = new Date()
  const body = await req.json().catch(() => ({})) as { init_data?: unknown; period?: unknown; company_id?: unknown }
  const period: MiniAppPeriod = body.period === '7' || body.period === '90' ? body.period : '30'

  // Открыли в обычном браузере или кнопкой нижней клавиатуры: Telegram не сказал, кто это
  if (typeof body.init_data !== 'string' || !body.init_data) return NextResponse.json(buildDemoReport(period, now))

  const token = process.env.TELEGRAM_BOT_TOKEN
  if (!token) return NextResponse.json({ ok: false, error: 'not-configured' }, { status: 503 })

  const launch = verifyInitData(body.init_data, token, now)
  if (!launch.ok) return NextResponse.json({ ok: false, error: launch.reason }, { status: 401 })

  try {
    const profile = await findProfile(launch.user.id)
    if (!profile) return NextResponse.json(buildDemoReport(period, now))

    const supabase = db()
    const isAdmin = profile.role === 'super_admin'

    const { data: allCompanies } = isAdmin
      ? await supabase.from('companies').select('id, name').eq('active', true).order('name')
      : { data: null }
    const requested = isAdmin && typeof body.company_id === 'string' && UUID.test(body.company_id) ? body.company_id : null
    const companyId = requested ?? profile.company_id ?? allCompanies?.[0]?.id
    if (!companyId) return NextResponse.json({ ok: false, error: 'no-venue' }, { status: 404 })

    const { data: company } = await supabase.from('companies').select('id, name, logo_url').eq('id', companyId).maybeSingle()
    if (!company) return NextResponse.json({ ok: false, error: 'no-venue' }, { status: 404 })

    let branchQuery = supabase
      .from('branches')
      .select('id, company_id, name, active, created_at, nfc_url, qr_url, qr_image_url, companies(id, name)')
      .eq('company_id', companyId)
      .order('name')
    if (profile.role === 'branch_manager' && profile.branch_id) branchQuery = branchQuery.eq('id', profile.branch_id)
    const { data: branchData } = await branchQuery
    const branches = (branchData ?? []) as unknown as BranchRow[]
    const branchIds = branches.map(b => b.id)

    const { currentStart, currentEnd, previousStart, previousEnd } = getPeriodDates(period)
    const scans = (from: Date, to: Date) => supabase
      .from('scan_events').select('id, branch_id, scan_type, scanned_at').in('branch_id', branchIds)
      .gte('scanned_at', from.toISOString()).lte('scanned_at', to.toISOString())
      .order('scanned_at', { ascending: false }).limit(5000)
    const clicks = (from: Date, to: Date) => supabase
      .from('link_clicks').select('id, branch_id, target, clicked_at').in('branch_id', branchIds)
      .gte('clicked_at', from.toISOString()).lte('clicked_at', to.toISOString()).limit(3000)

    const [curScans, prevScans, curClicks, prevClicks, snapshots, settings] = await Promise.all([
      scans(currentStart, currentEnd),
      scans(previousStart, previousEnd),
      clicks(currentStart, currentEnd),
      clicks(previousStart, previousEnd),
      supabase
        .from('review_snapshots').select('branch_id, rating, review_count, captured_at').in('branch_id', branchIds)
        .gte('captured_at', new Date(currentStart.getTime() - 2 * 86400000).toISOString())
        .lte('captured_at', currentEnd.toISOString())
        .order('captured_at', { ascending: true }).limit(1000),
      supabase.from('telegram_settings').select('active, notify_daily, notify_reviews').eq('company_id', companyId).maybeSingle(),
    ])

    return NextResponse.json({
      ok: true,
      isDemo: false,
      user: { role: profile.role, fullName: profile.full_name },
      company: { id: company.id, name: company.name, logoUrl: company.logo_url ?? null },
      availableCompanies: allCompanies ?? [],
      notifications: {
        daily: Boolean(settings.data?.active && settings.data.notify_daily),
        reviews: Boolean(settings.data?.active && settings.data.notify_reviews),
      },
      // Адреса меток выдаёт только администратор платформы (см. handleOwnLinks в боте)
      branches: branches.map(b => ({
        id: b.id,
        name: b.name,
        ...(isAdmin ? { nfcUrl: b.nfc_url, qrUrl: b.qr_url, qrImageUrl: b.qr_image_url } : {}),
      })),
      ...buildMiniAppReport(period, {
        branches,
        currentScans: (curScans.data ?? []) as ScanEventRaw[],
        previousScans: (prevScans.data ?? []) as ScanEventRaw[],
        currentClicks: (curClicks.data ?? []) as ClickEventRaw[],
        previousClicks: (prevClicks.data ?? []) as ClickEventRaw[],
        snapshots: (snapshots.data ?? []) as ReviewSnapshotRaw[],
      }, now),
    } satisfies MiniAppData)
  } catch (err) {
    console.error('[api/tma/data] error:', err)
    return NextResponse.json({ ok: false, error: 'failed' }, { status: 500 })
  }
}

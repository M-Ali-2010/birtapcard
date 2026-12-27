import { describe, expect, it } from 'vitest'
import { isPublicPath } from '@/lib/supabase/public-paths'

describe('pages open without a login', () => {
  it.each([
    '/r/nfc/abc', '/scan-error', '/info', '/pdp', '/pdp/links', '/restaurant/qurutob/table/1', '/diamond-infinity',
    '/shoes-master', '/shoes-master-n1',
    '/api/telegram/webhook', '/api/cron/daily-report', '/api/track', '/api/restaurant/public/orders',
    '/tma', '/api/tma/data', '/manifest.webmanifest',
  ])('%s', (path) => expect(isPublicPath(path)).toBe(true))
})

describe('everything else needs a login', () => {
  it.each([
    '/', '/dashboard', '/branches', '/restaurant-admin', '/restaurant-admin/x/orders', '/api/users/manage', '/api/telegram/settings',
    '/api/restaurant/admin/x/menu', '/tma-admin', '/api/tmafoo', '/diamond-infinity-admin', '/api/tracker', '/information',
  ])('%s', (path) => expect(isPublicPath(path)).toBe(false))
})

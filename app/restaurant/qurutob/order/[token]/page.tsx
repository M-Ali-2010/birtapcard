import type { Metadata, Viewport } from 'next'
import QurutobOrderPage from '@/components/restaurant/qurutob/order-page'
import { getVenueProfile } from '@/lib/restaurant/venue-profiles'

export const metadata: Metadata = { title: 'Qurutob.uz — Buyurtma', robots: { index: false } }

export function generateViewport(): Viewport {
  return { themeColor: getVenueProfile('qurutob').themeColor ?? undefined }
}

export default async function QurutobOrder({ params }: { params: Promise<{ token: string }> }) {
  return <QurutobOrderPage token={(await params).token} />
}

import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import QurutobMenu from '@/components/restaurant/qurutob/qurutob-menu'
import { getPublicRestaurantMenu } from '@/lib/restaurant/public-menu'
import { getVenueProfile } from '@/lib/restaurant/venue-profiles'

type Props = { params: Promise<{ number: string }> }

const SLUG = 'qurutob'

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const menu = await getPublicRestaurantMenu(SLUG, (await params).number)
  if (!menu) return { title: 'Меню не найдено · BirTapCard' }
  const title = `${menu.restaurant.name} · Stol ${menu.table.table_number} — Menyu`
  const description = `${getVenueProfile(SLUG).description.uz}. Elektron menyu va stoldan buyurtma.`
  return { title, description, openGraph: { title, description, images: [{ url: '/venues/qurutob/share.jpg', width: 1200, height: 630 }] } }
}

export function generateViewport(): Viewport {
  return { themeColor: getVenueProfile(SLUG).themeColor ?? undefined }
}

export default async function QurutobTablePage({ params }: Props) {
  const menu = await getPublicRestaurantMenu(SLUG, (await params).number)
  if (!menu) notFound()
  return <QurutobMenu menu={menu} />
}

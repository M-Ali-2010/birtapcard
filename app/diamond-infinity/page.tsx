import type { Metadata, Viewport } from 'next'
import ClinicServices from '@/components/clinic/clinic-services'
import { siteUrl } from '@/lib/site-url'

// Public page of Diamond Infinity Medical Clinic: services and prices. The address goes on printed
// QR codes and NFC tags, so it must not change. It is open without a login through
// isPublicClinicRoute in lib/supabase/middleware.ts, and it is static: prices show even when the
// database is down.

const title = 'Diamond Infinity Medical Clinic: услуги и цены'
const description = 'Врачи, УЗИ, анализы и процедуры с ценами. Отметьте нужное и сразу увидите общую сумму.'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title,
  description,
  alternates: { canonical: '/diamond-infinity' },
  openGraph: { type: 'website', locale: 'ru_RU', siteName: 'Diamond Infinity Medical Clinic', title, description, url: '/diamond-infinity' },
  icons: { icon: '/venues/diamond-infinity-icon.png', apple: '/venues/diamond-infinity-icon.png' },
}

// Match the phone's status bar to the navy hero.
export const viewport: Viewport = { themeColor: '#102B49' }

export default function DiamondInfinityPage() {
  return <ClinicServices />
}

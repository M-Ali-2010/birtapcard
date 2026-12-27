import type { Metadata, Viewport } from 'next'

export const metadata: Metadata = {
  title: 'BirTapCard — Mini App',
  description: 'Telegram Mini App для владельцев заведений',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
}

export default function TmaLayout({ children }: { children: React.ReactNode }) {
  return <div className="tma-root">{children}</div>
}

import type { Metadata, Viewport } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import './restaurant-ui.css'
import { ThemeProvider, themeInitScript } from '@/components/ui/theme'
import { ToastProvider } from '@/components/ui/toast'
import { ConfirmProvider } from '@/components/ui/kit'
import { NativeBridge } from '@/components/native-bridge'
import { AppSplash } from '@/components/app-splash'
import { LangProvider } from '@/components/i18n-runtime'

const inter = Inter({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-inter',
  display: 'swap',
})

// Only figures in the dashboard use it, so the pages guests open do not wait for it.
const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
  preload: false,
})

export const metadata: Metadata = {
  title: 'BirTapCard — Аналитика',
  description: 'NFC и QR аналитика для заведений Узбекистана',
  applicationName: 'BirTapCard',
  appleWebApp: {
    capable: true,
    title: 'BirTapCard',
    statusBarStyle: 'black-translucent',
  },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: [
    { media: '(prefers-color-scheme: dark)',  color: '#060A14' },
    { media: '(prefers-color-scheme: light)', color: '#F4F7FB' },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ru"
      data-theme="dark"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable} h-full`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="h-full">
        <ThemeProvider>
          <LangProvider>
            <ToastProvider>
              <ConfirmProvider>
                <NativeBridge />
                <AppSplash />
                {children}
              </ConfirmProvider>
            </ToastProvider>
          </LangProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}

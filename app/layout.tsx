import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Poppins, JetBrains_Mono } from 'next/font/google'
import { Toaster } from '@/components/ui/sonner'
import { VoicyProvider } from '@/lib/store'
import './globals.css'

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-poppins',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
})

export const metadata: Metadata = {
  title: 'Voicy',
  description:
    'Voicy answers calls and WhatsApp messages, books appointments, and keeps your team updated.',
  applicationName: 'Voicy',
  generator: 'v0.app',
  icons: {
    icon: [{ url: '/browser-tab.png', type: 'image/png' }],
    apple: [{ url: '/apple-icon.png', type: 'image/png' }],
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#F7F6F2',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${poppins.variable} ${jetbrainsMono.variable} bg-background`}
    >
      <body className="min-h-svh bg-background font-sans text-foreground">
        <VoicyProvider>
          {children}
          <Toaster position="top-center" theme="light" />
        </VoicyProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}

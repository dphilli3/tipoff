import type { Metadata, Viewport } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import localFont from 'next/font/local'
import './globals.css'
import { Providers } from '@/components/providers'

/* ─── Fonts ──────────────────────────────────────────────────────────────── */

// Bebas Neue — used for all display headings, scores, stat numbers
// Loaded as a local font to guarantee availability and avoid FOUT
const bebas = localFont({
  src: [
    {
      path: '../../public/fonts/BebasNeue-Regular.woff2',
      weight: '400',
      style: 'normal',
    },
  ],
  variable: '--font-bebas',
  display: 'swap',
  fallback: ['Impact', 'Arial Narrow', 'sans-serif'],
})

// Inter — body copy, UI labels, form fields
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

// JetBrains Mono — PIN codes, token strings, stats tables
const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
})

/* ─── Metadata ───────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: {
    default: 'Tipoff — The OS for Grassroots Basketball',
    template: '%s | Tipoff',
  },
  description:
    'Run leagues. Track stats. Build your community. The all-in-one platform for recreational basketball directors.',
  keywords: [
    'basketball league management',
    'rec league software',
    'sports league platform',
    'basketball stats tracking',
    'tournament bracket software',
  ],
  authors: [{ name: 'Tipoff' }],
  creator: 'Tipoff',
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? 'https://tipoff.app'
  ),
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://tipoff.app',
    siteName: 'Tipoff',
    title: 'Tipoff — The OS for Grassroots Basketball',
    description:
      'Run leagues. Track stats. Build your community. The all-in-one platform for recreational basketball directors.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Tipoff — Basketball League Management',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Tipoff — The OS for Grassroots Basketball',
    description:
      'Run leagues. Track stats. Build your community.',
    images: ['/og-image.png'],
    creator: '@tipoffapp',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/icons/icon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
  },
}

export const viewport: Viewport = {
  themeColor: '#0a0a0a',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
}

/* ─── Root Layout ────────────────────────────────────────────────────────── */

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      className={`${bebas.variable} ${inter.variable} ${jetbrains.variable}`}
      suppressHydrationWarning={true}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
      </head>
      <body className="bg-bg text-text font-sans antialiased min-h-dvh">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
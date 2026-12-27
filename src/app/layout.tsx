import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '@/lib/auth-context'
import { Toaster } from 'react-hot-toast'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: 'NGOConnect',
  description: 'Clean streets. Real people. Real impact.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'NGOConnect',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#F5F4F0',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={inter.variable}>
      <head>
        <link rel="preconnect" href="https://images.unsplash.com" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
      </head>
      <body className="font-sans antialiased">
        <AuthProvider>
          {children}
          <Toaster
            position="top-center"
            toastOptions={{
              style: {
                background: '#1A1A1A',
                color: '#F5F4F0',
                borderRadius: '14px',
                fontSize: '14px',
                fontWeight: '500',
                padding: '12px 18px',
                maxWidth: '340px',
              },
              success: {
                iconTheme: { primary: '#6B8F71', secondary: '#F5F4F0' },
              },
              error: {
                iconTheme: { primary: '#C4714A', secondary: '#F5F4F0' },
              },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  )
}

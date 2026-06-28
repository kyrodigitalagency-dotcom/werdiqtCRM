import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Werdiqt Editorial Center',
  description: 'Internal AI-powered editorial CRM for prediction market generation',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased bg-werdiqt-bg text-werdiqt-text font-sans">
        {children}
      </body>
    </html>
  )
}

import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import type { ReactNode } from 'react';

import { PwaProvider } from '@/components/providers/pwa-provider';
import { QueryProvider } from '@/components/providers/query-provider';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { Toaster } from '@/components/ui/sonner';
import { cn } from '@/lib/utils';

import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0f172a' },
  ],
};

export const metadata: Metadata = {
  applicationName: 'Arikent ERP',
  title: {
    default: 'Arikent ERP',
    template: '%s | Arikent ERP',
  },
  description: 'Sistem ERP operasional untuk Arikent Music Entertainment',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Arikent ERP',
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    // suppressHydrationWarning: next-themes menambah class tema di <html> sebelum hydration.
    <html lang="id" className={cn('font-sans', inter.variable)} suppressHydrationWarning>
      <body className="min-h-dvh antialiased">
        <ThemeProvider>
          <PwaProvider>
            <QueryProvider>{children}</QueryProvider>
            <Toaster richColors closeButton />
          </PwaProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

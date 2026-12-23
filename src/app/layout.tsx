import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import type { ReactNode } from 'react';

import { QueryProvider } from '@/components/providers/query-provider';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { Toaster } from '@/components/ui/sonner';
import { cn } from '@/lib/utils';

import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: {
    default: 'Arikent ERP',
    template: '%s | Arikent ERP',
  },
  description: 'Sistem ERP Arikent',
  icons: {
    icon: '/arikent-logo.jpg',
    apple: '/arikent-logo.jpg',
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    // suppressHydrationWarning: next-themes menambah class tema di <html> sebelum hydration.
    <html lang="id" className={cn('font-sans', inter.variable)} suppressHydrationWarning>
      <body className="min-h-dvh antialiased">
        <ThemeProvider>
          <QueryProvider>{children}</QueryProvider>
          <Toaster richColors closeButton />
        </ThemeProvider>
      </body>
    </html>
  );
}

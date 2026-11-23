import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import { Shell } from '@/components/Shell';

import './globals.css';

export const metadata: Metadata = {
  title: 'Manejador de Vida',
  description: 'Tu segundo cerebro: trabajo, proyectos, relaciones, metas y estudios.',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#ECEBE8' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-PE">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}

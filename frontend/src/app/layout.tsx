import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Apex Terminal — Reservas de Aviação Executiva',
  description:
    'Plataforma operacional de reservas de salas VIP, gates, hangares e serviços de solo da Apex Terminal.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
    >
      <body className="min-h-screen bg-black font-sans text-white">
        {children}
      </body>
    </html>
  );
}

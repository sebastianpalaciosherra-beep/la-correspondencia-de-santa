import type { Metadata } from 'next';
import { Caveat, Fredoka, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const fredoka = Fredoka({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

const caveat = Caveat({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-handwriting',
});

export const metadata: Metadata = {
  title: 'Correo de Santa — Polo Norte 3D',
  description:
    'Envía tu carta al Polo Norte y recibe la postal personalizada de Santa en una experiencia 3D navideña.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${fredoka.variable} ${plusJakarta.variable} ${caveat.variable}`}
    >
      <body className="min-h-screen antialiased selection:bg-[#FFB300]/30 selection:text-[#2D1B18]">
        {children}
      </body>
    </html>
  );
}

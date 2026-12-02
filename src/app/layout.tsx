import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque, DM_Sans } from 'next/font/google'
import './globals.css'

const bricolage = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-bricolage', display: 'swap' })
const dmSans = DM_Sans({ subsets: ['latin'], variable: '--font-dm-sans', display: 'swap' })

export const metadata: Metadata = {
  title: 'Mi Doble Animado — No salgas vos. Que salga tu doble.',
  description:
    'Una carpeta que instalás una vez en tu PC y que maneja Claude Code: videos animados con tu propio personaje, sin grabarte y sin créditos por exportar. Pago único en pesos.',
}

export const viewport: Viewport = {
  themeColor: '#0f1c30',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={`${bricolage.variable} ${dmSans.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  )
}

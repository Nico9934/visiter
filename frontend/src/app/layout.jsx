import { Geist, Geist_Mono, Comfortaa } from "next/font/google";
import "./globals.css";
import 'react-toastify/dist/ReactToastify.css';
import Providers from '@/components/Providers';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const comfortaa = Comfortaa({
  variable: "--font-comfortaa",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata = {
  title: "Visiter - Sistema de Gestión de Visitas",
  description: "Aplicación para gestión de visitas a barrios privados",
  manifest: "/manifest.json",
  themeColor: "#2563eb",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Visiter",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Visiter" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="application-name" content="Visiter" />

        {/* Icons para diferentes plataformas */}
        <link rel="icon" href="/visiterIcon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/visiterIcon.svg" />
        <link rel="mask-icon" href="/visiterIcon.svg" color="#2563eb" />
        <link rel="shortcut icon" href="/visiterIcon.svg" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${comfortaa.variable} antialiased`}
      >
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}

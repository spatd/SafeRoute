import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "./twogis.css";
import "./search-routing.css";
import "./mobile-safety-layers.css";
import "./route-comparison.css";
import "./final-pass.css";
import "./neighborhood.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SafeRoute Shymkent — безопасный маршрут по городу",
  description: "Умная пешеходная навигация с понятной оценкой безопасности маршрута.",
  openGraph: { title: "SafeRoute Shymkent", description: "Безопасный город. Безопасный маршрут.", images: [{ url: "/og.png", width: 1536, height: 1024, alt: "SafeRoute Shymkent" }] },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}

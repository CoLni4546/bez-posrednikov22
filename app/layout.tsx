import "leaflet/dist/leaflet.css";
import type { Metadata } from "next";
import "./globals.css";
import CookieBanner from "@/components/CookieBanner";

export const metadata: Metadata = {
  title: "Без посредников22 — аренда жилья в Барнауле",
  description:
    "Объявления об аренде жилья в Барнауле напрямую от собственников. Поиск квартир, комнат и домов.",
  icons: {
    icon: "/social/favicon22.ico",
    shortcut: "/social/favicon22.ico",
    apple: "/social/favicon22.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body>
        {children}
        <CookieBanner />
      </body>
    </html>
  );
}
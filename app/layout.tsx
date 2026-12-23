import "leaflet/dist/leaflet.css";
import type { Metadata } from "next";
import "./globals.css";
import CookieBanner from "@/components/CookieBanner"; // <-- ДОБАВИЛИ ИМПОРТ

export const metadata: Metadata = {
  title: "Без посредников22 — аренда жилья в Барнауле",
  description:
    "Объявления об аренде жилья в Барнауле напрямую от собственников. Поиск квартир, комнат и домов.",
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
        <CookieBanner /> {/* <-- ДОБАВИЛИ БАННЕР СЮДА */}
      </body>
    </html>
  );
}
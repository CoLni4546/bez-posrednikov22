import "leaflet/dist/leaflet.css";
import type { Metadata } from "next";
import "./globals.css";
import CookieBanner from "@/components/CookieBanner";

export const metadata: Metadata = {
  metadataBase: new URL("https://bezposrednikov22.site"),
  title: {
    default: "БезПосредников22 — аренда квартир в Барнауле без посредников",
    template: "%s | БезПосредников22",
  },
  description:
    "Аренда без посредников в Барнауле: однушки, двушки, комнаты и дома напрямую от собственников. Сниму, ищу квартиру, срочно сниму — без комиссии. Долгосрочная и посуточная аренда.",
  keywords: [
    "Аренда без посредников",
    "Сниму",
    "Однушка",
    "Двушка",
    "Ищу квартиру",
    "Аренда",
    "Срочно сниму",
    "аренда квартир Барнаул",
    "снять квартиру Барнаул",
    "квартиры от собственника Барнаул",
    "аренда без комиссии Барнаул",
    "посуточно Барнаул",
  ],
  openGraph: {
    title: "Аренда без посредников в Барнауле — БезПосредников22",
    description:
      "Однушки, двушки, комнаты и дома от собственников. Сниму, ищу квартиру, срочно сниму — без комиссии.",
    url: "https://bezposrednikov22.site",
    siteName: "БезПосредников22",
    locale: "ru_RU",
    type: "website",
  },
  robots: { index: true, follow: true },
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
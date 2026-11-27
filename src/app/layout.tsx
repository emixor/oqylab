import type { Metadata, Viewport } from "next";
import { PT_Sans, PT_Serif } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

// PT Sans / PT Serif: full Cyrillic + Kazakh glyphs (ә ғ қ ң ө ү ұ һ і).
// Test line rendered in-app: «Қағаз бен қалам — ең сенімді технология».
const ptSans = PT_Sans({
  variable: "--font-body",
  subsets: ["cyrillic", "cyrillic-ext", "latin"],
  weight: ["400", "700"],
});

const ptSerif = PT_Serif({
  variable: "--font-display",
  subsets: ["cyrillic", "cyrillic-ext", "latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "Түсін — ИИ, который не читает за тебя",
  description:
    "Біз сен үшін оқымаймыз. Біз сені оқуға үйретеміз. Функциональная грамотность 7–9 класс: бумага, проектор, офлайн. Órleu Hack 2026, кейс 3.",
  keywords: ["Түсін", "PISA", "функциональная грамотность", "Орлеу хак", "казахский", "чтение"],
  icons: { icon: "/icon.svg" },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#0e5f58",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body
        className={`${ptSans.variable} ${ptSerif.variable} antialiased bg-background text-foreground min-h-screen flex flex-col`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}

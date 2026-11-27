import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "next-themes";

// Self-hosted subsets (cyrillic + cyrillic-ext + latin) via @fontsource —
// works offline, no build-time network fetch, verifiable in CacheStorage.
import "@fontsource/golos-text/400.css";
import "@fontsource/golos-text/500.css";
import "@fontsource/golos-text/600.css";
import "@fontsource/golos-text/700.css";
import "@fontsource/literata/700.css";
import "@fontsource/literata/800.css";
import "@fontsource/caveat/600.css";
import "@fontsource/caveat/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/600.css";

export const metadata: Metadata = {
  title: "OqyLab — Алдымен дәлелде → сосын жауап бер",
  description:
    "Функциональная грамотность чтения 7–9 класс: сначала докажи — потом ответь. PISA-тренажёр с доказательствами, ИИ-репетитор, центр учителя, офлайн-первый. Órleu Hack 2026, кейс 3.",
  keywords: [
    "OqyLab",
    "ОқуЛаб",
    "PISA",
    "функциональная грамотность",
    "Орлеу хак",
    "чтение",
    "доказательство",
  ],
  icons: { icon: "/icon.svg" },
  manifest: "/manifest.webmanifest",
  applicationName: "OqyLab",
};

export const viewport: Viewport = {
  themeColor: "#15803d",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="kk" suppressHydrationWarning>
      <body
        className={`antialiased bg-background text-foreground min-h-screen flex flex-col [font-family:var(--font-sans)]`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}

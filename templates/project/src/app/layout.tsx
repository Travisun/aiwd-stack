import type { Metadata } from "next";
import { ThemeProvider } from "next-themes";
import "./globals.css";
import { QueryProvider } from "@/lib/query/provider";
import { Toaster } from "@/components/ui/toaster";
import { config } from "@/core/config";

/**
 * 根布局：metadata 单源（SEO/GEO 基线，docs/07 §1）
 * + next-themes ThemeProvider（.dark 类模式，默认 system）
 * + QueryProvider + Toaster 宿主。
 */
export const metadata: Metadata = {
  metadataBase: new URL(config.appUrl),
  title: {
    default: "__PROJECT_NAME__",
    template: "%s · __PROJECT_NAME__",
  },
  description: "〔一句话产品描述〕",
  openGraph: {
    type: "website",
    siteName: "__PROJECT_NAME__",
  },
  twitter: {
    card: "summary_large_image",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <QueryProvider>{children}</QueryProvider>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}

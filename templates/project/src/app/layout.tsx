import type { Metadata } from "next";
import "./globals.css";
import { QueryProvider } from "@/lib/query/provider";
import { config } from "@/core/config";

/**
 * 根布局：metadata 单源（SEO/GEO 基线，docs/07 §1）+ QueryProvider 宿主。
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
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}

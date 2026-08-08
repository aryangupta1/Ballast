import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans, Geist_Mono } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import { ServiceWorker } from "@/components/service-worker";
import { ThemeProvider } from "@/components/theme-provider";
import { siteDescription, siteName, siteUrl } from "@/lib/site";
import "./globals.css";

// Only the weights the token layer actually uses: 700 for display, 500 for labels and
// buttons, 400 for everything else. Shipping a weight nothing references is dead payload.
//
// Body text is preloaded because it is almost every pixel on first paint. Display and mono
// are not: they cover headings and numbers, and next/font's metric-matched fallback means
// they swap in without moving the layout.
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["700"],
  display: "swap",
  preload: false,
});

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: siteName, template: "%s" },
  description: siteDescription,
  applicationName: siteName,
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  openGraph: {
    type: "website",
    siteName,
    title: "Ballast — a load balancer for three engines",
    description: siteDescription,
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "Ballast — a load balancer for three engines",
    description: siteDescription,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#dee1e0" },
    { media: "(prefers-color-scheme: dark)", color: "#15181a" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${bricolage.variable} ${instrument.variable} ${geistMono.variable} antialiased`}
    >
      <body className="min-h-dvh">
        <ThemeProvider>
          <AppShell>{children}</AppShell>
          <ServiceWorker />
        </ThemeProvider>
      </body>
    </html>
  );
}

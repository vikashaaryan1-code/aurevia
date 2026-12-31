import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import { PwaManager } from "@/components/PwaManager";
import { CoBrandProvider } from "@/components/CoBrandProvider";
import { GlobalCareChatbot } from "@/components/GlobalCareChatbot";
import { buildGlobalJsonLd } from "@/lib/seo-schema";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "AUREVIA HEALTH v7.0 — AI + Robotics Healthcare, HMS & Pharmacy Super-Platform",
    template: "%s | AUREVIA HEALTH",
  },
  description:
    "Care Beyond Boundaries. Unified HMS/EMR, ABDM M1–M3 & NHCX 2.0, AI Robotics OS (AS/RS, AMR, UV-C), Clinic Token TV, Hospital ADT, Diagnostics LIS/RIS/PACS, AYUSH, Pharmacy Pro GST, 10-Min Dark-Store, Dual-Logo Co-Branding & Auto-Renewing SaaS.",
  keywords: [
    "AUREVIA HEALTH",
    "Hospital Management System India",
    "ABDM HMIS",
    "NHCX 2.0",
    "Pharmacy AI OS",
    "Medical Robotics OS",
    "Clinic Token System",
    "Ayurvedic HMS",
    "Dual Logo Franchise Software",
    "GSTR-1 Pharmacy Billing",
  ],
  openGraph: {
    title: "AUREVIA HEALTH v7.0 — AI + Robotics Healthcare Super-Platform",
    description:
      "Unifying Pharmacy, Clinic, Hospital HMS/EMR, Lab LIS/RIS, Suitcase Care, 10-Min Delivery, Dual-Logo Co-Branding & Medical Robotics.",
    type: "website",
    locale: "en_IN",
    siteName: "AUREVIA HEALTH",
  },
  twitter: {
    card: "summary_large_image",
    title: "AUREVIA HEALTH v7.0 — AI + Robotics Healthcare Super-Platform",
    description: "Care Beyond Boundaries. Complete multi-tenant healthcare & robotics OS for India & global markets.",
  },
  robots: { index: true, follow: true },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "AUREVIA HEALTH",
  },
};

export const viewport: Viewport = {
  themeColor: "#041E42",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const jsonLd = buildGlobalJsonLd();
  return (
    <html lang="en" className={`${inter.variable} ${devanagari.variable}`}>
      <body className="min-h-screen font-sans antialiased overflow-x-hidden">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <CoBrandProvider>
          {children}
        </CoBrandProvider>
        <GlobalCareChatbot />
        <PwaManager />
      </body>
    </html>
  );
}

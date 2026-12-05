import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, DM_Sans, JetBrains_Mono } from "next/font/google";
import { LiveDeployRoot } from "@khalandras/live-deploy";
import { ScorpAuthProvider } from "@/components/providers/ScorpAuthProvider";
import { brand } from "@/content/brand";
import "./globals.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-scorp-display",
  weight: ["400", "500", "600", "700"],
});

const sans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-scorp-sans",
  weight: ["400", "500", "600"],
});

const portalMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-portal-mono",
  weight: ["400", "500"],
});

const siteUrl = process.env.PUBLIC_SITE_URL ?? brand.siteUrl;

export const metadata: Metadata = {
  title: {
    default: `${brand.shortName} · Droit, enquête et conseil à Los Santos`,
    template: `%s · ${brand.shortName}`,
  },
  description: brand.publicMetaDescription,
  metadataBase: new URL(siteUrl),
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: siteUrl,
    siteName: brand.legalName,
    title: `${brand.shortName} · Sinclair Corporation`,
    description: brand.publicOgDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: brand.shortName,
    description: "S·CORP. à Los Santos. Pénal, enquête, conseil.",
  },
};

export function generateViewport(): Viewport {
  return {
    themeColor: "#0a0a0c",
    colorScheme: "dark",
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${display.variable} ${sans.variable} ${portalMono.variable}`}>
      <body className="font-sans antialiased">
        <LiveDeployRoot siteHost="scorp" />
        <ScorpAuthProvider>{children}</ScorpAuthProvider>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { getLocale } from "@/lib/i18n/server";
import { SITE_META } from "@/lib/i18n/dictionary";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
  weight: ["500", "600", "700", "800"],
});

const siteUrl = (process.env.NEXTAUTH_URL || "https://poke-api-9egb.vercel.app").replace(/\/$/, "");

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const meta = SITE_META[locale];
  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: meta.titleDefault,
      template: "%s · PokéForge",
    },
    description: meta.description,
    keywords: meta.keywords,
    applicationName: "PokéForge AI",
    category: "games",
    creator: "Alejandro Cárdenas Parejo",
    alternates: { canonical: "/" },
    openGraph: {
      title: meta.ogTitle,
      description: meta.ogDescription,
      type: "website",
      locale: meta.ogLocale,
      siteName: "PokéForge",
      url: siteUrl,
      images: [
        {
          url: "/og-image.jpg",
          width: 1200,
          height: 630,
          alt: meta.ogTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: meta.twitterTitle,
      description: meta.twitterDescription,
      images: ["/og-image.jpg"],
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#060812",
  colorScheme: "dark",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const meta = SITE_META[locale];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "PokéForge AI",
    url: siteUrl,
    description: meta.jsonLdDescription,
    applicationCategory: "DesignApplication",
    operatingSystem: "Web",
    inLanguage: locale === "en" ? "en-US" : "es-ES",
    browserRequirements: "Requires JavaScript",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
    author: { "@type": "Person", name: "Alejandro Cárdenas Parejo", url: "https://nol3.vercel.app/" },
    featureList: meta.featureList,
  };

  return (
    <html lang={locale} className={`${inter.variable} ${outfit.variable}`} suppressHydrationWarning>
      <body className="min-h-screen bg-[#060812] font-sans text-ink antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <Providers locale={locale}>{children}</Providers>
      </body>
    </html>
  );
}

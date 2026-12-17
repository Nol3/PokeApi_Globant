import type { Metadata, Viewport } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
  weight: ["500", "600", "700", "800"],
});

const siteUrl = (process.env.NEXTAUTH_URL || "https://poke-api-9egb.vercel.app").replace(/\/$/, "");

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "PokéForge AI",
  url: siteUrl,
  description:
    "Creador de criaturas imaginarias con IA generativa y cartas TCG coleccionables con holo interactivo, colección personal y exportación PNG en alta resolución.",
  applicationCategory: "DesignApplication",
  operatingSystem: "Web",
  inLanguage: "es-ES",
  browserRequirements: "Requires JavaScript",
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
  author: { "@type": "Person", name: "Alejandro Cárdenas Parejo", url: "https://nol3.vercel.app/" },
  featureList: [
    "Generación de criaturas originales con IA",
    "Carta TCG interactiva con holografía y tilt 3D",
    "18 tipos elementales y 4 acabados",
    "Colección personal con GitHub",
    "Exportación PNG 1575 × 2200",
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "PokéForge — Forja criaturas Pokémon imaginarias con IA",
    template: "%s · PokéForge",
  },
  description:
    "Describe una criatura imposible y PokéForge la ilustra con IA generativa, le da stats, tipos y ataques, y la convierte en una carta TCG coleccionable con holo interactivo. Guarda tus favoritas y descárgalas en alta resolución.",
  keywords: [
    "Pokémon imaginarios",
    "cartas TCG",
    "IA generativa",
    "FLUX.2",
    "Nano Banana",
    "Next.js",
    "creador de criaturas",
  ],
  applicationName: "PokéForge AI",
  category: "games",
  creator: "Alejandro Cárdenas Parejo",
  alternates: { canonical: "/" },
  openGraph: {
    title: "PokéForge — Criaturas Pokémon imaginarias en cartas TCG con IA",
    description:
      "Forja criaturas originales, dales vida como cartas TCG con holo interactivo y descárgalas en alta resolución.",
    type: "website",
    locale: "es_ES",
    siteName: "PokéForge",
    url: siteUrl,
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "PokéForge AI — forja criaturas imposibles y llévate su carta TCG",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "PokéForge — Criaturas Pokémon imaginarias con IA",
    description:
      "Describe tu criatura, elige tipo y acabado, y llévate su carta TCG coleccionable.",
    images: ["/og-image.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#060812",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${inter.variable} ${outfit.variable}`} suppressHydrationWarning>
      <body className="min-h-screen bg-[#060812] font-sans text-ink antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

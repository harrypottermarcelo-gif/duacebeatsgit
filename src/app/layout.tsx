import type { Metadata } from "next";
import { Outfit, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import { MotionConfig } from "framer-motion";
import { AppPreferencesProvider } from "@/lib/i18n";
import { AuthProvider } from "@/lib/auth-context";
import { StoreProvider } from "@/lib/store-context";
import { GlobalPlayerBar } from "@/components/GlobalPlayerBar";
import { CartDrawer } from "@/components/CartDrawer";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-outfit",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://duace.com.br"),
  title: {
    default: "DUACE — Produtor Musical, DJ & Artista | Plataforma Oficial",
    template: "%s | DUACE",
  },
  description:
    "Ecossistema oficial de DUACE (Marcelo Favilla): Portfólio, Press Kit, Music Store (Beats & Plugins), Serviços Musicais e AI Beat Manager.",
  keywords: [
    "DUACE",
    "Marcelo Favilla",
    "Produtor Musical",
    "DJ",
    "Beats",
    "Plugins de Áudio",
    "Press Kit",
    "Mix e Master",
    "Music Producer Brazil",
  ],
  alternates: {
    canonical: "https://duace.com.br",
  },
  openGraph: {
    title: "DUACE — Produtor Musical, DJ & Artista",
    description:
      "Plataforma artística, comercial e musical de DUACE. Brasil & Internacional.",
    type: "website",
    siteName: "DUACE",
    locale: "pt_BR",
    alternateLocale: "en_US",
    images: [{ url: "/media/duace/photos/hero-led-monochrome.jpg", width: 1280, height: 720 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "DUACE — Produtor Musical, DJ & Artista",
    description:
      "Portfólio, Press Kit Oficial, Loja de Beats, Plugins de Áudio e Serviços Musicais.",
    images: ["/media/duace/photos/hero-led-monochrome.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "DUACE",
    alternateName: "Marcelo Favilla",
    jobTitle: ["Music Producer", "DJ", "Recording Artist"],
    url: "https://duace.com.br",
    email: "mailto:contato@duace.com.br",
    image: "https://duace.com.br/media/duace/photos/editorial-tuxedo-stairs.jpg",
    sameAs: [
      "https://www.instagram.com/duaceoficial",
      "https://music.youtube.com/@Duace",
      "https://music.apple.com/br/artist/duace/1474293828",
      "https://linktr.ee/duaceoficial",
    ],
    nationality: { "@type": "Country", name: "Brazil" },
  };

  return (
    <html
      lang="pt-BR"
      className={`${outfit.variable} ${plusJakarta.variable} ${spaceGrotesk.variable}`}
    >
      <body className="min-h-screen bg-obsidian text-silver antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <AppPreferencesProvider>
          <AuthProvider>
            <StoreProvider>
              <MotionConfig reducedMotion="user">
                {children}
                <GlobalPlayerBar />
                <CartDrawer />
              </MotionConfig>
            </StoreProvider>
          </AuthProvider>
        </AppPreferencesProvider>
      </body>
    </html>
  );
}

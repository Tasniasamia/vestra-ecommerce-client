import type { Metadata, Viewport } from "next";
import { Archivo, Inter } from "next/font/google";
import { StorefrontChrome } from "@/components/layout/StorefrontChrome";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { BagProvider } from "@/lib/bag";
import { siteConfig } from "@/lib/constants";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

// Variable font with the width axis so the wordmark can use font-stretch: 125%.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${siteConfig.name} — ${siteConfig.tagline}`,
    template: `%s — ${siteConfig.name}`,
  },
  description: siteConfig.description,
};

export const viewport: Viewport = {
  themeColor: "#DEE4E8",
  // VESTRA is a light-only design. `only light` tells the browser (and dark-mode
  // extensions that respect the standard) not to auto-darken/repaint the page.
  colorScheme: "only light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${archivo.variable} h-full antialiased`}
    >
      <head>
        <link
          rel="preload"
          as="image"
          href="https://reel-ref-try-the-look.vercel.app/assets/model-1-640.webp"
          fetchPriority="high"
        />
      </head>
      <body className="flex min-h-full flex-col bg-bg font-sans text-ink">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-sm focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-white"
        >
          Skip to content
        </a>
        <QueryProvider>
          <BagProvider>
            <StorefrontChrome>{children}</StorefrontChrome>
          </BagProvider>
        </QueryProvider>
      </body>
    </html>
  );
}

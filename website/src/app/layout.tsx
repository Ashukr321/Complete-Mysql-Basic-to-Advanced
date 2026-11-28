import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Geist, Geist_Mono, Noto_Sans_Devanagari } from "next/font/google";
import { SwRegister } from "@/components/SwRegister";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, SHORT_NAME } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const devanagari = Noto_Sans_Devanagari({ variable: "--font-devanagari", subsets: ["devanagari"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "MySQL", "SQL", "DBMS", "SQL tutorial", "SQL in Hindi", "SQL Hinglish", "joins", "indexing",
    "normalization", "transactions", "ACID", "SQL interview questions",
  ],
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: "/",
    locale: "en_IN",
  },
  twitter: { card: "summary", title: SITE_NAME, description: SITE_DESCRIPTION },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: SHORT_NAME },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

// Runs before paint: apply saved theme (dark by default) and language, so there's no flash.
const bootScript = `try{var d=document.documentElement,t=localStorage.getItem('theme');d.classList.toggle('dark',t!=='light');var l=localStorage.getItem('lang');if(l==='en'||l==='hinglish'||l==='hi'){d.dataset.lang=l;d.lang=l==='hi'?'hi':'en'}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-lang="en"
      suppressHydrationWarning
      className={`dark ${geistSans.variable} ${geistMono.variable} ${devanagari.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-white font-sans dark:bg-neutral-950">
        <Script id="boot" strategy="beforeInteractive">
          {bootScript}
        </Script>
        {children}
        <SwRegister />
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Archivo, Geist, Geist_Mono, Newsreader } from "next/font/google";
import AccountButton from "@/components/AccountButton";
import { NavTracker } from "@/components/BackLink";
import ScrollTop from "@/components/ScrollTop";
import Welcome from "@/components/Welcome";
import { LogoMark, Wordmark } from "@/components/Logo";
import NavLinks from "@/components/NavLinks";
import NavProgress from "@/components/NavProgress";
import ThemeToggle, { ThemeScript } from "@/components/ThemeToggle";
import "./globals.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] }); // posters only
const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const description = "Pick the four papers that shaped you. Each one becomes a movie poster. Share your Favorite Four.";

export const metadata: Metadata = {
  // Link previews (Slack, X, iMessage) need an absolute og:image URL. Previews keep their own host.
  metadataBase: new URL("https://paperboxd-chi27.vercel.app"),
  title: "Paperboxd — your Favorite Four papers",
  description,
  // The image itself comes from app/opengraph-image.jpg (source: docs/og-image.html).
  openGraph: {
    type: "website",
    siteName: "Paperboxd",
    title: "Paperboxd — your Favorite Four papers",
    description,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#f8f8f7",
  // The on-screen keyboard overlays the page instead of shrinking it.
  interactiveWidget: "resizes-visual",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${archivo.variable} ${geist.variable} ${newsreader.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <ThemeScript />
        <NavProgress />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-btn focus:px-3 focus:py-2 focus:text-btn-fg"
        >
          Skip to content
        </a>
        <header className="sticky top-0 z-40 bg-bg/85 backdrop-blur-md">
          <nav aria-label="Main" className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-3 min-[380px]:px-4 sm:px-5">
            <Link href="/" className="flex shrink-0 items-center gap-1.5" aria-label="Paperboxd, home">
              <LogoMark className="h-[26px] w-auto" />
              <Wordmark className="h-[15px] w-auto max-[440px]:hidden" />
            </Link>
            <div className="flex min-w-0 items-center gap-0.5 sm:gap-1">
              <NavLinks />
              <div className="max-[359px]:hidden">
                <ThemeToggle />
              </div>
              <AccountButton />
            </div>
          </nav>
        </header>
        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <NavTracker />
        <ScrollTop />
        <Welcome />
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Playfair_Display, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import VisitTracker from "../components/VisitTracker";
import "./globals.css";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ar-jay Tabangin | Interactive Developer & UI/UX Portfolio",
  description:
    "Interactive Portfolio of Ar-jay Tabangin - Full-Stack Developer, UI/UX Designer, Certified Customer Service Professional, and Photo/Video Editor based in the Philippines.",
  keywords: [
    "Ar-jay Tabangin",
    "Arjay Tabangin",
    "Interactive Portfolio",
    "Full-Stack Developer",
    "UI/UX Designer",
    "Customer Service",
    "Photo Video Editor",
    "Next.js",
    "React",
  ],
  icons: {
    icon: [
      { url: "/aj-favicon.png?v=3", type: "image/png", sizes: "192x192" },
      { url: "/favicon.ico?v=3", sizes: "any" },
    ],
    shortcut: ["/aj-favicon.png?v=3"],
    apple: [{ url: "/aj-favicon.png?v=3", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#06070D",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${playfair.variable} ${plusJakarta.variable} ${spaceGrotesk.variable} dark antialiased scroll-smooth`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=localStorage.getItem('arjay-portfolio-theme');var resolved=p==='light'?'light':p==='dark'?'dark':(p==='system'?(window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):'dark');document.documentElement.classList.remove('dark','light');document.documentElement.classList.add(resolved);}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-screen font-sans selection:bg-violet-500/30 selection:text-sky-200 overflow-x-clip transition-colors duration-300">
        {children}
        <VisitTracker />
        <Analytics />
      </body>
    </html>
  );
}

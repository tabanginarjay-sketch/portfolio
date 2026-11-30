import type { Metadata, Viewport } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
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

export const metadata: Metadata = {
  title: "Ar-jay Tabangin | Developer, UI/UX Designer & Photo/Video Editor",
  description: "Personal Portfolio of Ar-jay Tabangin - Developer, UI/UX Designer, Certified Customer Service Professional, and Photo/Video Editor based in the Philippines.",
  keywords: ["Ar-jay Tabangin", "Ar-jay", "Developer", "UI/UX Designer", "Customer Service", "Photo Video Editor", "Portfolio", "Next.js", "React"],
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
  themeColor: "#000000",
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
      className={`${playfair.variable} ${plusJakarta.variable} dark antialiased scroll-smooth`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('arjay-portfolio-theme');if(t==='light'){document.documentElement.classList.remove('dark');document.documentElement.classList.add('light');}else if(t==='dark'){document.documentElement.classList.remove('light');document.documentElement.classList.add('dark');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-screen font-sans selection:bg-[#FF5A5F]/30 selection:text-[#FF5A5F] overflow-x-clip transition-colors duration-300">
        {children}
        <VisitTracker />
        <Analytics />
      </body>
    </html>
  );
}

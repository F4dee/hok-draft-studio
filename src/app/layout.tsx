import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HoK Draft Studio — Honor of Kings (Global) Pick/Ban & Meta Guide",
  description:
    "Interactive Honor of Kings (Global) Pick/Ban Simulator (6/8/10 Bans), Global BP (Fearless Draft), Team Comp & Matchup Analyzer, Squad Hero Pools, Counters & Items Guide.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "HoK Draft Studio",
  },
  icons: {
    icon: "/icons/hok-logo.png",
    apple: "/icons/hok-logo.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#050811",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="min-h-screen antialiased selection:bg-gold-500/30 selection:text-gold-300"
      >
        {children}
      </body>
    </html>
  );
}

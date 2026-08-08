import type { Metadata, Viewport } from "next";
import { Imbue, Victor_Mono } from "next/font/google";
import "./globals.css";

const imbue = Imbue({
  variable: "--font-imbue",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const victorMono = Victor_Mono({
  variable: "--font-victor-mono",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://frame.hhgoa.com"),
  title: "HH Goa 2026 Frame Generator | #FrameInGoa",
  description:
    "Turn your photo into a Hacker House Goa 2026 profile frame or Builder ID card in seconds. Free, no login, one pass. #FrameInGoa",
  openGraph: {
    title: "HH Goa 2026 Frame Generator",
    description: "Make your Hacker House Goa 2026 PFP frame or Builder ID card. #FrameInGoa",
    url: "https://frame.hhgoa.com",
    siteName: "HH Goa Frame Generator",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "HH Goa 2026 Frame Generator",
    description: "Make your Hacker House Goa 2026 PFP frame or Builder ID card. #FrameInGoa",
  },
  icons: {
    icon: "/favicon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0B6839",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${imbue.variable} ${victorMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-hh-green text-hh-cream font-mono">{children}</body>
    </html>
  );
}

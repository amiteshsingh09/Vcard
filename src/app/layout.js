import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata = {
  title: "vCard QR Generator | Professional Contact QR Codes",
  description: "Create beautiful, professional vCard QR codes instantly. Generate contact QR codes with your business information for easy sharing and networking.",
  keywords: "QR code generator, vCard, contact QR, business card QR, digital business card",
  authors: [{ name: "IB Group" }],
  creator: "IB Group",
  publisher: "IB Group",
  robots: "index, follow",
  viewport: "width=device-width, initial-scale=1",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#3b82f6" },
    { media: "(prefers-color-scheme: dark)", color: "#1e40af" }
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    title: "vCard QR Generator | Professional Contact QR Codes",
    description: "Create beautiful, professional vCard QR codes instantly. Generate contact QR codes with your business information for easy sharing and networking.",
    siteName: "vCard QR Generator",
  },
  twitter: {
    card: "summary_large_image",
    title: "vCard QR Generator | Professional Contact QR Codes",
    description: "Create beautiful, professional vCard QR codes instantly. Generate contact QR codes with your business information for easy sharing and networking.",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <meta name="theme-color" content="#3b82f6" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="format-detection" content="telephone=no" />
      </head>
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased bg-white text-gray-900 selection:bg-blue-500/20 selection:text-blue-900`}
        suppressHydrationWarning={true}
      >
        <div className="min-h-screen flex flex-col">
          <main className="flex-1">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}

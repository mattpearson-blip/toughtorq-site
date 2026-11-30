import type { Metadata } from "next";
import "./globals.css";

import { SiteHeader } from "../components/site-header";
import { SiteFooter } from "../components/site-footer";
import { QuoteCartProvider } from "../components/quote-cart-provider";
import { PublicAnalytics } from "../components/public-analytics";

export const metadata: Metadata = {
  title: {
    default: "ToughTorq | Industrial Torque, Bolting & Hydraulic Tools",
    template: "%s | ToughTorq",
  },
  description:
    "Manufacturer technical authority for ToughTorq industrial torque tools, hydraulic bolting systems, tensioning equipment, hydraulic pumps, cylinders, flange tools, engineering data, and product resources.",
  metadataBase: new URL("https://toughtorq.com"),
  referrer: "strict-origin",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f2f2f2] text-[#252525] antialiased">
        <QuoteCartProvider>
          <SiteHeader />

          <div className="min-h-[70vh]">
            {children}
          </div>

          <SiteFooter />
        </QuoteCartProvider>
        <PublicAnalytics enabled={process.env.VERCEL_ENV === "production"} />
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { getImageProps } from "next/image";
import { Alegreya, Alegreya_Sans } from "next/font/google";
import { COVER, SKIES, bootSky, coverSrc } from "@/components/site/sky";
import "./globals.css";

// A book face for a site drawn like a picture book: Alegreya for names and titles, its sans for the small print.
const alegreya = Alegreya({
  variable: "--font-alegreya",
  subsets: ["latin"],
  style: ["normal", "italic"],
});
const alegreyaSans = Alegreya_Sans({
  variable: "--font-alegreya-sans",
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
});

const description = "AI/ML engineer in Surat, India. Sanskrit language models, a GPT pretrained from scratch, and a small walking robot.";

export const metadata: Metadata = {
  metadataBase: new URL("https://divaxshah.com"),
  title: "Divax Shah",
  description,
  manifest: "/site.webmanifest",
  openGraph: {
    title: "Divax Shah",
    description,
    url: "https://divaxshah.com",
    siteName: "Divax Shah",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Divax Shah",
    description,
    creator: "@divax_shah_",
  },
};

// The same srcset next/image renders for each room drawing, so the head script can preload the right one.
const covers = Object.fromEntries(
  SKIES.map((s) => {
    const { props } = getImageProps({ src: coverSrc(s), alt: "", ...COVER });
    return [s, { srcSet: props.srcSet, sizes: props.sizes }];
  }),
);

export const viewport: Viewport = {
  themeColor: "#F8EDDC",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning data-sky="day">
      <head>
        {/* Picks the room for the visitor's time of day before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: `(${bootSky.toString()})(${JSON.stringify(covers)})` }} />
        {/* Google AdSense (site verification; no ad units placed). */}
        <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2559154804127739" crossOrigin="anonymous" />
      </head>
      <body className={`${alegreya.variable} ${alegreyaSans.variable} font-sans antialiased`}>{children}</body>
    </html>
  );
}

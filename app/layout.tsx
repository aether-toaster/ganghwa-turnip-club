import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";

const title = "강화순무클럽";
const description =
  "강화도 곳곳에서 먼저 온 사람의 마음을 만나고, 나만의 순무를 한 포기 심어보세요.";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host =
    requestHeaders.get("x-forwarded-host") ??
    requestHeaders.get("host") ??
    "localhost:3000";
  const protocol =
    requestHeaders.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  const metadataBase = new URL(`${protocol}://${host}`);

  return {
    metadataBase,
    title,
    description,
    applicationName: title,
    alternates: { canonical: "/" },
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "32x32" },
        { url: "/icon.png", type: "image/png", sizes: "512x512" },
      ],
      apple: [
        {
          url: "/apple-touch-icon.png",
          type: "image/png",
          sizes: "180x180",
        },
      ],
    },
    openGraph: {
      type: "website",
      locale: "ko_KR",
      siteName: title,
      title,
      description,
      url: "/",
      images: [
        {
          url: "/og.png?v=2",
          width: 1200,
          height: 630,
          alt: "강화순무클럽 — 강화도에 마음을 심는 디지털 방명록",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og.png?v=2"],
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FFF9EC",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="apple-touch-icon-precomposed"
          href="/apple-touch-icon-precomposed.png"
        />
        <link
          rel="preload"
          href="/assets/fonts/PretendardVariable.subset.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/assets/logo/logo.png"
          as="image"
        />
        <link
          rel="preload"
          href="/assets/turnips/turnip-main%20purple.png"
          as="image"
        />
        <link rel="preload" href="/data.js" as="script" />
        <link
          rel="preload"
          href="/app.js?v=plant-haptic-20260726"
          as="script"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}

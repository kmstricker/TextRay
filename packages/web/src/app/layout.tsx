/**
 * @file layout.tsx
 * @description Root layout component for TextRay application. Sets up fonts,
 * metadata, and global providers following the design system specifications.
 */

import "~/styles/globals.css";

import { type Metadata } from "next";
import { League_Spartan, Inter } from "next/font/google";

import { TRPCReactProvider } from "~/trpc/react";

export const metadata: Metadata = {
  title: "TextRay - AI-Powered Veterinary Radiology Study Guides",
  description: "Transform dense veterinary radiology textbooks into structured, interactive study materials using AI. Perfect for board exam preparation and clinical reference.",
  keywords: ["veterinary", "radiology", "study guide", "AI", "textbook", "PDF processing"],
  authors: [{ name: "TextRay Team" }],
  icons: [{ rel: "icon", url: "/favicon.ico" }],
};

// Load League Spartan for headings (following Theming document)
const leagueSpartan = League_Spartan({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-heading",
  display: "swap",
});

// Load Inter for body text (following Theming document)
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${leagueSpartan.variable} ${inter.variable}`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="antialiased">
        <TRPCReactProvider>{children}</TRPCReactProvider>
      </body>
    </html>
  );
}

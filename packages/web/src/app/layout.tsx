/**
 * @file layout.tsx
 * @description Root layout component for the TextRay application. Provides
 * global styling, font configuration, and tRPC provider setup for all pages.
 */

import "~/styles/globals.css";

import { type Metadata } from "next";
import { Geist } from "next/font/google";

import { TRPCReactProvider } from "~/trpc/react";

export const metadata: Metadata = {
  title: "TextRay - AI-Powered Textbook Study Guides",
  description: "Transform your veterinary radiology textbooks into structured, interactive study materials for board exam preparation.",
  icons: [{ rel: "icon", url: "/favicon.ico" }],
};

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geist.variable}`}>
      <body>
        <TRPCReactProvider>{children}</TRPCReactProvider>
      </body>
    </html>
  );
}

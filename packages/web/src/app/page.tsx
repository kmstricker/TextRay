/**
 * @file page.tsx
 * @description Main landing page for TextRay application with Neobrutalist design.
 * Features asymmetrical layout, bold typography, and high-contrast styling.
 */

import { HydrateClient } from "~/trpc/server";
import { FileUploader } from "~/app/_components/FileUploader";
import { BrutalCard } from "~/components/ui/BrutalCard";

export default function Home() {
  return (
    <HydrateClient>
      <main className="min-h-screen relative">
        {/* Header */}
        <header className="relative z-10 p-6">
          <BrutalCard className="inline-block p-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[var(--color-text-and-outline)] flex items-center justify-center">
                <span className="text-white text-xl font-bold">⚡</span>
              </div>
              <div>
                <h1 className="font-[var(--font-heading)] text-2xl text-[var(--color-text-and-outline)] font-extrabold">
                  TextRay
                </h1>
                <p className="font-medium text-sm text-[var(--color-text-and-outline)] tracking-wide">
                  AI-Powered Radiology Study Tool
                </p>
              </div>
            </div>
          </BrutalCard>
        </header>

        {/* Main Content - Asymmetrical Layout */}
        <div className="relative z-10 px-6 py-8">
          {/* Hero Section - Left Aligned */}
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Hero Text - Takes up 7 columns */}
              <div className="lg:col-span-7">
                <BrutalCard className="p-8 mb-8">
                  <h2 className="font-[var(--font-heading)] text-4xl lg:text-5xl text-[var(--color-text-and-outline)] font-extrabold leading-tight mb-6">
                    Transform Your Textbooks into Study Guides
                  </h2>
                  <p className="font-normal text-lg text-[var(--color-text-and-outline)] leading-relaxed">
                    Upload your veterinary radiology textbook and let AI create structured, 
                    interactive study materials for board exam preparation.
                  </p>
                </BrutalCard>

                {/* Features Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <BrutalCard className="p-6 text-center">
                    <div className="w-16 h-16 bg-[var(--color-text-and-outline)] mx-auto mb-4 flex items-center justify-center">
                      <span className="text-2xl">📄</span>
                    </div>
                    <h3 className="font-[var(--font-heading)] font-bold text-[var(--color-text-and-outline)] tracking-wide mb-2">
                      Easy Upload
                    </h3>
                    <p className="text-sm text-[var(--color-text-and-outline)] font-normal">
                      Drag and drop your PDF textbook to get started
                    </p>
                  </BrutalCard>

                  <BrutalCard className="p-6 text-center">
                    <div className="w-16 h-16 bg-[var(--color-text-and-outline)] mx-auto mb-4 flex items-center justify-center">
                      <span className="text-2xl">🧠</span>
                    </div>
                    <h3 className="font-[var(--font-heading)] font-bold text-[var(--color-text-and-outline)] tracking-wide mb-2">
                      AI Analysis
                    </h3>
                    <p className="text-sm text-[var(--color-text-and-outline)] font-normal">
                      Advanced AI extracts key concepts and imaging characteristics
                    </p>
                  </BrutalCard>

                  <BrutalCard className="p-6 text-center">
                    <div className="w-16 h-16 bg-[var(--color-text-and-outline)] mx-auto mb-4 flex items-center justify-center">
                      <span className="text-2xl">📊</span>
                    </div>
                    <h3 className="font-[var(--font-heading)] font-bold text-[var(--color-text-and-outline)] tracking-wide mb-2">
                      Export Options
                    </h3>
                    <p className="text-sm text-[var(--color-text-and-outline)] font-normal">
                      Generate clean PDFs or Google Slides presentations
                    </p>
                  </BrutalCard>
                </div>
              </div>

              {/* File Upload - Takes up 5 columns */}
              <div className="lg:col-span-5">
                <FileUploader />
              </div>
            </div>
          </div>
        </div>

        {/* Additional decorative shapes */}
        <div className="fixed bottom-10 left-10 w-24 h-24 bg-[var(--color-accent-secondary)] opacity-25 rounded-full pointer-events-none z-0"></div>
        <div className="fixed top-1/3 left-5 w-16 h-32 bg-[var(--color-text-and-outline)] opacity-10 rounded-full pointer-events-none z-0"></div>
      </main>
    </HydrateClient>
  );
}

/**
 * @file page.tsx
 * @description Main landing page for TextRay application. Provides the file upload
 * interface with notebook-style theming and handwritten aesthetic.
 */

import { HydrateClient } from "~/trpc/server";
import { FileUploader } from "~/app/_components/FileUploader";

export default function Home() {
  return (
    <HydrateClient>
      <main className="min-h-screen">
        {/* Header - positioned over the notebook paper */}
        <header className="relative z-10 pt-8 pb-4">
          <div className="container mx-auto px-20"> {/* Extra left padding for margin line */}
            <div className="flex items-center gap-4 mb-2">
              {/* Hand-drawn TextRay logo */}
              <div className="ink-border p-2 transform rotate-1">
                <svg
                  className="h-8 w-8"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <div>
                <h1 className="text-5xl highlighter-effect" style={{ fontFamily: 'var(--font-header)' }}>
                  TextRay
                </h1>
                <p className="text-lg mt-1" style={{ fontFamily: 'var(--font-handwritten)' }}>
                  AI-powered veterinary radiology study guide generator
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <div className="container mx-auto px-20 py-8"> {/* Extra left padding for margin line */}
          <div className="mx-auto max-w-4xl">
            {/* Hero Section */}
            <div className="text-center mb-16">
              <h2 className="text-4xl mb-6 highlighter-effect" style={{ fontFamily: 'var(--font-header)' }}>
                Transform Your Textbooks into Study Guides
              </h2>
              <p className="text-xl max-w-2xl mx-auto leading-relaxed" style={{ fontFamily: 'var(--font-handwritten)' }}>
                Upload your veterinary radiology textbook and let AI create structured, 
                interactive study materials for board exam preparation.
              </p>
            </div>

            {/* File Upload Component */}
            <FileUploader />

            {/* Features Section - Hand-drawn style */}
            <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-12">
              <div className="text-center transform -rotate-1">
                <div className="ink-border-dashed p-4 w-16 h-16 mx-auto mb-6 flex items-center justify-center transform rotate-2">
                  <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                <h3 className="text-xl mb-3 highlighter-effect" style={{ fontFamily: 'var(--font-header)' }}>
                  Easy Upload
                </h3>
                <p className="text-base leading-relaxed" style={{ fontFamily: 'var(--font-handwritten)' }}>
                  Simply drag and drop your PDF textbook to get started
                </p>
              </div>
              
              <div className="text-center transform rotate-1">
                <div className="ink-border-dashed p-4 w-16 h-16 mx-auto mb-6 flex items-center justify-center transform -rotate-1">
                  <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                </div>
                <h3 className="text-xl mb-3 highlighter-effect" style={{ fontFamily: 'var(--font-header)' }}>
                  AI Analysis
                </h3>
                <p className="text-base leading-relaxed" style={{ fontFamily: 'var(--font-handwritten)' }}>
                  Advanced AI extracts key concepts and imaging characteristics
                </p>
              </div>
              
              <div className="text-center transform -rotate-1">
                <div className="ink-border-dashed p-4 w-16 h-16 mx-auto mb-6 flex items-center justify-center transform rotate-1">
                  <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <h3 className="text-xl mb-3 highlighter-effect" style={{ fontFamily: 'var(--font-header)' }}>
                  Export Options
                </h3>
                <p className="text-base leading-relaxed" style={{ fontFamily: 'var(--font-handwritten)' }}>
                  Generate clean PDFs or Google Slides presentations
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Decorative doodles in margins */}
        <div className="fixed top-20 left-4 opacity-30 pointer-events-none">
          <svg width="40" height="60" viewBox="0 0 40 60" fill="none">
            <path d="M5 10 Q 20 5 35 10 Q 20 15 5 10" stroke="var(--color-ink-main)" strokeWidth="2" fill="none"/>
            <circle cx="20" cy="25" r="8" stroke="var(--color-ink-main)" strokeWidth="2" fill="none"/>
            <path d="M10 45 L 30 45 M 15 40 L 25 50" stroke="var(--color-ink-main)" strokeWidth="2"/>
          </svg>
        </div>

        <div className="fixed bottom-32 left-8 opacity-30 pointer-events-none transform rotate-12">
          <svg width="30" height="40" viewBox="0 0 30 40" fill="none">
            <ellipse cx="15" cy="20" rx="8" ry="12" stroke="var(--color-ink-main)" strokeWidth="2" fill="none"/>
            <path d="M15 8 Q 10 12 15 16 Q 20 12 15 8" stroke="var(--color-ink-main)" strokeWidth="2" fill="none"/>
            <circle cx="12" cy="18" r="1" fill="var(--color-ink-main)"/>
            <circle cx="18" cy="18" r="1" fill="var(--color-ink-main)"/>
          </svg>
        </div>
      </main>
    </HydrateClient>
  );
}

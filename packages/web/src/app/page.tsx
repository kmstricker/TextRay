/**
 * @file page.tsx
 * @description Main landing page for TextRay application. Implements UI guidelines
 * with single-column layout, decorative frame, and proper typography scale.
 */

import { HydrateClient } from "~/trpc/server";
import { FileUploader } from "~/app/_components/FileUploader";

export default function Home() {
  return (
    <HydrateClient>
      {/* Main container with decorative frame space */}
      <div className="min-h-screen bg-[--color-background-main]">
        {/* Central content pane with max-width constraint */}
        <div className="mx-auto max-w-screen-xl px-8 py-12 md:px-16">
          {/* Header Section */}
          <header className="mb-16 animate-fade-in">
            <div className="flex items-center gap-4 mb-8">
              <div className="rounded-lg bg-[--color-theme-pink] p-3 transition-standard btn-hover">
                <svg
                  className="h-8 w-8 text-white"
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
                <h1 className="text-h1 text-[--color-text-primary] mb-2">TextRay</h1>
                <p className="text-lg text-[--color-text-secondary] font-medium">
                  AI-powered veterinary radiology study guide generator
                </p>
              </div>
            </div>
          </header>

          {/* Hero Section */}
          <section className="text-center mb-20 animate-fade-in">
            <h2 className="text-h2 text-[--color-text-primary] mb-6 max-w-4xl mx-auto">
              Transform Textbooks into Study Guides
            </h2>
            <p className="text-xl text-[--color-text-secondary] max-w-3xl mx-auto leading-relaxed">
              Upload your veterinary radiology textbook and let AI create structured, 
              interactive study materials for board exam preparation and clinical reference.
            </p>
          </section>

          {/* File Upload Section */}
          <section className="mb-20 animate-fade-in">
            <FileUploader />
          </section>

          {/* Features Section */}
          <section className="animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
              <div className="text-center group">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[--color-theme-cyan] mb-6 transition-standard btn-hover group-hover:scale-110">
                  <svg 
                    className="h-8 w-8 text-white" 
                    fill="none" 
                    viewBox="0 0 24 24" 
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                <h3 className="text-h3 text-[--color-text-primary] mb-3">Easy Upload</h3>
                <p className="text-[--color-text-secondary] leading-relaxed">
                  Simply drag and drop your PDF textbook to get started with intelligent processing
                </p>
              </div>
              
              <div className="text-center group">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[--color-theme-pink] mb-6 transition-standard btn-hover group-hover:scale-110">
                  <svg 
                    className="h-8 w-8 text-white" 
                    fill="none" 
                    viewBox="0 0 24 24" 
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                </div>
                <h3 className="text-h3 text-[--color-text-primary] mb-3">AI Analysis</h3>
                <p className="text-[--color-text-secondary] leading-relaxed">
                  Advanced AI extracts key diagnostic criteria and imaging characteristics
                </p>
              </div>
              
              <div className="text-center group">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[--color-overprint-mix] mb-6 transition-standard btn-hover group-hover:scale-110">
                  <svg 
                    className="h-8 w-8 text-white" 
                    fill="none" 
                    viewBox="0 0 24 24" 
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <h3 className="text-h3 text-[--color-text-primary] mb-3">Export Options</h3>
                <p className="text-[--color-text-secondary] leading-relaxed">
                  Generate professional PDFs or Google Slides presentations
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </HydrateClient>
  );
}

/**
 * @file page.tsx
 * @description Beautiful, centered main page for TextRay with professional design
 * inspired by modern web applications. Follows @Theming specifications exactly.
 */

import { HydrateClient } from "~/trpc/server";
import { FileUploader } from "~/app/_components/FileUploader";

export default function Home() {
  return (
    <HydrateClient>
      <div className="page-container">
        {/* Header Section */}
        <div className="content-section fade-in">
          <div className="text-center mb-8">
            <h1 style={{ fontSize: '140px', fontWeight: '800', marginBottom: '0' }}>
              <span style={{ color: 'var(--accent-primary)' }}>Text</span>
              <span style={{ color: 'var(--text-primary)' }}>Ray</span>
            </h1>
          </div>
        </div>

        {/* Hero Section */}
        <div className="content-section slide-up">
          <h2 className="mb-6" style={{ fontSize: '36px' }}>
            Transform Your Textbooks into Study Guides
          </h2>
          <p className="mb-12" style={{ fontSize: '18px', lineHeight: '1.7', maxWidth: '640px', margin: '0 auto 48px' }}>
            Upload your veterinary radiology textbook and let AI create structured, 
            interactive study materials for board exam preparation.
          </p>
        </div>

        {/* File Upload Section */}
        <div className="content-section narrow">
          <FileUploader />
        </div>

        {/* Features Section */}
        <div className="content-section wide">
          <div className="feature-grid">
            <div className="card-feature fade-in">
              <div className="icon-container">
                <svg 
                  width="24"
                  height="24"
                  fill="none" 
                  viewBox="0 0 24 24" 
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              <h3>Easy Upload</h3>
              <p>
                Simply drag and drop your PDF textbook to get started with our intuitive interface
              </p>
            </div>
            
            <div className="card-feature fade-in" style={{ animationDelay: '0.2s' }}>
              <div className="icon-container">
                <svg 
                  width="24"
                  height="24"
                  fill="none" 
                  viewBox="0 0 24 24" 
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <h3>AI Analysis</h3>
              <p>
                Advanced AI extracts key concepts and imaging characteristics from your textbook
              </p>
            </div>
            
            <div className="card-feature fade-in" style={{ animationDelay: '0.4s' }}>
              <div className="icon-container">
                <svg 
                  width="24"
                  height="24"
                  fill="none" 
                  viewBox="0 0 24 24" 
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                </svg>
              </div>
              <h3>Export Options</h3>
              <p>
                Generate clean PDFs or Google Slides presentations ready for studying
              </p>
            </div>
          </div>
        </div>

      </div>
    </HydrateClient>
  );
}

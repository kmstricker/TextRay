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
          <div className="flex items-center justify-center gap-4 mb-8">
            <div className="icon-container">
              <svg
                width="28"
                height="28"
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
            <div className="text-center">
              <h1>TextRay</h1>
              <p className="ui-text">
                AI-powered veterinary radiology study guide generator
              </p>
            </div>
          </div>
        </div>

        {/* Hero Section */}
        <div className="content-section slide-up">
          <h2 className="mb-6">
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

        {/* Benefits Section */}
        <div className="content-section">
          <div className="card-large text-center" style={{ background: 'var(--accent-light)', border: '2px solid var(--accent-primary)' }}>
            <h3 style={{ color: 'var(--accent-primary)', marginBottom: 'var(--space-4)' }}>
              Want to use our platform for all 100 percent?
            </h3>
            <p style={{ marginBottom: 'var(--space-6)' }}>
              Register to the system by filling in only 2 fields and use the full functionality of the TextRay service!
            </p>
            <button className="btn btn-primary btn-large">
              Sign up now
            </button>
          </div>
        </div>
      </div>
    </HydrateClient>
  );
}

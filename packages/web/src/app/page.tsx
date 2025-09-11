/**
 * @file page.tsx
 * @description Minimalist professional main page for TextRay following updated
 * UI guidelines. Clean, corporate, and trustworthy aesthetic.
 */

import { HydrateClient } from "~/trpc/server";
import { FileUploader } from "~/app/_components/FileUploader";

export default function Home() {
  return (
    <HydrateClient>
      <div className="container py-16">
        <div className="grid">
          <div className="col-12">
            {/* Header */}
            <header className="mb-16">
              <div className="flex items-center gap-4 mb-4">
                <div className="file-icon">
                  <svg
                    width="20"
                    height="20"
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
                  <h1>TextRay</h1>
                  <p className="ui-text">
                    AI-powered veterinary radiology study guide generator
                  </p>
                </div>
              </div>
            </header>

            {/* Hero Section */}
            <section className="text-center mb-16">
              <h2 className="mb-6">
                Transform Your Textbooks into Study Guides
              </h2>
              <p className="mb-8" style={{ maxWidth: '600px', margin: '0 auto 32px' }}>
                Upload your veterinary radiology textbook and let AI create structured, 
                interactive study materials for board exam preparation.
              </p>
            </section>
          </div>

          {/* File Upload Section */}
          <div className="col-8" style={{ justifySelf: 'center' }}>
            <FileUploader />
          </div>

          {/* Features Section */}
          <div className="col-12 mt-16">
            <div className="grid">
              <div className="col-4">
                <div className="card text-center">
                  <div className="file-icon" style={{ margin: '0 auto 16px' }}>
                    <svg 
                      width="20"
                      height="20"
                      fill="none" 
                      viewBox="0 0 24 24" 
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                  </div>
                  <h3 className="mb-2">Easy Upload</h3>
                  <p>
                    Simply drag and drop your PDF textbook to get started
                  </p>
                </div>
              </div>
              
              <div className="col-4">
                <div className="card text-center">
                  <div className="file-icon" style={{ margin: '0 auto 16px' }}>
                    <svg 
                      width="20"
                      height="20"
                      fill="none" 
                      viewBox="0 0 24 24" 
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                  </div>
                  <h3 className="mb-2">AI Analysis</h3>
                  <p>
                    Advanced AI extracts key concepts and imaging characteristics
                  </p>
                </div>
              </div>
              
              <div className="col-4">
                <div className="card text-center">
                  <div className="file-icon" style={{ margin: '0 auto 16px' }}>
                    <svg 
                      width="20"
                      height="20"
                      fill="none" 
                      viewBox="0 0 24 24" 
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                    </svg>
                  </div>
                  <h3 className="mb-2">Export Options</h3>
                  <p>
                    Generate clean PDFs or Google Slides presentations
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </HydrateClient>
  );
}

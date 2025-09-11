/**
 * @file page.tsx
 * @description Main landing page for TextRay application. Provides the file upload
 * interface and serves as the primary entry point for users.
 */

import { HydrateClient } from "~/trpc/server";
import { FileUploader } from "~/app/_components/FileUploader";

export default function Home() {
  return (
    <HydrateClient>
      <main className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        {/* Header */}
        <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm">
          <div className="container mx-auto px-4 py-6">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-600 p-2">
                <svg
                  className="h-6 w-6 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">TextRay</h1>
                <p className="text-sm text-slate-600">
                  AI-powered veterinary radiology study guide generator
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <div className="container mx-auto px-4 py-12">
          <div className="mx-auto max-w-4xl">
            {/* Hero Section */}
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-slate-900 mb-4">
                Transform Your Textbooks into Study Guides
              </h2>
              <p className="text-xl text-slate-600 max-w-2xl mx-auto">
                Upload your veterinary radiology textbook and let AI create structured, 
                interactive study materials for board exam preparation.
              </p>
            </div>

            {/* File Upload Component */}
            <FileUploader />

            {/* Features Section */}
            <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="rounded-full bg-blue-100 p-3 w-12 h-12 mx-auto mb-4 flex items-center justify-center">
                  <svg className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">Easy Upload</h3>
                <p className="text-slate-600 text-sm">
                  Simply drag and drop your PDF textbook to get started
                </p>
              </div>
              
              <div className="text-center">
                <div className="rounded-full bg-green-100 p-3 w-12 h-12 mx-auto mb-4 flex items-center justify-center">
                  <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">AI Analysis</h3>
                <p className="text-slate-600 text-sm">
                  Advanced AI extracts key concepts and imaging characteristics
                </p>
              </div>
              
              <div className="text-center">
                <div className="rounded-full bg-purple-100 p-3 w-12 h-12 mx-auto mb-4 flex items-center justify-center">
                  <svg className="h-6 w-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">Export Options</h3>
                <p className="text-slate-600 text-sm">
                  Generate clean PDFs or Google Slides presentations
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </HydrateClient>
  );
}

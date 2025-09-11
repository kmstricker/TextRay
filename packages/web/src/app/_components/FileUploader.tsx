/**
 * @file FileUploader.tsx
 * @description Main file upload component for TextRay. Handles drag-and-drop upload,
 * file validation, progress tracking, and job creation for PDF processing.
 */

"use client";

import { useState, useCallback, type DragEvent, type ChangeEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { api } from "~/trpc/react";

interface UploadState {
  file: File | null;
  uploadProgress: number;
  isUploading: boolean;
  isDragOver: boolean;
  jobId: string | null;
  error: string | null;
}

const initialState: UploadState = {
  file: null,
  uploadProgress: 0,
  isUploading: false,
  isDragOver: false,
  jobId: null,
  error: null,
};

export function FileUploader() {
  const [state, setState] = useState<UploadState>(initialState);

  // tRPC mutations
  const requestUploadUrl = api.upload.requestUploadUrl.useMutation();
  const startProcessingJob = api.upload.startProcessingJob.useMutation();

  /**
   * Validates if the selected file meets requirements.
   */
  const validateFile = useCallback((file: File): string | null => {
    if (!file.type.includes("pdf")) {
      return "Please select a PDF file";
    }
    
    const maxSize = 700 * 1024 * 1024; // 700MB
    if (file.size > maxSize) {
      return "File size must be less than 700MB";
    }

    return null;
  }, []);

  /**
   * Handles file selection from file input or drag-and-drop.
   */
  const handleFileSelect = useCallback((file: File) => {
    const error = validateFile(file);
    if (error) {
      setState(prev => ({ ...prev, error }));
      return;
    }

    setState(prev => ({
      ...prev,
      file,
      error: null,
      uploadProgress: 0,
      jobId: null,
    }));
  }, [validateFile]);

  /**
   * Handles drag events for the drop zone.
   */
  const handleDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setState(prev => ({ ...prev, isDragOver: true }));
  }, []);

  const handleDragLeave = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setState(prev => ({ ...prev, isDragOver: false }));
  }, []);

  const handleDrop = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setState(prev => ({ ...prev, isDragOver: false }));

    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0]) {
      handleFileSelect(files[0]);
    }
  }, [handleFileSelect]);

  /**
   * Handles file input change event.
   */
  const handleFileInputChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0 && files[0]) {
      handleFileSelect(files[0]);
    }
  }, [handleFileSelect]);

  /**
   * Uploads file to GCS and starts processing job.
   */
  const handleProcessText = useCallback(async () => {
    if (!state.file) return;

    setState(prev => ({ ...prev, isUploading: true, error: null }));

    try {
      // Step 1: Get signed upload URL
      const uploadUrlResult = await requestUploadUrl.mutateAsync({
        filename: state.file.name,
        contentType: state.file.type,
        fileSizeBytes: state.file.size,
      });

      // Step 2: Upload file to GCS with progress tracking
      await axios.put(uploadUrlResult.signedUrl, state.file, {
        headers: {
          "Content-Type": state.file.type,
        },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setState(prev => ({ ...prev, uploadProgress: progress }));
          }
        },
      });

      // Step 3: Start processing job
      const jobResult = await startProcessingJob.mutateAsync({
        gcsFilename: uploadUrlResult.gcsFilename,
        originalFilename: state.file.name,
        fileSizeBytes: state.file.size,
      });

      setState(prev => ({
        ...prev,
        jobId: jobResult.jobId,
        isUploading: false,
        uploadProgress: 100,
      }));

    } catch (error) {
      console.error("Upload failed:", error);
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : "Upload failed",
        isUploading: false,
        uploadProgress: 0,
      }));
    }
  }, [state.file, requestUploadUrl, startProcessingJob]);

  /**
   * Resets the component to initial state.
   */
  const handleReset = useCallback(() => {
    setState(initialState);
  }, []);

  return (
    <div className="w-full max-w-2xl mx-auto">
      <AnimatePresence mode="wait">
        {!state.file ? (
          // File Upload Zone - Notebook Style
          <motion.div
            key="upload-zone"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`
              relative p-12 text-center transition-all duration-200 transform -rotate-1
              ${state.isDragOver 
                ? "ink-border bg-[var(--color-highlighter-yellow)] mix-blend-multiply" 
                : "ink-border-dashed hover:ink-border"
              }
            `}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileInputChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            
            <div className="space-y-6">
              <div className="mx-auto w-20 h-20 ink-border-dashed flex items-center justify-center transform rotate-2">
                <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              
              <div>
                <h3 className="text-2xl mb-4 highlighter-effect" style={{ fontFamily: 'var(--font-header)' }}>
                  Upload Your Textbook
                </h3>
                <p className="text-lg mb-4 leading-relaxed" style={{ fontFamily: 'var(--font-handwritten)' }}>
                  Drag and drop your PDF file here, or click to browse
                </p>
                <p className="text-base opacity-75" style={{ fontFamily: 'var(--font-handwritten)' }}>
                  Supports PDF files up to 700MB
                </p>
              </div>
            </div>
          </motion.div>
        ) : (
          // File Selected/Processing View - Notebook Style
          <motion.div
            key="processing-zone"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="ink-border p-8 transform rotate-1"
          >
            <div className="space-y-8">
              {/* File Info */}
              <div className="flex items-center gap-6">
                <div className="w-16 h-16 ink-border-dashed flex items-center justify-center transform -rotate-2">
                  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h3 className="text-xl mb-1 highlighter-effect" style={{ fontFamily: 'var(--font-header)' }}>
                    {state.file.name}
                  </h3>
                  <p className="text-base" style={{ fontFamily: 'var(--font-handwritten)' }}>
                    {(state.file.size / (1024 * 1024)).toFixed(1)} MB
                  </p>
                </div>
                <button
                  onClick={handleReset}
                  disabled={state.isUploading}
                  className="hand-drawn-btn p-3 disabled:opacity-50"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Progress Bar - Highlighter Style */}
              {state.isUploading && (
                <div className="space-y-4">
                  <div className="flex justify-between text-lg" style={{ fontFamily: 'var(--font-handwritten)' }}>
                    <span>Uploading...</span>
                    <span className="highlighter-effect">{state.uploadProgress}%</span>
                  </div>
                  <div className="progress-highlighter h-6">
                    <div 
                      className="progress-fill"
                      style={{ width: `${state.uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Error Message - Hand-drawn style */}
              {state.error && (
                <div className="ink-border p-6 bg-[var(--color-highlighter-pink)] mix-blend-multiply">
                  <div className="flex items-center gap-3">
                    <svg className="w-6 h-6 transform rotate-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L2.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                    <span className="text-lg" style={{ fontFamily: 'var(--font-handwritten)' }}>
                      {state.error}
                    </span>
                  </div>
                </div>
              )}

              {/* Success Message - Hand-drawn style */}
              {state.jobId && (
                <div className="ink-border p-6 bg-[var(--color-highlighter-green)] mix-blend-multiply">
                  <div className="flex items-center gap-3">
                    <svg className="w-6 h-6 transform -rotate-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <div style={{ fontFamily: 'var(--font-handwritten)' }}>
                      <p className="text-lg mb-1">Upload successful!</p>
                      <p className="text-base opacity-75">
                        Job ID: <span className="highlighter-effect font-mono">{state.jobId}</span>
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Button - Hand-drawn style */}
              {!state.jobId && (
                <button
                  onClick={handleProcessText}
                  disabled={state.isUploading || requestUploadUrl.isPending || startProcessingJob.isPending}
                  className="w-full hand-drawn-btn py-4 px-8 text-xl disabled:opacity-50"
                  style={{ fontFamily: 'var(--font-handwritten)' }}
                >
                  {state.isUploading ? "Uploading..." : "Process Text"}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

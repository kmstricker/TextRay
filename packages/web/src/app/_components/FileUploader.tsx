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
    <div className="w-full max-w-3xl mx-auto">
      <AnimatePresence mode="wait">
        {!state.file ? (
          // File Upload Zone - Following UI Guidelines
          <motion.div
            key="upload-zone"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`
              relative border-2 border-dashed rounded-2xl p-16 text-center transition-standard focus-ring
              ${state.isDragOver 
                ? "border-[--color-theme-cyan] bg-[--color-theme-cyan]/10" 
                : "border-[--color-border-light] bg-white hover:border-[--color-theme-cyan] hover:bg-[--color-theme-cyan]/5"
              }
            `}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            tabIndex={0}
            role="button"
            aria-label="Upload PDF file - drag and drop or click to browse"
          >
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileInputChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer focus-ring"
              aria-label="Choose PDF file"
            />
            
            <div className="space-y-6">
              <div className="mx-auto w-20 h-20 bg-[--color-theme-cyan]/15 rounded-full flex items-center justify-center mb-6">
                <svg 
                  className="w-10 h-10 text-[--color-theme-cyan]" 
                  fill="none" 
                  viewBox="0 0 24 24" 
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              
              <div>
                <h3 className="text-h3 text-[--color-text-primary] mb-4">
                  Upload Your Textbook
                </h3>
                <p className="text-lg text-[--color-text-secondary] mb-6 max-w-md mx-auto">
                  Drag & Drop PDF or Click to Browse
                </p>
                <p className="text-sm text-[--color-text-secondary] opacity-75">
                  Supports PDF files up to 700MB
                </p>
              </div>
            </div>
          </motion.div>
        ) : (
          // File Selected/Processing View - Following UI Guidelines
          <motion.div
            key="processing-zone"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-white rounded-2xl border border-[--color-border-light] p-8 shadow-sm"
          >
            <div className="space-y-8">
              {/* File Info */}
              <div className="flex items-center gap-6">
                <div className="w-14 h-14 bg-[--color-theme-pink]/15 rounded-xl flex items-center justify-center">
                  <svg 
                    className="w-7 h-7 text-[--color-theme-pink]" 
                    fill="none" 
                    viewBox="0 0 24 24" 
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h3 className="text-h3 text-[--color-text-primary] mb-1">{state.file.name}</h3>
                  <p className="text-[--color-text-secondary]">
                    {(state.file.size / (1024 * 1024)).toFixed(1)} MB PDF
                  </p>
                </div>
                <button
                  onClick={handleReset}
                  disabled={state.isUploading}
                  className="p-2 text-[--color-text-secondary] hover:text-[--color-theme-pink] disabled:opacity-50 transition-standard focus-ring rounded-lg"
                  aria-label="Remove file and start over"
                >
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Progress Bar - Following UI Guidelines */}
              {state.isUploading && (
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-[--color-text-secondary]">Uploading to cloud storage...</span>
                    <span className="text-[--color-text-primary] font-semibold">{state.uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-[--color-border-light] rounded-full h-3">
                    <div 
                      className="bg-[--color-theme-cyan] h-3 rounded-full transition-all duration-300"
                      style={{ width: `${state.uploadProgress}%` }}
                      role="progressbar"
                      aria-valuenow={state.uploadProgress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Upload progress: ${state.uploadProgress}%`}
                    />
                  </div>
                </div>
              )}

              {/* Error Message - Following Status Colors */}
              {state.error && (
                <div className="p-6 bg-[--color-status-error]/10 border border-[--color-status-error]/20 rounded-xl">
                  <div className="flex items-center gap-3">
                    <svg 
                      className="w-6 h-6 text-[--color-status-error] flex-shrink-0" 
                      fill="none" 
                      viewBox="0 0 24 24" 
                      stroke="currentColor"
                      strokeWidth={2}
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L2.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                    <span className="text-[--color-status-error] font-medium">{state.error}</span>
                  </div>
                </div>
              )}

              {/* Success Message - Following Status Colors */}
              {state.jobId && (
                <div className="p-6 bg-[--color-status-success]/10 border border-[--color-status-success]/20 rounded-xl">
                  <div className="flex items-center gap-3">
                    <svg 
                      className="w-6 h-6 text-[--color-status-success] flex-shrink-0" 
                      fill="none" 
                      viewBox="0 0 24 24" 
                      stroke="currentColor"
                      strokeWidth={2}
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <div>
                      <p className="text-[--color-status-success] font-medium mb-1">Upload successful!</p>
                      <p className="text-[--color-text-secondary] text-sm">
                        Processing job created: <code className="font-mono bg-white/60 px-2 py-1 rounded">{state.jobId}</code>
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Button - Following Button Guidelines */}
              {!state.jobId && (
                <button
                  onClick={handleProcessText}
                  disabled={state.isUploading || requestUploadUrl.isPending || startProcessingJob.isPending}
                  className={`
                    w-full py-4 px-8 rounded-xl font-semibold text-lg text-white
                    transition-standard focus-ring btn-hover btn-active
                    ${state.isUploading || requestUploadUrl.isPending || startProcessingJob.isPending
                      ? "bg-[--color-border-light] cursor-not-allowed opacity-50"
                      : "bg-[--color-theme-pink] hover:bg-[--color-theme-pink]/90"
                    }
                  `}
                  aria-label={state.isUploading ? "Uploading file" : "Start processing textbook"}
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

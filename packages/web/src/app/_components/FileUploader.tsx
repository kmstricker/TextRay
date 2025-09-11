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
          // File Upload Zone
          <motion.div
            key="upload-zone"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`
              relative border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-200
              ${state.isDragOver 
                ? "border-blue-400 bg-blue-50" 
                : "border-slate-300 bg-white hover:border-blue-300 hover:bg-blue-50/50"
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
            
            <div className="space-y-4">
              <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              
              <div>
                <h3 className="text-xl font-semibold text-slate-900 mb-2">
                  Upload Your Textbook
                </h3>
                <p className="text-slate-600 mb-4">
                  Drag and drop your PDF file here, or click to browse
                </p>
                <p className="text-sm text-slate-500">
                  Supports PDF files up to 700MB
                </p>
              </div>
            </div>
          </motion.div>
        ) : (
          // File Selected/Processing View
          <motion.div
            key="processing-zone"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-white rounded-2xl border border-slate-200 p-8"
          >
            <div className="space-y-6">
              {/* File Info */}
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                  <svg className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-slate-900">{state.file.name}</h3>
                  <p className="text-sm text-slate-600">
                    {(state.file.size / (1024 * 1024)).toFixed(1)} MB
                  </p>
                </div>
                <button
                  onClick={handleReset}
                  disabled={state.isUploading}
                  className="p-2 text-slate-400 hover:text-slate-600 disabled:opacity-50"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Progress Bar */}
              {state.isUploading && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Uploading...</span>
                    <span className="text-slate-900 font-medium">{state.uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${state.uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Error Message */}
              {state.error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L2.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                    <span className="text-red-700 text-sm">{state.error}</span>
                  </div>
                </div>
              )}

              {/* Success Message */}
              {state.jobId && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="text-green-700 text-sm">
                      Upload successful! Job ID: <code className="font-mono">{state.jobId}</code>
                    </span>
                  </div>
                </div>
              )}

              {/* Action Button */}
              {!state.jobId && (
                <button
                  onClick={handleProcessText}
                  disabled={state.isUploading || requestUploadUrl.isPending || startProcessingJob.isPending}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200"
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

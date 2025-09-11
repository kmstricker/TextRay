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
    <div style={{ width: '100%', maxWidth: '600px', margin: '0 auto' }}>
      <AnimatePresence mode="wait">
        {!state.file ? (
          // File Upload Zone
          <motion.div
            key="upload-zone"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`upload-area ${state.isDragOver ? 'drag-over' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            style={{ position: 'relative' }}
          >
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileInputChange}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                opacity: 0,
                cursor: 'pointer'
              }}
            />
            
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <div 
                className="rounded-full shadow-sm"
                style={{
                  width: '64px',
                  height: '64px',
                  backgroundColor: 'rgba(0, 169, 165, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <svg 
                  style={{ width: '32px', height: '32px' }}
                  fill="none" 
                  viewBox="0 0 24 24" 
                  stroke="var(--theme-cyan)"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              
              <div>
                <h3 className="mb-3">Upload Your Textbook</h3>
                <p className="mb-4">
                  Drag and drop your PDF file here, or click to browse
                </p>
                <p className="text-small text-secondary">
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
            className="rounded-lg shadow p-8"
            style={{ backgroundColor: 'white' }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* File Info */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div 
                  className="rounded-lg shadow-sm"
                  style={{
                    width: '48px',
                    height: '48px',
                    backgroundColor: 'rgba(217, 3, 104, 0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <svg 
                    style={{ width: '24px', height: '24px' }}
                    fill="none" 
                    viewBox="0 0 24 24" 
                    stroke="var(--theme-pink)"
                    strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                </div>
                <div style={{ flex: 1 }}>
                  <h3 className="mb-1">{state.file.name}</h3>
                  <p className="text-small text-secondary">
                    {(state.file.size / (1024 * 1024)).toFixed(1)} MB
                  </p>
                </div>
                <button
                  onClick={handleReset}
                  disabled={state.isUploading}
                  style={{
                    padding: '8px',
                    background: 'none',
                    border: 'none',
                    cursor: state.isUploading ? 'not-allowed' : 'pointer',
                    opacity: state.isUploading ? 0.5 : 1,
                    color: 'var(--text-secondary)',
                    transition: 'var(--transition-standard)'
                  }}
                  onMouseEnter={(e) => {
                    if (!state.isUploading) {
                      e.currentTarget.style.color = 'var(--text-primary)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = 'var(--text-secondary)';
                  }}
                >
                  <svg style={{ width: '20px', height: '20px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Progress Bar */}
              {state.isUploading && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="text-small text-secondary">Uploading...</span>
                    <span className="text-small" style={{ fontWeight: 600 }}>{state.uploadProgress}%</span>
                  </div>
                  <div className="progress-bar">
                    <div 
                      className="progress-fill"
                      style={{ width: `${state.uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Error Message */}
              {state.error && (
                <div className="status-badge error p-4 rounded-lg">
                  <svg style={{ width: '20px', height: '20px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L2.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                  <span>{state.error}</span>
                </div>
              )}

              {/* Success Message */}
              {state.jobId && (
                <div className="status-badge success p-4 rounded-lg">
                  <svg style={{ width: '20px', height: '20px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>
                    Upload successful! Job ID: <code style={{ fontFamily: 'monospace', fontSize: '0.9em' }}>{state.jobId}</code>
                  </span>
                </div>
              )}

              {/* Action Button */}
              {!state.jobId && (
                <button
                  onClick={handleProcessText}
                  disabled={state.isUploading || requestUploadUrl.isPending || startProcessingJob.isPending}
                  className="btn btn-primary"
                  style={{ width: '100%', padding: '16px 24px' }}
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

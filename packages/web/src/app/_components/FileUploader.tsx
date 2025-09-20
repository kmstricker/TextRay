/**
 * @file FileUploader.tsx
 * @description Professional file upload component with detailed progress tracking,
 * time estimates, and comprehensive user feedback for TextRay PDF processing.
 */

"use client";

import { useState, useCallback, useEffect, type DragEvent, type ChangeEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { api } from "~/trpc/react";
import { JobStatus } from "./JobStatus";

interface UploadState {
  file: File | null;
  uploadProgress: number;
  isUploading: boolean;
  isDragOver: boolean;
  jobId: string | null;
  error: string | null;
  currentStep: string;
  estimatedTimeRemaining: number;
  startTime: number | null;
}

const initialState: UploadState = {
  file: null,
  uploadProgress: 0,
  isUploading: false,
  isDragOver: false,
  jobId: null,
  error: null,
  currentStep: "",
  estimatedTimeRemaining: 0,
  startTime: null,
};

// Processing steps with estimated durations (in seconds)
const PROCESSING_STEPS = [
  { name: "Uploading file", duration: 30, description: "Securely uploading your PDF to cloud storage" },
  { name: "Starting job", duration: 5, description: "Initializing processing pipeline" },
  { name: "Converting PDF", duration: 120, description: "Converting PDF to structured text format" },
  { name: "AI Analysis", duration: 180, description: "Extracting key concepts and imaging characteristics" },
  { name: "Creating outline", duration: 60, description: "Organizing content into study guide format" },
];

export function FileUploader() {
  const [state, setState] = useState<UploadState>(initialState);

  // tRPC mutations
  const requestUploadUrl = api.upload.requestUploadUrl.useMutation();
  const startProcessingJob = api.upload.startProcessingJob.useMutation();

  /**
   * Formats time remaining into readable format.
   */
  const formatTimeRemaining = useCallback((seconds: number): string => {
    if (seconds < 60) return `${Math.round(seconds)}s`;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.round(seconds % 60);
    return `${minutes}m ${remainingSeconds}s`;
  }, []);

  /**
   * Updates estimated time remaining based on current progress
   */
  const updateTimeEstimate = useCallback((progress: number, stepIndex: number) => {
    if (!state.startTime) return;
    
    const elapsed = (Date.now() - state.startTime) / 1000;
    const totalEstimatedTime = PROCESSING_STEPS.reduce((sum, step) => sum + step.duration, 0);
    const progressRatio = progress / 100;
    const estimatedTotal = elapsed / progressRatio;
    const remaining = Math.max(0, estimatedTotal - elapsed);
    
    setState(prev => ({ ...prev, estimatedTimeRemaining: remaining }));
  }, [state.startTime]);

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
      currentStep: "",
      estimatedTimeRemaining: 0,
      startTime: null,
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
   * Uploads file to GCS and starts processing job with detailed progress tracking.
   */
  const handleProcessText = useCallback(async () => {
    if (!state.file) return;

    setState(prev => ({ 
      ...prev, 
      isUploading: true, 
      error: null,
      startTime: Date.now(),
      currentStep: PROCESSING_STEPS[0]!.name,
      estimatedTimeRemaining: PROCESSING_STEPS.reduce((sum, step) => sum + step.duration, 0)
    }));

    try {
      // Step 1: Get signed upload URL
      setState(prev => ({ 
        ...prev, 
        currentStep: PROCESSING_STEPS[0]!.name,
        uploadProgress: 5 
      }));

      const uploadUrlResult = await requestUploadUrl.mutateAsync({
        filename: state.file.name,
        contentType: state.file.type,
        fileSizeBytes: state.file.size,
      });

      // Step 2: Upload file to GCS with progress tracking
      setState(prev => ({ ...prev, uploadProgress: 10 }));
      
      await axios.put(uploadUrlResult.signedUrl, state.file, {
        headers: {
          "Content-Type": state.file.type,
        },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            // Map upload progress to 10-70% of total progress
            const mappedProgress = 10 + (progress * 0.6);
            setState(prev => ({ ...prev, uploadProgress: mappedProgress }));
            updateTimeEstimate(mappedProgress, 0);
          }
        },
      });

      // Step 3: Start processing job
      setState(prev => ({ 
        ...prev, 
        currentStep: PROCESSING_STEPS[1]!.name,
        uploadProgress: 75 
      }));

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
        currentStep: "Upload complete",
        estimatedTimeRemaining: 0,
      }));

    } catch (error) {
      console.error("Processing failed:", error);
      
      // Extract more specific error message
      let errorMessage = "Failed to start processing job";
      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (typeof error === 'object' && error !== null && 'message' in error) {
        errorMessage = String(error.message);
      }

      setState(prev => ({
        ...prev,
        error: errorMessage,
        isUploading: false,
        uploadProgress: 0,
        currentStep: "",
        estimatedTimeRemaining: 0,
      }));
    }
  }, [state.file, requestUploadUrl, startProcessingJob, updateTimeEstimate]);

  /**
   * Resets the component to initial state.
   */
  const handleReset = useCallback(() => {
    setState(initialState);
  }, []);

  /**
   * Cancels the current upload process.
   */
  const handleCancelUpload = useCallback(() => {
    // Reset to initial state to cancel upload
    setState(initialState);
  }, []);

  return (
    <div>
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
            onClick={() => document.getElementById('file-input')?.click()}
            style={{ position: 'relative', cursor: 'pointer' }}
          >
            <input
              id="file-input"
              type="file"
              accept=".pdf"
              onChange={handleFileInputChange}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                opacity: 0,
                cursor: 'pointer',
                pointerEvents: 'none'
              }}
            />
            
            <div className="upload-area-content">
              <div className="icon-container" style={{ width: '80px', height: '80px', marginBottom: 'var(--space-8)' }}>
                <svg 
                  width="36"
                  height="36"
                  fill="none" 
                  viewBox="0 0 24 24" 
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              
              <div className="text-center">
                <h3 style={{ marginBottom: 'var(--space-4)' }}>Upload Your Textbook</h3>
                <p style={{ fontSize: '16px', marginBottom: 'var(--space-6)' }}>
                  Drag and drop your PDF file here, or click to browse
                </p>
                <p className="ui-text" style={{ color: 'var(--text-secondary)' }}>
                  Supports PDF files up to 700MB
                </p>
              </div>
            </div>

            {/* Error Message */}
            {state.error && (
              <div className="status-badge status-error" style={{ 
                position: 'absolute', 
                bottom: '-60px', 
                left: '0', 
                right: '0',
                padding: 'var(--space-4)' 
              }}>
                <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L2.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <span>{state.error}</span>
              </div>
            )}
          </motion.div>
        ) : (
          // File Selected/Processing View
          <motion.div
            key="processing-zone"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="card-large"
          >
            <div className="flex flex-col gap-8">
              {/* File Info */}
              <div className="file-info">
                <div className="file-icon">
                  <svg 
                    width="24"
                    height="24"
                    fill="none" 
                    viewBox="0 0 24 24" 
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="file-details">
                  <div className="file-name">{state.file.name}</div>
                  <div className="file-size">
                    {(state.file.size / (1024 * 1024)).toFixed(1)} MB
                  </div>
                </div>
                {!state.isUploading && (
                  <button
                    onClick={handleReset}
                    className="btn btn-secondary"
                    style={{ padding: 'var(--space-2)', minWidth: 'auto', height: 'auto' }}
                  >
                    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>

              {/* Progress Section */}
              {state.isUploading && (
                <div className="progress-container">
                  <div className="progress-text">
                    <span>{state.currentStep}</span>
                    <div className="flex items-center gap-4">
                      <span style={{ fontWeight: '600', color: 'var(--accent-primary)' }}>{state.uploadProgress}%</span>
                      <button
                        onClick={handleCancelUpload}
                        className="btn btn-secondary"
                        style={{ 
                          padding: 'var(--space-2)', 
                          minWidth: 'auto', 
                          height: 'auto',
                          fontSize: '12px'
                        }}
                        title="Cancel upload"
                      >
                        <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  <div className="progress-bar">
                    <div 
                      className="progress-fill"
                      style={{ 
                        width: `${state.uploadProgress}%`,
                        background: 'var(--accent-primary)'
                      }}
                    />
                  </div>
                  <div className="progress-description">
                    {PROCESSING_STEPS.find(step => step.name === state.currentStep)?.description || "Processing your file..."}
                  </div>
                  {state.estimatedTimeRemaining > 0 && (
                    <div className="progress-description" style={{ marginTop: 'var(--space-2)', fontStyle: 'italic' }}>
                      Estimated time remaining: {formatTimeRemaining(state.estimatedTimeRemaining)}
                    </div>
                  )}
                </div>
              )}

              {/* Error Message */}
              {state.error && (
                <div className="status-badge status-error" style={{ padding: 'var(--space-5)', width: '100%' }}>
                  <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L2.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                  <div>
                    <div style={{ fontWeight: 600 }}>Upload Failed</div>
                    <div className="ui-text" style={{ marginTop: 'var(--space-2)' }}>{state.error}</div>
                  </div>
                </div>
              )}

              {/* Action Button */}
              {!state.jobId && !state.isUploading && (
                <button
                  onClick={handleProcessText}
                  disabled={requestUploadUrl.isPending || startProcessingJob.isPending}
                  className="btn btn-primary btn-large"
                  style={{ width: '100%' }}
                >
                  <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  Process Textbook
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Job Status Display */}
      {state.jobId && (
        <JobStatus 
          jobId={state.jobId} 
          onComplete={() => {
            // Could add completion handling here
            console.log("Job completed successfully!");
          }}
        />
      )}
    </div>
  );
}
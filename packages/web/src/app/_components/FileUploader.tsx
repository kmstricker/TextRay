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
   * Formats time remaining into readable format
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

  return (
    <div className="w-full">
      <AnimatePresence mode="wait">
        {!state.file ? (
          // File Upload Zone
          <motion.div
            key="upload-zone"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`upload-zone ${state.isDragOver ? 'drag-over' : ''}`}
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
            
            <div className="flex flex-col items-center gap-6">
              <div className="file-icon" style={{ width: '64px', height: '64px' }}>
                <svg 
                  width="32"
                  height="32"
                  fill="none" 
                  viewBox="0 0 24 24" 
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              
              <div className="text-center">
                <h3 className="text-xl font-semibold mb-2">Upload Your Textbook</h3>
                <p className="text-secondary mb-4">
                  Drag and drop your PDF file here, or click to browse
                </p>
                <p className="text-sm text-muted">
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
            className="card"
          >
            <div className="flex flex-col gap-6">
              {/* File Info */}
              <div className="file-info">
                <div className="file-icon">
                  <svg 
                    width="20"
                    height="20"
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
                    className="btn-secondary"
                    style={{ padding: '8px', minWidth: 'auto' }}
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
                    <span className="font-medium">{state.currentStep}</span>
                    <span className="font-medium">{state.uploadProgress}%</span>
                  </div>
                  <div className="progress-bar">
                    <div 
                      className="progress-fill"
                      style={{ width: `${state.uploadProgress}%` }}
                    />
                  </div>
                  <div className="progress-description">
                    {PROCESSING_STEPS.find(step => step.name === state.currentStep)?.description || "Processing your file..."}
                    {state.estimatedTimeRemaining > 0 && (
                      <span className="ml-2">
                        • Estimated time remaining: {formatTimeRemaining(state.estimatedTimeRemaining)}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Error Message */}
              {state.error && (
                <div className="status-badge status-error p-4 rounded">
                  <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L2.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                  <div>
                    <div className="font-medium">Upload Failed</div>
                    <div className="text-sm mt-1">{state.error}</div>
                  </div>
                </div>
              )}

              {/* Success Message */}
              {state.jobId && (
                <div className="status-badge status-success p-4 rounded">
                  <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  <div>
                    <div className="font-medium">Upload Successful!</div>
                    <div className="text-sm mt-1">
                      Your textbook is being processed. Job ID: <code className="font-mono text-xs">{state.jobId}</code>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Button */}
              {!state.jobId && !state.isUploading && (
                <button
                  onClick={handleProcessText}
                  disabled={requestUploadUrl.isPending || startProcessingJob.isPending}
                  className="btn btn-primary btn-lg"
                  style={{ width: '100%' }}
                >
                  Process Textbook
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

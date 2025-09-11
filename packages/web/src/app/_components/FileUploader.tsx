/**
 * @file FileUploader.tsx
 * @description Neobrutalist file upload component for TextRay. Features bold styling,
 * thick borders, and dramatic hover effects following the design system.
 */

"use client";

import { useState, useCallback, type DragEvent, type ChangeEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { api } from "~/trpc/react";
import { BrutalCard } from "~/components/ui/BrutalCard";
import { BrutalButton } from "~/components/ui/BrutalButton";
import { validatePDFFile, formatFileSize } from "~/lib/utils";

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

  // Use the utility function for validation
  const validateFile = useCallback((file: File): string | null => {
    const result = validatePDFFile(file);
    return result.success ? null : result.error;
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
    <div className="w-full">
      <AnimatePresence mode="wait">
        {!state.file ? (
          // File Upload Zone - Neobrutalist Style
          <motion.div
            key="upload-zone"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <BrutalCard 
              variant="upload" 
              isDragOver={state.isDragOver}
              className="relative p-12 text-center cursor-pointer"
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
                <div className="mx-auto w-20 h-20 bg-[var(--color-accent-primary)] flex items-center justify-center">
                  <span className="text-3xl text-[var(--color-background-main)]">📄</span>
                </div>
                
                <div>
                  <h3 className="font-[var(--font-heading)] text-2xl text-[var(--color-text-primary)] font-extrabold mb-4">
                    Upload Your Textbook
                  </h3>
                  <p className="font-medium text-[var(--color-text-primary)] tracking-wide mb-2">
                    Drag and Drop Your PDF Here
                  </p>
                  <p className="text-sm text-[var(--color-text-secondary)] font-medium">
                    OR CLICK TO BROWSE • MAX 700MB
                  </p>
                </div>
              </div>
            </BrutalCard>
          </motion.div>
        ) : (
          // File Selected/Processing View - Neobrutalist Style
          <motion.div
            key="processing-zone"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <BrutalCard className="p-8">
              <div className="space-y-6">
                {/* File Info */}
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-[var(--color-accent-primary)] flex items-center justify-center">
                    <span className="text-2xl text-[var(--color-background-main)]">📄</span>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-[var(--font-heading)] font-bold text-[var(--color-text-primary)] tracking-wide text-lg">
                      {state.file.name}
                    </h3>
                    <p className="text-[var(--color-text-secondary)] font-medium">
                      {formatFileSize(state.file.size)}
                    </p>
                  </div>
                  <button
                    onClick={handleReset}
                    disabled={state.isUploading}
                    className="w-10 h-10 bg-[var(--color-text-secondary)] text-[var(--color-background-main)] font-bold text-xl hover:bg-[var(--color-accent-primary)] transition-colors duration-150 disabled:opacity-50"
                  >
                    ✕
                  </button>
                </div>

                {/* Progress Bar - Dark Theme Style */}
                {state.isUploading && (
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="font-medium text-[var(--color-text-primary)] tracking-wide">
                        Uploading...
                      </span>
                      <span className="font-bold text-[var(--color-text-primary)]">
                        {state.uploadProgress}%
                      </span>
                    </div>
                    <div className="w-full h-6 bg-[var(--color-background-main)] border-[2px] border-[var(--color-text-secondary)]">
                      <div 
                        className="h-full bg-[var(--color-accent-primary)] transition-all duration-150 ease-out"
                        style={{ width: `${state.uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Error Message */}
                {state.error && (
                  <div className="p-4 bg-[var(--color-background-main)] border-[2px] border-[var(--color-accent-primary)]">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">⚠️</span>
                      <span className="font-medium text-[var(--color-text-primary)] tracking-wide">
                        {state.error}
                      </span>
                    </div>
                  </div>
                )}

                {/* Success Message */}
                {state.jobId && (
                  <div className="p-4 bg-[var(--color-accent-primary)] border-[2px] border-[var(--color-text-secondary)]">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">✅</span>
                      <div>
                        <span className="font-medium text-[var(--color-background-main)] tracking-wide block">
                          Upload Successful!
                        </span>
                        <span className="text-[var(--color-background-main)] font-mono text-sm">
                          Job ID: {state.jobId}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Action Button */}
                {!state.jobId && (
                  <BrutalButton
                    onClick={handleProcessText}
                    disabled={state.isUploading || requestUploadUrl.isPending || startProcessingJob.isPending}
                    isLoading={state.isUploading || requestUploadUrl.isPending || startProcessingJob.isPending}
                    variant="primary"
                    size="large"
                    className="w-full"
                  >
                    Process Text
                  </BrutalButton>
                )}
              </div>
            </BrutalCard>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

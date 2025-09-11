/**
 * @file JobStatus.tsx
 * @description Component for displaying real-time job status with polling mechanism.
 * Shows current processing step, progress, and estimated completion time.
 */

"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { api } from "~/trpc/react";

interface JobStatusProps {
  jobId: string;
  onComplete?: () => void;
}

// Processing steps with visual indicators
const PROCESSING_STEPS = [
  { 
    status: "QUEUED", 
    name: "Queued", 
    description: "Your file is in the processing queue",
    step: 1,
    total: 5
  },
  { 
    status: "CONVERTING", 
    name: "Converting PDF", 
    description: "Converting PDF to structured text format using marker-pdf",
    step: 2,
    total: 5
  },
  { 
    status: "ANALYZING", 
    name: "AI Analysis", 
    description: "Extracting key concepts and imaging characteristics with Gemini AI",
    step: 3,
    total: 5
  },
  { 
    status: "VECTORIZING", 
    name: "Creating Vectors", 
    description: "Generating embeddings and storing in vector database",
    step: 4,
    total: 5
  },
  { 
    status: "COMPLETE", 
    name: "Complete", 
    description: "Your study guide is ready for download",
    step: 5,
    total: 5
  },
];

export function JobStatus({ jobId, onComplete }: JobStatusProps) {
  const [pollingEnabled, setPollingEnabled] = useState(true);

  // Poll job status every 5 seconds
  const { data: jobStatus, error } = api.upload.getJobStatus.useQuery(
    { jobId },
    {
      enabled: pollingEnabled,
      refetchInterval: 5000, // 5 seconds
      refetchIntervalInBackground: true,
    }
  );

  // Stop polling when job is complete or failed
  useEffect(() => {
    if (jobStatus?.status === "COMPLETE" || jobStatus?.status === "FAILED") {
      setPollingEnabled(false);
      if (jobStatus.status === "COMPLETE" && onComplete) {
        onComplete();
      }
    }
  }, [jobStatus?.status, onComplete]);

  if (error) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="job-status"
      >
        <div className="status-badge status-error p-4">
          <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L2.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <div>
            <div style={{ fontWeight: 500 }}>Error Loading Job Status</div>
            <div className="ui-text" style={{ marginTop: '4px' }}>
              Unable to fetch job status. Please refresh the page.
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  if (!jobStatus) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="job-status"
      >
        <div className="flex items-center gap-4">
          <div className="file-icon">
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </div>
          <div>
            <div style={{ fontWeight: 500 }}>Loading job status...</div>
            <div className="ui-text">Job ID: <span className="job-id">{jobId}</span></div>
          </div>
        </div>
      </motion.div>
    );
  }

  const currentStep = PROCESSING_STEPS.find(step => step.status === jobStatus.status) || PROCESSING_STEPS[0];
  const progressPercentage = (currentStep!.step / currentStep!.total) * 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="job-status"
    >
      <div className="job-status-header">
        <div>
          <h3 className="mb-1">Processing Your Textbook</h3>
          <div className="ui-text">Job ID: <span className="job-id">{jobId}</span></div>
        </div>
        <div className={`status-badge ${
          jobStatus.status === "COMPLETE" ? "status-success" : 
          jobStatus.status === "FAILED" ? "status-error" : 
          "status-processing"
        }`}>
          {jobStatus.status === "COMPLETE" && (
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          )}
          {jobStatus.status === "FAILED" && (
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          )}
          {!["COMPLETE", "FAILED"].includes(jobStatus.status) && (
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          )}
          {currentStep!.name}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="progress-container" style={{ marginTop: '16px' }}>
        <div className="progress-text">
          <span>Step {currentStep!.step} of {currentStep!.total}</span>
          <span>{Math.round(progressPercentage)}%</span>
        </div>
        <div className="progress-bar">
          <div 
            className="progress-fill"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
        <div className="progress-description">
          {currentStep!.description}
          {jobStatus.statusMessage && (
            <span> • {jobStatus.statusMessage}</span>
          )}
        </div>
      </div>

      {/* Error Message */}
      {jobStatus.status === "FAILED" && jobStatus.errorMessage && (
        <div className="status-badge status-error p-4" style={{ marginTop: '16px' }}>
          <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L2.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <div>
            <div style={{ fontWeight: 500 }}>Processing Failed</div>
            <div className="ui-text" style={{ marginTop: '4px' }}>{jobStatus.errorMessage}</div>
          </div>
        </div>
      )}

      {/* Completion Message */}
      {jobStatus.status === "COMPLETE" && (
        <div className="status-badge status-success p-4" style={{ marginTop: '16px' }}>
          <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          <div>
            <div style={{ fontWeight: 500 }}>Processing Complete!</div>
            <div className="ui-text" style={{ marginTop: '4px' }}>
              Your study guide has been generated successfully.
            </div>
          </div>
        </div>
      )}

      {/* Timestamps */}
      <div className="flex justify-between ui-text" style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border-light)' }}>
        <span>Started: {new Date(jobStatus.createdAt).toLocaleString()}</span>
        {jobStatus.completedAt && (
          <span>Completed: {new Date(jobStatus.completedAt).toLocaleString()}</span>
        )}
      </div>
    </motion.div>
  );
}

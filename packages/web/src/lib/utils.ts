/**
 * @file utils.ts
 * @description Utility functions for TextRay application, including class name
 * merging and common helper functions.
 */

import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Combines class names using clsx and tailwind-merge for optimal class handling.
 *
 * @param inputs - Class values to combine
 * @returns string The merged class names
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formats file size in bytes to human-readable format.
 *
 * @param bytes - File size in bytes
 * @returns string Formatted file size (e.g., "1.5 MB")
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

/**
 * Validates if a file is a PDF and within size limits.
 *
 * @param file - File to validate
 * @param maxSizeMB - Maximum file size in MB (default: 700)
 * @returns object Validation result with success flag and error message
 */
export function validatePDFFile(file: File, maxSizeMB: number = 700) {
  if (!file.type.includes("pdf")) {
    return {
      success: false,
      error: "Please select a PDF file"
    };
  }
  
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    return {
      success: false,
      error: `File size must be less than ${maxSizeMB}MB`
    };
  }

  return {
    success: true,
    error: null
  };
}

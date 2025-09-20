/**
 * @file upload.ts
 * @description tRPC router for handling file uploads and job management.
 * Provides endpoints for generating signed upload URLs and managing processing jobs.
 */

import { z } from "zod";
import { Storage } from "@google-cloud/storage";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";
import { jobs } from "~/server/db/schema";
import { eq, desc } from "drizzle-orm";
import { env } from "~/env";
import celery from "~/server/celery";

// Initialize Google Cloud Storage client
const storage = new Storage({
  projectId: env.GOOGLE_CLOUD_PROJECT_ID,
  keyFilename: env.GOOGLE_APPLICATION_CREDENTIALS,
});

const bucket = storage.bucket(env.GOOGLE_CLOUD_STORAGE_BUCKET);

export const uploadRouter = createTRPCRouter({
  /**
   * Generates a signed URL for direct upload to Google Cloud Storage.
   *
   * @param filename - The name of the file to upload
   * @returns Object containing the signed URL and GCS filename
   */
  requestUploadUrl: publicProcedure
    .input(
      z.object({
        filename: z.string().min(1).max(255),
        contentType: z.string().default("application/pdf"),
        fileSizeBytes: z.number().min(1).max(700 * 1024 * 1024), // 700MB max
      })
    )
    .mutation(async ({ input }) => {
      // Generate unique filename with timestamp prefix
      const timestamp = Date.now();
      const sanitizedFilename = input.filename.replace(/[^a-zA-Z0-9.-]/g, "_");
      const gcsFilename = `uploads/${timestamp}-${sanitizedFilename}`;

      try {
        // Generate v4 signed URL for PUT upload
        const [signedUrl] = await bucket
          .file(gcsFilename)
          .getSignedUrl({
            version: "v4",
            action: "write",
            expires: Date.now() + 15 * 60 * 1000, // 15 minutes
            contentType: input.contentType,
          });

        return {
          signedUrl,
          gcsFilename,
          uploadExpiry: new Date(Date.now() + 15 * 60 * 1000),
        };
      } catch (error) {
        console.error("Failed to generate signed URL:", error);
        throw new Error("Failed to generate upload URL");
      }
    }),

  /**
   * Creates a new job record and triggers background processing.
   *
   * @param gcsFilename - The filename in Google Cloud Storage
   * @param originalFilename - The original filename from user's device
   * @param fileSizeBytes - Size of the uploaded file in bytes
   * @returns The created job record
   */
  startProcessingJob: publicProcedure
    .input(
      z.object({
        gcsFilename: z.string().min(1),
        originalFilename: z.string().min(1),
        fileSizeBytes: z.number().min(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        // Create job record in database
        const [job] = await ctx.db
          .insert(jobs)
          .values({
            filename: input.gcsFilename,
            originalFilename: input.originalFilename,
            fileSizeBytes: input.fileSizeBytes,
            status: "QUEUED",
            statusMessage: "Job queued for processing",
          })
          .returning();

        if (!job) {
          throw new Error("Failed to create job record");
        }

        // Step 3: Trigger the Celery task in the Python worker.
        // This is an asynchronous call. It sends a message to the Redis
        // queue, which the Python/Celery worker is listening to.
        // The first argument is the EXACT name of the task in Python.
        // The second argument is an array of positional arguments for the task.
        await celery.sendTask("src.textray_worker.tasks.pipeline.process_textbook", [
          job.id,
          input.gcsFilename,
        ]);

        console.log(`Successfully queued job ${job.id} for file ${input.gcsFilename}`);

        return {
          jobId: job.id,
          status: job.status,
          message: "Job created successfully",
        };
      } catch (error) {
        console.error("Failed to create processing job:", error);
        throw new Error("Failed to start processing job");
      }
    }),

  /**
   * Gets the status of a processing job.
   *
   * @param jobId - The UUID of the job to check
   * @returns Current job status and metadata
   */
  getJobStatus: publicProcedure
    .input(
      z.object({
        jobId: z.string().uuid(),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const job = await ctx.db
          .select()
          .from(jobs)
          .where(eq(jobs.id, input.jobId))
          .limit(1);

        if (!job[0]) {
          throw new Error("Job not found");
        }

        return {
          id: job[0].id,
          status: job[0].status,
          statusMessage: job[0].statusMessage,
          originalFilename: job[0].originalFilename,
          createdAt: job[0].createdAt,
          updatedAt: job[0].updatedAt,
          completedAt: job[0].completedAt,
          errorMessage: job[0].errorMessage,
        };
      } catch (error) {
        console.error("Failed to get job status:", error);
        throw new Error("Failed to retrieve job status");
      }
    }),

  /**
   * Gets recent jobs for monitoring dashboard.
   * 
   * @returns Array of recent job records
   */
  getRecentJobs: publicProcedure
    .query(async ({ ctx }) => {
      try {
        const recentJobs = await ctx.db
          .select()
          .from(jobs)
          .orderBy(desc(jobs.createdAt))
          .limit(10);

        return recentJobs;
      } catch (error) {
        console.error("Failed to get recent jobs:", error);
        throw new Error("Failed to retrieve recent jobs");
      }
    }),
});

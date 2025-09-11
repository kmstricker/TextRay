/**
 * @file schema.ts
 * @description Database schema definitions for TextRay application using Drizzle ORM.
 * Defines tables for job processing, status tracking, and user uploads.
 */

import { sql } from "drizzle-orm";
import { index, pgEnum, pgTableCreator, uuid, varchar, timestamp, text } from "drizzle-orm/pg-core";

/**
 * Multi-project schema configuration for Drizzle ORM.
 * @see https://orm.drizzle.team/docs/goodies#multi-project-schema
 */
export const createTable = pgTableCreator((name) => `textray_${name}`);

/**
 * Enum for job processing status values.
 */
export const jobStatusEnum = pgEnum("job_status", [
  "QUEUED",
  "CONVERTING", 
  "ANALYZING",
  "VECTORIZING",
  "COMPLETE",
  "FAILED"
]);

/**
 * Job table for tracking PDF processing jobs.
 * Stores metadata about uploaded PDFs and their processing status.
 */
export const jobs = createTable(
  "job",
  (d) => ({
    id: uuid("id").primaryKey().defaultRandom(),
    filename: varchar("filename", { length: 255 }).notNull(),
    originalFilename: varchar("original_filename", { length: 255 }).notNull(),
    status: jobStatusEnum("status").default("QUEUED").notNull(),
    statusMessage: text("status_message"),
    fileSizeBytes: d.bigint("file_size_bytes", { mode: "number" }),
    celeryTaskId: varchar("celery_task_id", { length: 255 }),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .$onUpdate(() => new Date()),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  }),
  (t) => [
    index("job_status_idx").on(t.status),
    index("job_created_at_idx").on(t.createdAt),
    index("job_celery_task_idx").on(t.celeryTaskId),
  ]
);

// Type exports for use in tRPC procedures
export type Job = typeof jobs.$inferSelect;
export type NewJob = typeof jobs.$inferInsert;

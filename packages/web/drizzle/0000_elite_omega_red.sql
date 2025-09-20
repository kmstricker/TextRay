CREATE TYPE "public"."job_status" AS ENUM('QUEUED', 'CONVERTING', 'ANALYZING', 'VECTORIZING', 'COMPLETE', 'FAILED');--> statement-breakpoint
CREATE TABLE "textray_job" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"filename" varchar(255) NOT NULL,
	"original_filename" varchar(255) NOT NULL,
	"status" "job_status" DEFAULT 'QUEUED' NOT NULL,
	"status_message" text,
	"file_size_bytes" bigint,
	"celery_task_id" varchar(255),
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp with time zone,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE INDEX "job_status_idx" ON "textray_job" USING btree ("status");--> statement-breakpoint
CREATE INDEX "job_created_at_idx" ON "textray_job" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "job_celery_task_idx" ON "textray_job" USING btree ("celery_task_id");
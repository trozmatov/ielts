-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('STUDENT', 'ADMIN');

-- CreateEnum
CREATE TYPE "Skill" AS ENUM ('LISTENING', 'READING', 'WRITING', 'SPEAKING', 'GRAMMAR_VOCAB');

-- CreateEnum
CREATE TYPE "ContentStatus" AS ENUM ('BETA', 'ACTIVE', 'RETIRED');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('QUEUED', 'GENERATING', 'VALIDATING', 'REJECTED', 'BETA', 'ACTIVE', 'RETIRED');

-- CreateEnum
CREATE TYPE "PlacementStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED');

-- CreateEnum
CREATE TYPE "RoadmapPhase" AS ENUM ('FOUNDATION', 'SKILL_BUILDING', 'EXAM_STRATEGIES', 'FULL_PRACTICE');

-- CreateEnum
CREATE TYPE "RoadmapItemStatus" AS ENUM ('LOCKED', 'CURRENT', 'COMPLETED');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'REVIEWED', 'RESOLVED', 'DISMISSED');

-- CreateEnum
CREATE TYPE "SubmissionStatus" AS ENUM ('QUEUED', 'GRADING', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT,
    "google_id" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'STUDENT',
    "name" TEXT,
    "target_band" DOUBLE PRECISION NOT NULL DEFAULT 6.5,
    "exam_date" TIMESTAMP(3),
    "daily_minutes" INTEGER NOT NULL DEFAULT 20,
    "interests" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "onboarding_completed" BOOLEAN NOT NULL DEFAULT false,
    "estimated_bands" JSONB,
    "xp" INTEGER NOT NULL DEFAULT 0,
    "level" INTEGER NOT NULL DEFAULT 1,
    "settings" JSONB NOT NULL DEFAULT '{"darkMode":false,"largeFont":false,"liteMode":false}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "user_agent" TEXT,
    "ip_address" TEXT,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_results" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "status" "PlacementStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "current_section" TEXT NOT NULL DEFAULT 'GRAMMAR_VOCAB',
    "answers" JSONB NOT NULL DEFAULT '{}',
    "grammar_vocab_band" DOUBLE PRECISION,
    "listening_band" DOUBLE PRECISION,
    "reading_band" DOUBLE PRECISION,
    "writing_band" DOUBLE PRECISION,
    "speaking_band" DOUBLE PRECISION,
    "overall_band" DOUBLE PRECISION,
    "weak_points" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "placement_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roadmaps" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "target_band" DOUBLE PRECISION NOT NULL,
    "exam_date" TIMESTAMP(3),
    "daily_minutes" INTEGER NOT NULL,
    "skill_weights" JSONB NOT NULL,
    "current_phase" "RoadmapPhase" NOT NULL DEFAULT 'FOUNDATION',
    "total_weeks" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_adapted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "roadmaps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roadmap_items" (
    "id" TEXT NOT NULL,
    "roadmap_id" TEXT NOT NULL,
    "week_number" INTEGER NOT NULL,
    "day_number" INTEGER NOT NULL,
    "order_index" INTEGER NOT NULL,
    "phase" "RoadmapPhase" NOT NULL,
    "skill" "Skill" NOT NULL,
    "exercise_type" TEXT NOT NULL,
    "is_mini_test" BOOLEAN NOT NULL DEFAULT false,
    "is_vocab_review" BOOLEAN NOT NULL DEFAULT false,
    "content_item_id" TEXT,
    "status" "RoadmapItemStatus" NOT NULL DEFAULT 'LOCKED',
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "roadmap_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content_items" (
    "id" TEXT NOT NULL,
    "skill" "Skill" NOT NULL,
    "type" TEXT NOT NULL,
    "band" DOUBLE PRECISION NOT NULL,
    "topic" TEXT NOT NULL,
    "cefr" TEXT NOT NULL,
    "status" "ContentStatus" NOT NULL DEFAULT 'BETA',
    "payload" JSONB NOT NULL,
    "audio_key" TEXT,
    "embedding" vector(768),
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "content_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "generation_jobs" (
    "id" TEXT NOT NULL,
    "skill" "Skill" NOT NULL,
    "type" TEXT NOT NULL,
    "band" DOUBLE PRECISION NOT NULL,
    "topic" TEXT NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "status" "JobStatus" NOT NULL DEFAULT 'QUEUED',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 3,
    "logs" JSONB NOT NULL DEFAULT '[]',
    "error_message" TEXT,
    "content_item_id" TEXT,
    "cost_usd" DECIMAL(10,6),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "generation_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "item_stats" (
    "content_item_id" TEXT NOT NULL,
    "attempts_count" INTEGER NOT NULL DEFAULT 0,
    "correct_count" INTEGER NOT NULL DEFAULT 0,
    "correct_rate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "avg_time_sec" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "discrimination" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "calibrated_band" DOUBLE PRECISION,
    "last_calibrated_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "item_stats_pkey" PRIMARY KEY ("content_item_id")
);

-- CreateTable
CREATE TABLE "content_reports" (
    "id" TEXT NOT NULL,
    "content_item_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "comment" TEXT,
    "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "content_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attempts" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "content_item_id" TEXT NOT NULL,
    "roadmap_item_id" TEXT,
    "skill" "Skill" NOT NULL,
    "answers" JSONB NOT NULL,
    "score_raw" INTEGER NOT NULL,
    "score_max" INTEGER NOT NULL,
    "estimated_band" DOUBLE PRECISION,
    "xp_earned" INTEGER NOT NULL DEFAULT 0,
    "time_sec" INTEGER NOT NULL,
    "client_attempt_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_seen_items" (
    "user_id" TEXT NOT NULL,
    "content_item_id" TEXT NOT NULL,
    "seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_seen_items_pkey" PRIMARY KEY ("user_id","content_item_id")
);

-- CreateTable
CREATE TABLE "writing_submissions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "content_item_id" TEXT,
    "placement_id" TEXT,
    "task_type" TEXT NOT NULL,
    "essay_text" TEXT NOT NULL,
    "word_count" INTEGER NOT NULL,
    "status" "SubmissionStatus" NOT NULL DEFAULT 'QUEUED',
    "ai_feedback" JSONB,
    "overall_band" DOUBLE PRECISION,
    "admin_override_band" DOUBLE PRECISION,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "writing_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "speaking_submissions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "content_item_id" TEXT,
    "placement_id" TEXT,
    "part" TEXT NOT NULL,
    "audio_key" TEXT NOT NULL,
    "duration_sec" INTEGER NOT NULL,
    "transcript" TEXT,
    "status" "SubmissionStatus" NOT NULL DEFAULT 'QUEUED',
    "ai_feedback" JSONB,
    "overall_band" DOUBLE PRECISION,
    "admin_override_band" DOUBLE PRECISION,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "speaking_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vocab_cards" (
    "id" TEXT NOT NULL,
    "word" TEXT NOT NULL,
    "ipa" TEXT,
    "part_of_speech" TEXT,
    "topic" TEXT NOT NULL,
    "cefr" TEXT NOT NULL,
    "definition_en" TEXT NOT NULL,
    "translation_uz" TEXT NOT NULL,
    "example_en" TEXT NOT NULL,
    "collocations" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "audio_key" TEXT,
    "source_content_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vocab_cards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_vocab_progress" (
    "user_id" TEXT NOT NULL,
    "vocab_card_id" TEXT NOT NULL,
    "ease_factor" DOUBLE PRECISION NOT NULL DEFAULT 2.5,
    "interval_days" INTEGER NOT NULL DEFAULT 0,
    "repetitions" INTEGER NOT NULL DEFAULT 0,
    "next_review_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_reviewed_at" TIMESTAMP(3),

    CONSTRAINT "user_vocab_progress_pkey" PRIMARY KEY ("user_id","vocab_card_id")
);

-- CreateTable
CREATE TABLE "streaks" (
    "user_id" TEXT NOT NULL,
    "current_streak" INTEGER NOT NULL DEFAULT 0,
    "longest_streak" INTEGER NOT NULL DEFAULT 0,
    "last_active_date" TIMESTAMP(3),
    "today_minutes" INTEGER NOT NULL DEFAULT 0,
    "weekly_report" JSONB NOT NULL DEFAULT '{}',
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "streaks_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "push_subscriptions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "reminder_time" TEXT NOT NULL DEFAULT '20:00',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "push_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cost_log" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "service" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "job_id" TEXT,
    "tokens_in" INTEGER NOT NULL DEFAULT 0,
    "tokens_out" INTEGER NOT NULL DEFAULT 0,
    "characters" INTEGER NOT NULL DEFAULT 0,
    "cost_usd" DECIMAL(10,6) NOT NULL,

    CONSTRAINT "cost_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_google_id_key" ON "users"("google_id");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "refresh_tokens_user_id_expires_at_idx" ON "refresh_tokens"("user_id", "expires_at");

-- CreateIndex
CREATE INDEX "placement_results_user_id_status_idx" ON "placement_results"("user_id", "status");

-- CreateIndex
CREATE INDEX "roadmaps_user_id_is_active_idx" ON "roadmaps"("user_id", "is_active");

-- CreateIndex
CREATE INDEX "roadmap_items_roadmap_id_week_number_day_number_idx" ON "roadmap_items"("roadmap_id", "week_number", "day_number");

-- CreateIndex
CREATE INDEX "roadmap_items_roadmap_id_status_idx" ON "roadmap_items"("roadmap_id", "status");

-- CreateIndex
CREATE INDEX "content_items_skill_type_band_status_idx" ON "content_items"("skill", "type", "band", "status");

-- CreateIndex
CREATE INDEX "content_items_status_created_at_idx" ON "content_items"("status", "created_at");

-- CreateIndex
CREATE INDEX "generation_jobs_status_priority_created_at_idx" ON "generation_jobs"("status", "priority", "created_at");

-- CreateIndex
CREATE INDEX "content_reports_content_item_id_status_idx" ON "content_reports"("content_item_id", "status");

-- CreateIndex
CREATE INDEX "content_reports_user_id_idx" ON "content_reports"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "attempts_client_attempt_id_key" ON "attempts"("client_attempt_id");

-- CreateIndex
CREATE INDEX "attempts_user_id_created_at_idx" ON "attempts"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "attempts_content_item_id_idx" ON "attempts"("content_item_id");

-- CreateIndex
CREATE INDEX "writing_submissions_user_id_status_created_at_idx" ON "writing_submissions"("user_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "speaking_submissions_user_id_status_created_at_idx" ON "speaking_submissions"("user_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "vocab_cards_topic_cefr_idx" ON "vocab_cards"("topic", "cefr");

-- CreateIndex
CREATE UNIQUE INDEX "vocab_cards_word_topic_key" ON "vocab_cards"("word", "topic");

-- CreateIndex
CREATE INDEX "user_vocab_progress_user_id_next_review_at_idx" ON "user_vocab_progress"("user_id", "next_review_at");

-- CreateIndex
CREATE UNIQUE INDEX "push_subscriptions_endpoint_key" ON "push_subscriptions"("endpoint");

-- CreateIndex
CREATE INDEX "push_subscriptions_user_id_is_active_idx" ON "push_subscriptions"("user_id", "is_active");

-- CreateIndex
CREATE INDEX "cost_log_date_service_idx" ON "cost_log"("date", "service");

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_results" ADD CONSTRAINT "placement_results_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roadmaps" ADD CONSTRAINT "roadmaps_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roadmap_items" ADD CONSTRAINT "roadmap_items_roadmap_id_fkey" FOREIGN KEY ("roadmap_id") REFERENCES "roadmaps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roadmap_items" ADD CONSTRAINT "roadmap_items_content_item_id_fkey" FOREIGN KEY ("content_item_id") REFERENCES "content_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "generation_jobs" ADD CONSTRAINT "generation_jobs_content_item_id_fkey" FOREIGN KEY ("content_item_id") REFERENCES "content_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_stats" ADD CONSTRAINT "item_stats_content_item_id_fkey" FOREIGN KEY ("content_item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_content_item_id_fkey" FOREIGN KEY ("content_item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_content_item_id_fkey" FOREIGN KEY ("content_item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_roadmap_item_id_fkey" FOREIGN KEY ("roadmap_item_id") REFERENCES "roadmap_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_seen_items" ADD CONSTRAINT "user_seen_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_seen_items" ADD CONSTRAINT "user_seen_items_content_item_id_fkey" FOREIGN KEY ("content_item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "writing_submissions" ADD CONSTRAINT "writing_submissions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "writing_submissions" ADD CONSTRAINT "writing_submissions_content_item_id_fkey" FOREIGN KEY ("content_item_id") REFERENCES "content_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "writing_submissions" ADD CONSTRAINT "writing_submissions_placement_id_fkey" FOREIGN KEY ("placement_id") REFERENCES "placement_results"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "speaking_submissions" ADD CONSTRAINT "speaking_submissions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "speaking_submissions" ADD CONSTRAINT "speaking_submissions_content_item_id_fkey" FOREIGN KEY ("content_item_id") REFERENCES "content_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "speaking_submissions" ADD CONSTRAINT "speaking_submissions_placement_id_fkey" FOREIGN KEY ("placement_id") REFERENCES "placement_results"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vocab_cards" ADD CONSTRAINT "vocab_cards_source_content_id_fkey" FOREIGN KEY ("source_content_id") REFERENCES "content_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_vocab_progress" ADD CONSTRAINT "user_vocab_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_vocab_progress" ADD CONSTRAINT "user_vocab_progress_vocab_card_id_fkey" FOREIGN KEY ("vocab_card_id") REFERENCES "vocab_cards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "streaks" ADD CONSTRAINT "streaks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- HNSW index for fast cosine similarity search on 768-dim Gemini embeddings
CREATE INDEX "content_items_embedding_hnsw_idx" ON "content_items" USING hnsw ("embedding" vector_cosine_ops);

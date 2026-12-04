-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('SUPER_ADMIN', 'STAFF', 'SUBSCRIBER', 'AGENT');

-- CreateEnum
CREATE TYPE "SubscriberStatus" AS ENUM ('PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'SUSPENDED', 'DELETION_REQUESTED', 'DELETED');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('CREATED', 'ACTIVE', 'PAST_DUE', 'HALTED', 'CANCEL_SCHEDULED', 'CANCELLED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "ConsentKind" AS ENUM ('TERMS', 'PRIVACY', 'DAMAGE_POLICY');

-- CreateEnum
CREATE TYPE "TitleStatus" AS ENUM ('ACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "CopyStatus" AS ENUM ('AVAILABLE', 'RESERVED', 'OUT_WITH_SUBSCRIBER', 'IN_INSPECTION', 'DAMAGED', 'RETIRED');

-- CreateEnum
CREATE TYPE "CopyCondition" AS ENUM ('LIKE_NEW', 'GOOD', 'FAIR');

-- CreateEnum
CREATE TYPE "CatalogueImportStatus" AS ENUM ('VALIDATING', 'READY', 'HAS_ERRORS', 'COMMITTING', 'COMMITTED', 'FAILED');

-- CreateEnum
CREATE TYPE "BucketListStatus" AS ENUM ('EDITABLE', 'SUBMITTED', 'RETURNED_TO_SUBSCRIBER');

-- CreateEnum
CREATE TYPE "BatchStatus" AS ENUM ('CONFIRMED', 'DISPATCHED', 'DELIVERED', 'PICKUP_SCHEDULED', 'RETURNED', 'CLOSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "InspectionOutcome" AS ENUM ('GOOD', 'DAMAGED', 'MISSING');

-- CreateEnum
CREATE TYPE "ReplenishmentStatus" AS ENUM ('REQUESTED', 'SCHEDULED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "DeliveryTaskType" AS ENUM ('DELIVERY', 'PICKUP', 'SWAP');

-- CreateEnum
CREATE TYPE "DeliveryTaskStatus" AS ENUM ('ASSIGNED', 'COMPLETED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ProofLeg" AS ENUM ('DELIVERY', 'PICKUP');

-- CreateEnum
CREATE TYPE "PaymentKind" AS ENUM ('SUBSCRIPTION_CHARGE', 'DEPOSIT');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'CAPTURED', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('UPI', 'CARD', 'NETBANKING', 'WALLET', 'OTHER');

-- CreateEnum
CREATE TYPE "AnnouncementAudience" AS ENUM ('ALL_SUBSCRIBERS', 'ALL_AGENTS', 'EVERYONE', 'ONE_USER');

-- CreateEnum
CREATE TYPE "NotificationKind" AS ENUM ('ANNOUNCEMENT', 'ACCOUNT', 'SUBSCRIPTION', 'BATCH', 'DELIVERY', 'TASK');

-- CreateEnum
CREATE TYPE "AuditEntityType" AS ENUM ('TITLE', 'COPY', 'CATEGORY', 'TAG', 'CATALOGUE_IMPORT', 'SUBSCRIBER', 'PLAN', 'SUBSCRIPTION', 'PAYMENT', 'BUCKET_LIST', 'BATCH', 'DELIVERY_TASK', 'AGENT', 'STAFF', 'ANNOUNCEMENT', 'AD_BANNER', 'SETTINGS');

-- CreateEnum
CREATE TYPE "AppPlatform" AS ENUM ('ANDROID', 'IOS');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "role" "Role" NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "password_hash" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "failed_sign_in_count" INTEGER NOT NULL DEFAULT 0,
    "locked_until" TIMESTAMPTZ(3),
    "last_sign_in_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "family_id" UUID NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),
    "replaced_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "otp_challenges" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "phone" TEXT NOT NULL,
    "code_hash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "resend_count" INTEGER NOT NULL DEFAULT 0,
    "last_sent_at" TIMESTAMPTZ(3) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "consumed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "otp_challenges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "password_reset_tokens" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "used_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_reset_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscriber_profiles" (
    "user_id" UUID NOT NULL,
    "status" "SubscriberStatus" NOT NULL DEFAULT 'PENDING_APPROVAL',
    "status_reason" TEXT,
    "approved_at" TIMESTAMPTZ(3),
    "approved_by_id" UUID,
    "assigned_plan_id" UUID,
    "deletion_requested_at" TIMESTAMPTZ(3),
    "deleted_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "subscriber_profiles_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "addresses" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "subscriber_id" UUID NOT NULL,
    "line1" TEXT NOT NULL,
    "line2" TEXT,
    "landmark" TEXT,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "pincode" TEXT NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consents" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "subscriber_id" UUID NOT NULL,
    "kind" "ConsentKind" NOT NULL,
    "version" TEXT NOT NULL,
    "accepted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deletion_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "subscriber_id" UUID NOT NULL,
    "reason" TEXT,
    "requested_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ(3),
    "completed_by_id" UUID,

    CONSTRAINT "deletion_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plans" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "description" TEXT,
    "books_per_batch" INTEGER NOT NULL,
    "monthly_fee_paise" INTEGER NOT NULL,
    "deposit_paise" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "gateway_plan_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscriptions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "subscriber_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'CREATED',
    "gateway_subscription_id" TEXT,
    "current_period_start" DATE,
    "current_period_end" DATE,
    "cancel_at" DATE,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "subscriber_id" UUID NOT NULL,
    "subscription_id" UUID,
    "kind" "PaymentKind" NOT NULL,
    "status" "PaymentStatus" NOT NULL,
    "amount_paise" INTEGER NOT NULL,
    "refunded_paise" INTEGER NOT NULL DEFAULT 0,
    "method" "PaymentMethod",
    "gateway_payment_id" TEXT NOT NULL,
    "billing_period_start" DATE,
    "failure_reason" TEXT,
    "paid_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refunds" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "payment_id" UUID NOT NULL,
    "amount_paise" INTEGER NOT NULL,
    "gateway_refund_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refunds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webhook_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "gateway" TEXT NOT NULL DEFAULT 'RAZORPAY',
    "gateway_event_id" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "received_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMPTZ(3),
    "processing_error" TEXT,

    CONSTRAINT "webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tags" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,

    CONSTRAINT "tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "titles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "subtitle" TEXT,
    "authors" TEXT[],
    "publisher" TEXT NOT NULL,
    "isbn13" TEXT,
    "edition" TEXT,
    "published_year" INTEGER,
    "page_count" INTEGER,
    "description" TEXT,
    "status" "TitleStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "titles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "title_categories" (
    "title_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,

    CONSTRAINT "title_categories_pkey" PRIMARY KEY ("title_id","category_id")
);

-- CreateTable
CREATE TABLE "title_tags" (
    "title_id" UUID NOT NULL,
    "tag_id" UUID NOT NULL,

    CONSTRAINT "title_tags_pkey" PRIMARY KEY ("title_id","tag_id")
);

-- CreateTable
CREATE TABLE "title_images" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title_id" UUID NOT NULL,
    "file_key" TEXT NOT NULL,
    "alt" TEXT NOT NULL DEFAULT '',
    "position" INTEGER NOT NULL,

    CONSTRAINT "title_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "copies" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "title_id" UUID NOT NULL,
    "status" "CopyStatus" NOT NULL DEFAULT 'AVAILABLE',
    "condition" "CopyCondition" NOT NULL,
    "acquired_on" DATE NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "copies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "copy_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "copy_id" UUID NOT NULL,
    "from_status" "CopyStatus",
    "to_status" "CopyStatus" NOT NULL,
    "note" TEXT,
    "actor_id" UUID,
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "copy_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalogue_imports" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "file_key" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "status" "CatalogueImportStatus" NOT NULL DEFAULT 'VALIDATING',
    "total_rows" INTEGER NOT NULL DEFAULT 0,
    "valid_rows" INTEGER NOT NULL DEFAULT 0,
    "error_rows" INTEGER NOT NULL DEFAULT 0,
    "new_titles" INTEGER NOT NULL DEFAULT 0,
    "updated_titles" INTEGER NOT NULL DEFAULT 0,
    "errors" JSONB NOT NULL DEFAULT '[]',
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "committed_at" TIMESTAMPTZ(3),

    CONSTRAINT "catalogue_imports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bucket_lists" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "subscriber_id" UUID NOT NULL,
    "status" "BucketListStatus" NOT NULL DEFAULT 'EDITABLE',
    "submitted_at" TIMESTAMPTZ(3),
    "return_note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "bucket_lists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bucket_list_items" (
    "bucket_list_id" UUID NOT NULL,
    "title_id" UUID NOT NULL,
    "priority" INTEGER NOT NULL,

    CONSTRAINT "bucket_list_items_pkey" PRIMARY KEY ("bucket_list_id","title_id")
);

-- CreateTable
CREATE TABLE "batches" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "reference" TEXT NOT NULL,
    "subscriber_id" UUID NOT NULL,
    "bucket_list_id" UUID,
    "status" "BatchStatus" NOT NULL DEFAULT 'CONFIRMED',
    "delivered_at" TIMESTAMPTZ(3),
    "returned_at" TIMESTAMPTZ(3),
    "closed_at" TIMESTAMPTZ(3),
    "cancelled_at" TIMESTAMPTZ(3),
    "cancel_reason" TEXT,
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "batch_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "batch_id" UUID NOT NULL,
    "status" "BatchStatus" NOT NULL,
    "note" TEXT,
    "actor_id" UUID,
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "batch_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "batch_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "batch_id" UUID NOT NULL,
    "copy_id" UUID NOT NULL,
    "released_at" TIMESTAMPTZ(3),
    "inspection_outcome" "InspectionOutcome",
    "inspection_note" TEXT,
    "inspection_photo_key" TEXT,
    "condition_at_return" "CopyCondition",
    "inspected_at" TIMESTAMPTZ(3),
    "inspected_by_id" UUID,

    CONSTRAINT "batch_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "replenishment_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "subscriber_id" UUID NOT NULL,
    "batch_id" UUID NOT NULL,
    "billing_period_start" DATE NOT NULL,
    "slot_id" UUID NOT NULL,
    "status" "ReplenishmentStatus" NOT NULL DEFAULT 'REQUESTED',
    "task_id" UUID,
    "requested_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "replenishment_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "slot_templates" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "weekday" INTEGER NOT NULL,
    "start_time" TEXT NOT NULL,
    "end_time" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,

    CONSTRAINT "slot_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "slots" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "date" DATE NOT NULL,
    "start_time" TEXT NOT NULL,
    "end_time" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,

    CONSTRAINT "slots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "failure_reasons" (
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "failure_reasons_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "delivery_tasks" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "type" "DeliveryTaskType" NOT NULL,
    "status" "DeliveryTaskStatus" NOT NULL DEFAULT 'ASSIGNED',
    "subscriber_id" UUID NOT NULL,
    "slot_id" UUID NOT NULL,
    "agent_id" UUID NOT NULL,
    "delivery_batch_id" UUID,
    "pickup_batch_id" UUID,
    "started_at" TIMESTAMPTZ(3),
    "completed_at" TIMESTAMPTZ(3),
    "failed_at" TIMESTAMPTZ(3),
    "failure_reason_code" TEXT,
    "failure_note" TEXT,
    "cancelled_at" TIMESTAMPTZ(3),
    "cancel_reason" TEXT,
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "delivery_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "proofs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "task_id" UUID NOT NULL,
    "leg" "ProofLeg" NOT NULL,
    "photo_key" TEXT NOT NULL,
    "receiver_name" TEXT NOT NULL,
    "recorded_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "proofs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pickup_checklist_items" (
    "task_id" UUID NOT NULL,
    "copy_id" UUID NOT NULL,
    "collected" BOOLEAN NOT NULL,

    CONSTRAINT "pickup_checklist_items_pkey" PRIMARY KEY ("task_id","copy_id")
);

-- CreateTable
CREATE TABLE "idempotency_keys" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "key" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "request_hash" TEXT NOT NULL,
    "response_status" INTEGER NOT NULL,
    "response_body" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "idempotency_keys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "announcements" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "audience" "AnnouncementAudience" NOT NULL,
    "recipient_id" UUID,
    "recipient_count" INTEGER NOT NULL DEFAULT 0,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "announcements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "kind" "NotificationKind" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "deep_link" TEXT,
    "announcement_id" UUID,
    "read_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ad_banners" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "image_key" TEXT NOT NULL,
    "alt_text" TEXT NOT NULL,
    "link_url" TEXT,
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3) NOT NULL,
    "updated_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ad_banners_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "settings" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updated_by_id" UUID,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "settings_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "audit_log" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actor_id" UUID,
    "actor_role" "Role",
    "action" TEXT NOT NULL,
    "entity_type" "AuditEntityType" NOT NULL,
    "entity_id" UUID NOT NULL,
    "summary" TEXT NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "ip" TEXT,

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app_versions" (
    "platform" "AppPlatform" NOT NULL,
    "latest" TEXT NOT NULL,
    "minimum_supported" TEXT NOT NULL,
    "download_url" TEXT NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "app_versions_pkey" PRIMARY KEY ("platform")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "refresh_tokens_user_id_idx" ON "refresh_tokens"("user_id");

-- CreateIndex
CREATE INDEX "refresh_tokens_family_id_idx" ON "refresh_tokens"("family_id");

-- CreateIndex
CREATE INDEX "otp_challenges_phone_created_at_idx" ON "otp_challenges"("phone", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "password_reset_tokens_token_hash_key" ON "password_reset_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "password_reset_tokens_user_id_idx" ON "password_reset_tokens"("user_id");

-- CreateIndex
CREATE INDEX "subscriber_profiles_status_idx" ON "subscriber_profiles"("status");

-- CreateIndex
CREATE UNIQUE INDEX "addresses_subscriber_id_key" ON "addresses"("subscriber_id");

-- CreateIndex
CREATE UNIQUE INDEX "consents_subscriber_id_kind_version_key" ON "consents"("subscriber_id", "kind", "version");

-- CreateIndex
CREATE INDEX "deletion_requests_subscriber_id_idx" ON "deletion_requests"("subscriber_id");

-- CreateIndex
CREATE UNIQUE INDEX "plans_gateway_plan_id_key" ON "plans"("gateway_plan_id");

-- CreateIndex
CREATE UNIQUE INDEX "subscriptions_gateway_subscription_id_key" ON "subscriptions"("gateway_subscription_id");

-- CreateIndex
CREATE INDEX "subscriptions_subscriber_id_idx" ON "subscriptions"("subscriber_id");

-- CreateIndex
CREATE UNIQUE INDEX "subscriptions_one_live_per_subscriber" ON "subscriptions"("subscriber_id") WHERE (status NOT IN ('CANCELLED', 'EXPIRED'));

-- CreateIndex
CREATE UNIQUE INDEX "payments_gateway_payment_id_key" ON "payments"("gateway_payment_id");

-- CreateIndex
CREATE INDEX "payments_subscriber_id_created_at_idx" ON "payments"("subscriber_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "refunds_gateway_refund_id_key" ON "refunds"("gateway_refund_id");

-- CreateIndex
CREATE INDEX "refunds_payment_id_idx" ON "refunds"("payment_id");

-- CreateIndex
CREATE UNIQUE INDEX "webhook_events_gateway_event_id_key" ON "webhook_events"("gateway_event_id");

-- CreateIndex
CREATE UNIQUE INDEX "categories_name_key" ON "categories"("name");

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "tags_name_key" ON "tags"("name");

-- CreateIndex
CREATE INDEX "titles_name_idx" ON "titles"("name");

-- CreateIndex
CREATE UNIQUE INDEX "titles_isbn13_edition_key" ON "titles"("isbn13", "edition");

-- CreateIndex
CREATE UNIQUE INDEX "title_images_title_id_position_key" ON "title_images"("title_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "copies_code_key" ON "copies"("code");

-- CreateIndex
CREATE INDEX "copies_title_id_status_idx" ON "copies"("title_id", "status");

-- CreateIndex
CREATE INDEX "copies_status_idx" ON "copies"("status");

-- CreateIndex
CREATE INDEX "copy_events_copy_id_at_idx" ON "copy_events"("copy_id", "at");

-- CreateIndex
CREATE INDEX "catalogue_imports_created_at_idx" ON "catalogue_imports"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "bucket_lists_subscriber_id_key" ON "bucket_lists"("subscriber_id");

-- CreateIndex
CREATE INDEX "bucket_lists_status_submitted_at_idx" ON "bucket_lists"("status", "submitted_at");

-- CreateIndex
CREATE UNIQUE INDEX "bucket_list_items_bucket_list_id_priority_key" ON "bucket_list_items"("bucket_list_id", "priority");

-- CreateIndex
CREATE UNIQUE INDEX "batches_reference_key" ON "batches"("reference");

-- CreateIndex
CREATE INDEX "batches_subscriber_id_created_at_idx" ON "batches"("subscriber_id", "created_at");

-- CreateIndex
CREATE INDEX "batches_status_updated_at_idx" ON "batches"("status", "updated_at");

-- CreateIndex
CREATE UNIQUE INDEX "batches_one_outgoing_per_subscriber" ON "batches"("subscriber_id") WHERE (status IN ('CONFIRMED', 'DISPATCHED', 'DELIVERED'));

-- CreateIndex
CREATE UNIQUE INDEX "batches_one_returning_per_subscriber" ON "batches"("subscriber_id") WHERE (status IN ('PICKUP_SCHEDULED', 'RETURNED'));

-- CreateIndex
CREATE INDEX "batch_events_batch_id_at_idx" ON "batch_events"("batch_id", "at");

-- CreateIndex
CREATE UNIQUE INDEX "batch_items_batch_id_copy_id_key" ON "batch_items"("batch_id", "copy_id");

-- CreateIndex
CREATE UNIQUE INDEX "batch_items_one_open_batch_per_copy" ON "batch_items"("copy_id") WHERE (released_at IS NULL);

-- CreateIndex
CREATE UNIQUE INDEX "replenishment_requests_task_id_key" ON "replenishment_requests"("task_id");

-- CreateIndex
CREATE INDEX "replenishment_requests_status_idx" ON "replenishment_requests"("status");

-- CreateIndex
CREATE UNIQUE INDEX "replenishment_requests_one_per_period" ON "replenishment_requests"("subscriber_id", "billing_period_start") WHERE (status <> 'CANCELLED');

-- CreateIndex
CREATE UNIQUE INDEX "slot_templates_weekday_start_time_key" ON "slot_templates"("weekday", "start_time");

-- CreateIndex
CREATE UNIQUE INDEX "slots_date_start_time_key" ON "slots"("date", "start_time");

-- CreateIndex
CREATE INDEX "delivery_tasks_agent_id_updated_at_idx" ON "delivery_tasks"("agent_id", "updated_at");

-- CreateIndex
CREATE INDEX "delivery_tasks_slot_id_idx" ON "delivery_tasks"("slot_id");

-- CreateIndex
CREATE INDEX "delivery_tasks_status_idx" ON "delivery_tasks"("status");

-- CreateIndex
CREATE UNIQUE INDEX "proofs_task_id_leg_key" ON "proofs"("task_id", "leg");

-- CreateIndex
CREATE UNIQUE INDEX "idempotency_keys_key_scope_key" ON "idempotency_keys"("key", "scope");

-- CreateIndex
CREATE INDEX "announcements_created_at_idx" ON "announcements"("created_at");

-- CreateIndex
CREATE INDEX "notifications_user_id_updated_at_idx" ON "notifications"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "notifications_user_id_read_at_idx" ON "notifications"("user_id", "read_at");

-- CreateIndex
CREATE INDEX "audit_log_entity_type_entity_id_idx" ON "audit_log"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "audit_log_actor_id_at_idx" ON "audit_log"("actor_id", "at");

-- CreateIndex
CREATE INDEX "audit_log_at_idx" ON "audit_log"("at");

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "password_reset_tokens" ADD CONSTRAINT "password_reset_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriber_profiles" ADD CONSTRAINT "subscriber_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriber_profiles" ADD CONSTRAINT "subscriber_profiles_assigned_plan_id_fkey" FOREIGN KEY ("assigned_plan_id") REFERENCES "plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "addresses" ADD CONSTRAINT "addresses_subscriber_id_fkey" FOREIGN KEY ("subscriber_id") REFERENCES "subscriber_profiles"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consents" ADD CONSTRAINT "consents_subscriber_id_fkey" FOREIGN KEY ("subscriber_id") REFERENCES "subscriber_profiles"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deletion_requests" ADD CONSTRAINT "deletion_requests_subscriber_id_fkey" FOREIGN KEY ("subscriber_id") REFERENCES "subscriber_profiles"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_subscriber_id_fkey" FOREIGN KEY ("subscriber_id") REFERENCES "subscriber_profiles"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_subscriber_id_fkey" FOREIGN KEY ("subscriber_id") REFERENCES "subscriber_profiles"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "title_categories" ADD CONSTRAINT "title_categories_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "titles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "title_categories" ADD CONSTRAINT "title_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "title_tags" ADD CONSTRAINT "title_tags_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "titles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "title_tags" ADD CONSTRAINT "title_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "title_images" ADD CONSTRAINT "title_images_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "titles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "copies" ADD CONSTRAINT "copies_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "titles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "copy_events" ADD CONSTRAINT "copy_events_copy_id_fkey" FOREIGN KEY ("copy_id") REFERENCES "copies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bucket_lists" ADD CONSTRAINT "bucket_lists_subscriber_id_fkey" FOREIGN KEY ("subscriber_id") REFERENCES "subscriber_profiles"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bucket_list_items" ADD CONSTRAINT "bucket_list_items_bucket_list_id_fkey" FOREIGN KEY ("bucket_list_id") REFERENCES "bucket_lists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bucket_list_items" ADD CONSTRAINT "bucket_list_items_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "titles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "batches" ADD CONSTRAINT "batches_subscriber_id_fkey" FOREIGN KEY ("subscriber_id") REFERENCES "subscriber_profiles"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "batches" ADD CONSTRAINT "batches_bucket_list_id_fkey" FOREIGN KEY ("bucket_list_id") REFERENCES "bucket_lists"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "batch_events" ADD CONSTRAINT "batch_events_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "batches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "batch_items" ADD CONSTRAINT "batch_items_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "batches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "batch_items" ADD CONSTRAINT "batch_items_copy_id_fkey" FOREIGN KEY ("copy_id") REFERENCES "copies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "replenishment_requests" ADD CONSTRAINT "replenishment_requests_subscriber_id_fkey" FOREIGN KEY ("subscriber_id") REFERENCES "subscriber_profiles"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "replenishment_requests" ADD CONSTRAINT "replenishment_requests_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "batches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "replenishment_requests" ADD CONSTRAINT "replenishment_requests_slot_id_fkey" FOREIGN KEY ("slot_id") REFERENCES "slots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "replenishment_requests" ADD CONSTRAINT "replenishment_requests_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "delivery_tasks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_tasks" ADD CONSTRAINT "delivery_tasks_subscriber_id_fkey" FOREIGN KEY ("subscriber_id") REFERENCES "subscriber_profiles"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_tasks" ADD CONSTRAINT "delivery_tasks_slot_id_fkey" FOREIGN KEY ("slot_id") REFERENCES "slots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_tasks" ADD CONSTRAINT "delivery_tasks_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_tasks" ADD CONSTRAINT "delivery_tasks_delivery_batch_id_fkey" FOREIGN KEY ("delivery_batch_id") REFERENCES "batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_tasks" ADD CONSTRAINT "delivery_tasks_pickup_batch_id_fkey" FOREIGN KEY ("pickup_batch_id") REFERENCES "batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_tasks" ADD CONSTRAINT "delivery_tasks_failure_reason_code_fkey" FOREIGN KEY ("failure_reason_code") REFERENCES "failure_reasons"("code") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proofs" ADD CONSTRAINT "proofs_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "delivery_tasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pickup_checklist_items" ADD CONSTRAINT "pickup_checklist_items_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "delivery_tasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pickup_checklist_items" ADD CONSTRAINT "pickup_checklist_items_copy_id_fkey" FOREIGN KEY ("copy_id") REFERENCES "copies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_recipient_id_fkey" FOREIGN KEY ("recipient_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_announcement_id_fkey" FOREIGN KEY ("announcement_id") REFERENCES "announcements"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- =============================================================================================
-- Hand-written (BKZ-09). Prisma can't express these, and later diffs leave them alone.
-- Keep this block when regenerating this file from schema.prisma.
-- =============================================================================================

-- Business rules the database enforces as a last line of defence.
-- BR-01: a plan's books per batch is 6–10. BR-10 / hard rule 3: money is never negative.
ALTER TABLE "plans" ADD CONSTRAINT "plans_books_per_batch_check" CHECK ("books_per_batch" BETWEEN 6 AND 10);
ALTER TABLE "plans" ADD CONSTRAINT "plans_monthly_fee_paise_check" CHECK ("monthly_fee_paise" > 0);
ALTER TABLE "plans" ADD CONSTRAINT "plans_deposit_paise_check" CHECK ("deposit_paise" >= 0);
ALTER TABLE "payments" ADD CONSTRAINT "payments_amount_paise_check" CHECK ("amount_paise" >= 0);
ALTER TABLE "payments" ADD CONSTRAINT "payments_refunded_paise_check" CHECK ("refunded_paise" BETWEEN 0 AND "amount_paise");
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_amount_paise_check" CHECK ("amount_paise" > 0);
-- BR-02: a bucket list holds at most 10 titles, in priority 1–10.
ALTER TABLE "bucket_list_items" ADD CONSTRAINT "bucket_list_items_priority_check" CHECK ("priority" BETWEEN 1 AND 10);
-- Copy codes are BKZ- and six digits.
ALTER TABLE "copies" ADD CONSTRAINT "copies_code_check" CHECK ("code" ~ '^BKZ-[0-9]{6}$');
-- Slots: ISO weekday, never negative capacity.
ALTER TABLE "slot_templates" ADD CONSTRAINT "slot_templates_weekday_check" CHECK ("weekday" BETWEEN 1 AND 7);
ALTER TABLE "slot_templates" ADD CONSTRAINT "slot_templates_capacity_check" CHECK ("capacity" >= 0);
ALTER TABLE "slots" ADD CONSTRAINT "slots_capacity_check" CHECK ("capacity" >= 0);
-- A DELIVERY takes a batch out, a PICKUP brings one back, a SWAP does both (PRODUCT.md §4.6).
ALTER TABLE "delivery_tasks" ADD CONSTRAINT "delivery_tasks_batches_match_type_check" CHECK (
  ("type" = 'DELIVERY' AND "delivery_batch_id" IS NOT NULL AND "pickup_batch_id" IS NULL)
  OR ("type" = 'PICKUP' AND "pickup_batch_id" IS NOT NULL AND "delivery_batch_id" IS NULL)
  OR ("type" = 'SWAP' AND "delivery_batch_id" IS NOT NULL AND "pickup_batch_id" IS NOT NULL)
);
-- A banner ends after it starts.
ALTER TABLE "ad_banners" ADD CONSTRAINT "ad_banners_window_check" CHECK ("ends_at" > "starts_at");

-- Row Level Security on every table, with no policies (ARCHITECTURE.md §10, DECISION-14), so
-- Supabase's auto-generated Data API can never expose a table. Our API connects as the table
-- owner through Prisma and is unaffected. Every new table needs the same line.
-- Prisma's own bookkeeping table exists when Prisma applies this migration, but not in the shadow
-- database it uses to diff, hence the check.
DO $$
BEGIN
  IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE "_prisma_migrations" ENABLE ROW LEVEL SECURITY';
  END IF;
END
$$;
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "refresh_tokens" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "otp_challenges" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "password_reset_tokens" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "subscriber_profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "addresses" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "consents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "deletion_requests" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "plans" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "subscriptions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "payments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "refunds" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "webhook_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "categories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tags" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "titles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "title_categories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "title_tags" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "title_images" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "copies" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "copy_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "catalogue_imports" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "bucket_lists" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "bucket_list_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "batches" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "batch_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "batch_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "replenishment_requests" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "slot_templates" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "slots" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "failure_reasons" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "delivery_tasks" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "proofs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "pickup_checklist_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "idempotency_keys" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "announcements" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "notifications" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ad_banners" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "settings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "audit_log" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "app_versions" ENABLE ROW LEVEL SECURITY;

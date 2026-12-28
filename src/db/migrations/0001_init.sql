-- 0001_init.sql
-- 初始迁移：Better Auth 表 + 业务表（纯 SQL，可复用于任意标准 Postgres）

CREATE TABLE "users" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "email" text NOT NULL,
  "email_verified" boolean DEFAULT false NOT NULL,
  "image" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "users_email_unique" UNIQUE ("email")
);
--> statement-breakpoint

CREATE TABLE "sessions" (
  "id" text PRIMARY KEY NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "token" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "ip_address" text,
  "user_agent" text,
  "user_id" text NOT NULL,
  CONSTRAINT "sessions_token_unique" UNIQUE ("token")
);
--> statement-breakpoint

CREATE TABLE "accounts" (
  "id" text PRIMARY KEY NOT NULL,
  "account_id" text NOT NULL,
  "provider_id" text NOT NULL,
  "user_id" text NOT NULL,
  "access_token" text,
  "refresh_token" text,
  "id_token" text,
  "access_token_expires_at" timestamp with time zone,
  "refresh_token_expires_at" timestamp with time zone,
  "scope" text,
  "password" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint

CREATE TABLE "verifications" (
  "id" text PRIMARY KEY NOT NULL,
  "identifier" text NOT NULL,
  "value" text NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint

CREATE TABLE "payroll_rules" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" text NOT NULL,
  "monthly_base_salary" numeric(14, 2) NOT NULL,
  "standard_workdays" numeric(6, 2) NOT NULL,
  "standard_hours_per_day" numeric(5, 2) NOT NULL,
  "work_start_time" text NOT NULL,
  "work_end_time" text NOT NULL,
  "late_grace_minutes" numeric(6, 0) NOT NULL,
  "overtime_weekday_rate" numeric(5, 2) NOT NULL,
  "overtime_weekend_rate" numeric(5, 2) NOT NULL,
  "overtime_holiday_rate" numeric(5, 2) NOT NULL,
  "late_deduction_per_time" numeric(12, 2) NOT NULL,
  "absent_deduction_per_day" numeric(12, 2) NOT NULL,
  "full_attendance_bonus" numeric(12, 2) NOT NULL,
  "fixed_deduction" numeric(12, 2) NOT NULL,
  "holidays" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "currency" text DEFAULT '¥' NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "payroll_rules_user_id_unique" UNIQUE ("user_id")
);
--> statement-breakpoint

CREATE TABLE "attendance_records" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" text NOT NULL,
  "date" date NOT NULL,
  "check_in" text,
  "check_out" text,
  "status" text NOT NULL,
  "day_type" text NOT NULL,
  "note" text DEFAULT '' NOT NULL,
  "regular_hours" numeric(6, 1) DEFAULT 0 NOT NULL,
  "overtime_hours" numeric(6, 1) DEFAULT 0 NOT NULL,
  "overtime_type" text,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint

ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk"
  FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk"
  FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "payroll_rules" ADD CONSTRAINT "payroll_rules_user_id_users_id_fk"
  FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_user_id_users_id_fk"
  FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint

CREATE INDEX "sessions_user_id_idx" ON "sessions" ("user_id");
--> statement-breakpoint
CREATE INDEX "accounts_user_id_idx" ON "accounts" ("user_id");
--> statement-breakpoint
CREATE INDEX "verifications_identifier_idx" ON "verifications" ("identifier");
--> statement-breakpoint
CREATE UNIQUE INDEX "attendance_records_user_date_uidx" ON "attendance_records" ("user_id", "date");

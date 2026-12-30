-- 0002_reservations.sql
-- 落地页早鸟预约名单：只记录联系方式与称呼，不含账号数据

CREATE TABLE "reservations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "contact" text NOT NULL,
  "name" text DEFAULT '' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "reservations_contact_unique" UNIQUE("contact")
);

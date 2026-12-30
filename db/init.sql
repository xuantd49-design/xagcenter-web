CREATE TYPE "public"."license_status" AS ENUM('INACTIVE', 'ACTIVE', 'EXPIRED', 'REVOKED');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('PENDING', 'APPROVED', 'REJECTED');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('USER', 'ADMIN');--> statement-breakpoint
CREATE TYPE "public"."sub_status" AS ENUM('PENDING', 'ACTIVE', 'EXPIRED', 'CANCELLED');--> statement-breakpoint
CREATE TABLE "brands" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"system" text,
	"catalog_url" text,
	"phone" text,
	"address" text,
	"email" text,
	"order" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "downloads" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"release_id" text NOT NULL,
	"ip" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "licenses" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"user_id" text NOT NULL,
	"machine_id" text,
	"status" "license_status" DEFAULT 'INACTIVE' NOT NULL,
	"expires_at" timestamp with time zone,
	"last_check" timestamp with time zone,
	"checks" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "licenses_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"plan_id" text NOT NULL,
	"subscription_id" text,
	"amount" integer NOT NULL,
	"ref" text NOT NULL,
	"method" text DEFAULT 'bank_transfer' NOT NULL,
	"status" "payment_status" DEFAULT 'PENDING' NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"approved_at" timestamp with time zone,
	CONSTRAINT "payments_ref_unique" UNIQUE("ref")
);
--> statement-breakpoint
CREATE TABLE "plans" (
	"id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"name_vi" text NOT NULL,
	"name_en" text NOT NULL,
	"price" integer DEFAULT 0 NOT NULL,
	"days" integer DEFAULT 30 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "plans_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "releases" (
	"id" text PRIMARY KEY NOT NULL,
	"version" text NOT NULL,
	"notes_vi" text,
	"notes_en" text,
	"file_url" text NOT NULL,
	"file_size" integer,
	"is_latest" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "releases_version_unique" UNIQUE("version")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"token" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscriptions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"plan_id" text NOT NULL,
	"status" "sub_status" DEFAULT 'PENDING' NOT NULL,
	"started_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"name" text,
	"password_hash" text NOT NULL,
	"role" "role" DEFAULT 'USER' NOT NULL,
	"email_verified" timestamp with time zone,
	"verify_token" text,
	"reset_token" text,
	"reset_expires" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "visits" (
	"id" text PRIMARY KEY NOT NULL,
	"path" text NOT NULL,
	"ip" text,
	"referer" text,
	"country" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "downloads" ADD CONSTRAINT "downloads_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "downloads" ADD CONSTRAINT "downloads_release_id_releases_id_fk" FOREIGN KEY ("release_id") REFERENCES "public"."releases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "licenses" ADD CONSTRAINT "licenses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_subscription_id_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "public"."subscriptions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "dl_release_idx" ON "downloads" USING btree ("release_id");--> statement-breakpoint
CREATE INDEX "dl_created_idx" ON "downloads" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "lic_user_idx" ON "licenses" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "pay_user_idx" ON "payments" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "pay_status_idx" ON "payments" USING btree ("status");--> statement-breakpoint
CREATE INDEX "sessions_user_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "subs_user_idx" ON "subscriptions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "visit_created_idx" ON "visits" USING btree ("created_at");
-- ============ SEED (dữ liệu khởi tạo) ============
-- Gói thuê bao
INSERT INTO plans (id, code, name_vi, name_en, price, days, "order") VALUES
 (gen_random_uuid()::text,'trial','Dùng thử','Free trial',0,14,0),
 (gen_random_uuid()::text,'monthly','Thuê bao Tháng','Monthly',199000,30,1),
 (gen_random_uuid()::text,'yearly','Thuê bao Năm','Yearly',1990000,365,2)
ON CONFLICT (code) DO NOTHING;

-- Hãng nhôm (catalogue)
INSERT INTO brands (id, name, system, "order")
SELECT gen_random_uuid()::text, v.name, v.sys, v.ord FROM (VALUES
 ('Xingfa Quảng Đông','Hệ 55',0),
 ('Xingfa Quảng Tây','Hệ 55/65',1),
 ('PMA','Cao cấp',2),
 ('Việt Pháp (Shalumi)','Nhôm & phụ kiện',3),
 ('Topal','Phụ kiện cửa',4)
) AS v(name,sys,ord)
WHERE NOT EXISTS (SELECT 1 FROM brands b WHERE b.name = v.name);

-- Tài khoản admin (đổi mật khẩu sau khi đăng nhập!)
INSERT INTO users (id, email, name, password_hash, role, email_verified) VALUES
 (gen_random_uuid()::text,'admin@xagcenter.com','XUANTONG','$2b$10$EtziMdx8Mg..DyCbhtac/O7O5S3PnJnMz99wFpprcIxd70/wm2k2K','ADMIN',now())
ON CONFLICT (email) DO NOTHING;

-- Phiên bản plugin
INSERT INTO releases (id, version, notes_vi, notes_en, file_url, is_latest) VALUES
 (gen_random_uuid()::text,'v1.4.0','In theo khung, danh mục Model & Layout, tự nạp khi mở CAD','Frame-based print, Model & Layout index, auto-load','XAGCenter-Setup-v1.4.0.zip',true)
ON CONFLICT (version) DO NOTHING;

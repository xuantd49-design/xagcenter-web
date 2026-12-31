import {
  pgTable, text, integer, bigint, boolean, timestamp, pgEnum, index, uniqueIndex, primaryKey,
} from "drizzle-orm/pg-core";
import { createId } from "./id";

export const roleEnum = pgEnum("role", ["USER", "ADMIN", "SUPER_ADMIN"]);
export const subStatusEnum = pgEnum("sub_status", ["PENDING", "ACTIVE", "EXPIRED", "CANCELLED"]);
export const licenseStatusEnum = pgEnum("license_status", ["INACTIVE", "ACTIVE", "EXPIRED", "REVOKED", "LOCKED"]);
export const paymentStatusEnum = pgEnum("payment_status", ["PENDING", "APPROVED", "REJECTED", "AWAITING", "REFUNDED"]);

export const users = pgTable("users", {
  id: text("id").primaryKey().$defaultFn(createId),
  email: text("email").notNull().unique(),
  name: text("name"),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull().default("USER"),
  emailVerified: timestamp("email_verified", { withTimezone: true }),
  verifyToken: text("verify_token"),
  resetToken: text("reset_token"),
  resetExpires: timestamp("reset_expires", { withTimezone: true }),
  status: text("status").notNull().default("ACTIVE"), // ACTIVE | LOCKED
  lockReason: text("lock_reason"),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey().$defaultFn(createId),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({ userIdx: index("sessions_user_idx").on(t.userId) }));

export const plans = pgTable("plans", {
  id: text("id").primaryKey().$defaultFn(createId),
  code: text("code").notNull().unique(), // trial | monthly | yearly
  nameVi: text("name_vi").notNull(),
  nameEn: text("name_en").notNull(),
  price: integer("price").notNull().default(0), // VND
  days: integer("days").notNull().default(30),
  active: boolean("active").notNull().default(true),
  order: integer("order").notNull().default(0),
  maxDevices: integer("max_devices").notNull().default(1),
  perks: text("perks"), // mỗi dòng một quyền lợi
});

export const subscriptions = pgTable("subscriptions", {
  id: text("id").primaryKey().$defaultFn(createId),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  planId: text("plan_id").notNull().references(() => plans.id),
  licenseId: text("license_id"),
  status: subStatusEnum("status").notNull().default("PENDING"),
  startedAt: timestamp("started_at", { withTimezone: true }),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({ userIdx: index("subs_user_idx").on(t.userId) }));

export const licenses = pgTable("licenses", {
  id: text("id").primaryKey().$defaultFn(createId),
  key: text("key").notNull().unique(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  machineId: text("machine_id"), // chỉ để web bản cũ đọc được nếu phải quay lui; nguồn chính là license_devices
  status: licenseStatusEnum("status").notNull().default("INACTIVE"),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  lastCheck: timestamp("last_check", { withTimezone: true }),
  checks: integer("checks").notNull().default(0),
  planId: text("plan_id").references(() => plans.id, { onDelete: "set null" }),
  note: text("note"),
  maxDevices: integer("max_devices").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({ userIdx: index("lic_user_idx").on(t.userId) }));

export const payments = pgTable("payments", {
  id: text("id").primaryKey().$defaultFn(createId),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  planId: text("plan_id").notNull().references(() => plans.id),
  subscriptionId: text("subscription_id").references(() => subscriptions.id),
  amount: integer("amount").notNull(),
  ref: text("ref").notNull().unique(), // bank transfer reference
  method: text("method").notNull().default("bank_transfer"),
  status: paymentStatusEnum("status").notNull().default("PENDING"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  txnCode: text("txn_code"), // mã giao dịch ngân hàng
  claimedAt: timestamp("claimed_at", { withTimezone: true }), // khách báo đã chuyển
  processedAt: timestamp("processed_at", { withTimezone: true }),
  processedBy: text("processed_by").references(() => users.id, { onDelete: "set null" }),
  licenseId: text("license_id").references(() => licenses.id, { onDelete: "set null" }),
  grantedDays: integer("granted_days"),
  orderDays: integer("order_days"), // thời hạn và số máy tại lúc đặt
  orderDevices: integer("order_devices"),
}, (t) => ({
  userIdx: index("pay_user_idx").on(t.userId),
  statusIdx: index("pay_status_idx").on(t.status),
}));

export const releases = pgTable("releases", {
  id: text("id").primaryKey().$defaultFn(createId),
  version: text("version").notNull().unique(),
  notesVi: text("notes_vi"),
  notesEn: text("notes_en"),
  fileUrl: text("file_url").notNull(),
  fileSize: integer("file_size"),
  isLatest: boolean("is_latest").notNull().default(false),
  withdrawn: boolean("withdrawn").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const downloads = pgTable("downloads", {
  id: text("id").primaryKey().$defaultFn(createId),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  releaseId: text("release_id").notNull().references(() => releases.id, { onDelete: "cascade" }),
  ip: text("ip"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  relIdx: index("dl_release_idx").on(t.releaseId),
  createdIdx: index("dl_created_idx").on(t.createdAt),
}));

export const visits = pgTable("visits", {
  id: text("id").primaryKey().$defaultFn(createId),
  path: text("path").notNull(),
  ip: text("ip"),
  referer: text("referer"),
  country: text("country"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({ createdIdx: index("visit_created_idx").on(t.createdAt) }));

export const brands = pgTable("brands", {
  id: text("id").primaryKey().$defaultFn(createId),
  name: text("name").notNull(),
  system: text("system"),
  catalogUrl: text("catalog_url"),
  phone: text("phone"),
  address: text("address"),
  email: text("email"),
  order: integer("order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const auditLogs = pgTable("audit_logs", {
  id: text("id").primaryKey().$defaultFn(createId),
  actorId: text("actor_id").references(() => users.id, { onDelete: "set null" }),
  actorEmail: text("actor_email"),
  action: text("action").notNull(),
  targetType: text("target_type"),
  targetId: text("target_id"),
  targetLabel: text("target_label"),
  ok: boolean("ok").notNull().default(true),
  detail: text("detail"),
  ip: text("ip"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: text("id").primaryKey().$defaultFn(createId),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  kind: text("kind").notNull().default("info"), // ok | bad | info
  title: text("title").notNull(),
  body: text("body"),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const deviceEvents = pgTable("device_events", {
  id: text("id").primaryKey().$defaultFn(createId),
  licenseId: text("license_id").notNull().references(() => licenses.id, { onDelete: "cascade" }),
  machineId: text("machine_id").notNull(),
  event: text("event").notNull(), // BIND | UNBIND | SELF_UNBIND | MISMATCH | TRIAL_DENIED
  ip: text("ip"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Máy đang gắn với License. Đây là nguồn duy nhất để plugin kiểm tra và trang Thiết bị hiển thị. */
export const licenseDevices = pgTable("license_devices", {
  licenseId: text("license_id").notNull().references(() => licenses.id, { onDelete: "cascade" }),
  machineId: text("machine_id").notNull(),
  boundAt: timestamp("bound_at", { withTimezone: true }),
  name: text("name"), // tên máy tính do plugin gửi
  lastCheck: timestamp("last_check", { withTimezone: true }),
}, (t) => ({ pk: primaryKey({ columns: [t.licenseId, t.machineId] }) }));

/** Hộp thư đi: mỗi dedupe_key chỉ gửi một lần. body để trống với thư chứa link bí mật. */
export const emails = pgTable("emails", {
  id: text("id").primaryKey().$defaultFn(createId),
  dedupeKey: text("dedupe_key").unique(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  kind: text("kind").notNull(),
  toEmail: text("to_email").notNull(),
  subject: text("subject").notNull(),
  body: text("body"),
  status: text("status").notNull().default("PENDING"), // PENDING | SENDING | SENT | FAILED
  attempts: integer("attempts").notNull().default(0),
  error: text("error"),
  ip: text("ip"),
  triedAt: timestamp("tried_at", { withTimezone: true }),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Tiền vào do SePay báo. id là mã giao dịch của SePay nên báo lại nhiều lần vẫn chỉ có một dòng. */
export const bankTransactions = pgTable("bank_transactions", {
  id: text("id").primaryKey(),
  gateway: text("gateway"),
  account: text("account"),
  amount: bigint("amount", { mode: "number" }).notNull(),
  content: text("content").notNull().default(""),
  refCode: text("ref_code"),
  txAt: timestamp("tx_at", { withTimezone: true }),
  status: text("status").notNull().default("NEW"), // NEW | MATCHED | REVIEW | DONE
  reason: text("reason"),
  paymentId: text("payment_id").references(() => payments.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Lượt thử đăng nhập trong thời gian ngắn, để chặn dò mật khẩu. Tự xoá khi đăng nhập đúng và sau một ngày. */
export const loginAttempts = pgTable("login_attempts", {
  id: text("id").primaryKey().$defaultFn(createId),
  email: text("email").notNull(),
  ip: text("ip").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

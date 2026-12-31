import { db } from "@/db";
import { audit, type Actor } from "@/lib/audit";

export type Result = { ok: true; message: string } | { ok: false; reason: string };

/** Lỗi nghiệp vụ: huỷ cả giao dịch database và báo lại cho admin. */
export class Stop extends Error {}

type Fn = Parameters<typeof db.transaction>[0];
type Target = { type: string; id?: string; label?: string };

/** Chạy một thao tác admin trong một giao dịch database; thất bại thì không đổi gì và vẫn ghi nhật ký. */
export async function runAction(actor: Actor, action: string, target: Target | (() => Promise<Target>), fn: Fn, known: Record<string, string> = {}): Promise<Result> {
  try {
    return { ok: true, message: String(await db.transaction(fn)) };
  } catch (e) {
    const raw = String((e as { cause?: unknown }).cause ?? e);
    let reason = e instanceof Stop ? e.message : Object.entries(known).find(([k]) => raw.includes(k))?.[1];
    if (!reason) { console.error(action, e); reason = "Lỗi hệ thống, chưa có gì thay đổi. Thử lại sau."; }
    const t = typeof target === "function" ? await target().catch(() => ({ type: "?" })) : target;
    await audit(actor, action, { ...t, ok: false, detail: reason }).catch(() => {});
    return { ok: false, reason };
  }
}

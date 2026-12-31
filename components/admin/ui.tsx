import Link from "next/link";
import type { ReactNode } from "react";

export const BTN = {
  base: "inline-flex items-center justify-center rounded-lg text-sm font-semibold whitespace-nowrap transition disabled:opacity-50 disabled:pointer-events-none",
  primary: "bg-sky hover:bg-sky2 text-ink",
  ghost: "border border-line hover:border-mut text-white",
  danger: "border border-bad/40 text-bad hover:bg-bad hover:text-ink",
  sm: "h-8 px-3 text-xs",
  md: "h-10 px-4",
};

export function PageHeader({ title, count, sub, children }: { title: string; count?: number; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
      <div>
        <h1 className="text-2xl font-extrabold">{title}{count !== undefined && <span className="ml-2 text-base font-semibold text-mut tabular-nums">{count.toLocaleString("vi-VN")}</span>}</h1>
        {sub && <p className="text-mut text-sm mt-1">{sub}</p>}
      </div>
      {children && <div className="flex gap-2">{children}</div>}
    </div>
  );
}

export function Card({ title, action, children, className = "" }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`bg-card border border-line rounded-xl p-5 min-w-0 ${className}`}>
      {title && <div className="flex items-center justify-between gap-3 mb-4"><h2 className="font-bold">{title}</h2>{action}</div>}
      {children}
    </section>
  );
}

const TONE = { ok: "text-ok bg-ok/10", warn: "text-warn bg-warn/10", bad: "text-bad bg-bad/10", info: "text-sky bg-sky/10", mut: "text-mut bg-white/5" };
export type Tone = keyof typeof TONE;
export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`inline-block text-xs font-semibold px-2 py-1 rounded-md whitespace-nowrap ${TONE[tone]}`}>{children}</span>;
}

export type Col = { label: string; right?: boolean };
/** pin: giữ cột cuối (thao tác) luôn nhìn thấy khi bảng phải cuộn ngang */
export function Table({ cols, children, empty, pin }: { pin?: boolean; cols: (string | Col)[]; children: ReactNode[]; empty: ReactNode }) {
  if (children.length === 0) return <Empty>{empty}</Empty>;
  return (
    <div className="bg-card border border-line rounded-xl overflow-x-auto">
      <table className={`w-full text-sm ${pin ? "sm:[&_tr>:last-child]:sticky sm:[&_tr>:last-child]:right-0 [&_td:last-child]:bg-card [&_th:last-child]:bg-panel" : ""}`}>
        <thead className="bg-panel text-mut text-left">
          <tr>{cols.map((c, i) => { const o = typeof c === "string" ? { label: c } : c; return <th key={i} scope="col" className={`font-medium py-3 px-4 whitespace-nowrap ${"right" in o && o.right ? "text-right" : ""}`}>{o.label}</th>; })}</tr>
        </thead>
        <tbody className="divide-y divide-line/60 [&>tr:hover]:bg-white/[.025] [&_td]:py-3 [&_td]:px-4 [&_td]:align-middle">{children}</tbody>
      </table>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="bg-card border border-line rounded-xl py-14 px-5 text-center text-mut text-sm">{children}</div>;
}

export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[minmax(110px,auto)_1fr] gap-x-5 gap-y-3 text-sm">
      {rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-mut">{k}</dt><dd className="min-w-0 break-words font-medium">{v || "—"}</dd></div>)}
    </dl>
  );
}

export function Pagination({ page, pages, total, href }: { page: number; pages: number; total: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  const cell = "h-9 min-w-9 px-3 inline-flex items-center justify-center rounded-lg border text-sm tabular-nums";
  return (
    <nav aria-label="Phân trang" className="flex flex-wrap items-center justify-between gap-3 mt-4 text-sm text-mut">
      <span>Trang {page}/{pages}, tổng {total.toLocaleString("vi-VN")}</span>
      <div className="flex gap-1.5">
        {page > 1 && <Link className={`${cell} border-line hover:text-white`} href={href(page - 1)}>Trước</Link>}
        {nums.map((n, i) => (
          <span key={n} className="flex items-center gap-1.5">
            {i > 0 && n - nums[i - 1] > 1 && <span>…</span>}
            <Link aria-current={n === page ? "page" : undefined} className={`${cell} ${n === page ? "bg-sky text-ink border-sky font-bold" : "border-line hover:text-white"}`} href={href(n)}>{n}</Link>
          </span>
        ))}
        {page < pages && <Link className={`${cell} border-line hover:text-white`} href={href(page + 1)}>Sau</Link>}
      </div>
    </nav>
  );
}

export const PAY: Record<string, { text: string; tone: Tone }> = {
  PENDING: { text: "Chờ thanh toán", tone: "mut" }, AWAITING: { text: "Chờ xác nhận", tone: "warn" }, APPROVED: { text: "Thành công", tone: "ok" },
  REJECTED: { text: "Thất bại", tone: "bad" }, REFUNDED: { text: "Đã hoàn tiền", tone: "info" },
};
export const LIC: Record<string, { text: string; tone: Tone }> = {
  ACTIVE: { text: "Đang hoạt động", tone: "ok" }, INACTIVE: { text: "Chưa kích hoạt", tone: "mut" }, EXPIRED: { text: "Hết hạn", tone: "warn" }, LOCKED: { text: "Tạm khoá", tone: "bad" }, REVOKED: { text: "Đã thu hồi", tone: "bad" },
};
/** License quá hạn nhưng máy khách chưa gọi về thì cột status vẫn là ACTIVE; hiển thị theo ngày thật. */
export const licState = (l: { status: string; expiresAt: Date | null }) => (l.status === "ACTIVE" && (!l.expiresAt || l.expiresAt < new Date()) ? "EXPIRED" : l.status);
export const METHOD: Record<string, string> = { bank_transfer: "Chuyển khoản" };
export const DEV: Record<string, { text: string; tone: Tone }> = {
  BIND: { text: "Kích hoạt máy", tone: "ok" }, UNBIND: { text: "Gỡ máy", tone: "mut" }, SELF_UNBIND: { text: "Khách tự gỡ máy", tone: "mut" }, MISMATCH: { text: "Bị từ chối, key đã đủ máy", tone: "bad" },
  TRIAL_DENIED: { text: "Bị từ chối, máy đã dùng thử ở tài khoản khác", tone: "bad" },
};

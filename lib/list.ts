export type SP = Record<string, string | string[] | undefined>;
export const PER = 20;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Đọc bộ lọc từ URL: chỉ nhận giá trị nằm trong danh sách cho phép. */
export function listParams(sp: SP, allow: Record<string, string[]> = {}) {
  const f: Record<string, string> = {};
  for (const [k, vals] of Object.entries(allow)) { const v = one(sp[k]); f[k] = vals.includes(v) ? v : ""; }
  return { q: one(sp.q).trim().slice(0, 100), page: Math.max(1, Math.min(1e6, parseInt(one(sp.page)) || 1)), f };
}
export const like = (q: string) => `%${q.replace(/[\\%_]/g, "\\$&")}%`;
export const isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v));
export const day = (sp: SP, k: string) => { const v = one(sp[k]); return isDay(v) ? v : ""; };
/** Ngày theo giờ Việt Nam */
export const dayStart = (v: string) => new Date(`${v}T00:00:00+07:00`);
export const dayEnd = (v: string) => new Date(dayStart(v).getTime() + 864e5);

export function pager(path: string, sp: SP, total: number, page: number) {
  const pages = Math.max(1, Math.ceil(total / PER)), cur = Math.min(page, pages);
  return { page: cur, pages, total, offset: (cur - 1) * PER, href: (p: number) => {
    const u = new URLSearchParams(); for (const k of Object.keys(sp)) { const v = one(sp[k]); if (v && k !== "page") u.set(k, v); }
    if (p > 1) u.set("page", String(p)); const s = u.toString(); return s ? `${path}?${s}` : path;
  } };
}

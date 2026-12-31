import QRCode from "qrcode";

/** Mã BIN do Ngân hàng Nhà nước cấp, dùng cho mã VietQR. Khoá là tên viết liền, không dấu. */
const BIN: [RegExp, string][] = [
  [/vietcombank|^vcb|ngoaithuong/, "970436"], [/vietinbank|^ctg|congthuongvietnam/, "970415"], [/bidv|dautuvaphattrien/, "970418"], [/agribank|nongnghiep/, "970405"],
  [/techcombank|^tcb|kythuong/, "970407"], [/^mb$|^mbb|mbbank|quandoi/, "970422"], [/^acb|achau$/, "970416"], [/vpbank|^vpb|thinhvuong/, "970432"],
  [/tpbank|^tpb|tienphong/, "970423"], [/sacombank|^stb/, "970403"], [/hdbank|^hdb/, "970437"], [/^vib/, "970441"], [/^shb/, "970443"], [/^msb|hanghai/, "970426"],
  [/^ocb|phuongdong/, "970448"], [/shinhan/, "970424"], [/abbank|anbinh/, "970425"], [/^ncb|quocdan/, "970419"], [/bacabank|^baca/, "970409"],
];
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]/g, "");
export function binOf(name: string) {
  if (/^970\d{3}$/.test(name.trim())) return name.trim();
  const p = plain(name).replace(/^nganhang/, "").replace(/^(thuongmaicophan|tmcp)/, "");
  return BIN.find(([r]) => r.test(p))?.[1] ?? null;
}

export function bankInfo() {
  const name = (process.env.BANK_NAME ?? "").trim(), account = (process.env.BANK_ACCOUNT ?? "").trim(), holder = (process.env.BANK_HOLDER ?? "").trim();
  return name && account ? { name, account, holder } : null;
}

const f = (id: string, v: string) => id + String(v.length).padStart(2, "0") + v;
function crc(s: string) {
  let c = 0xffff;
  for (const b of Array.from(Buffer.from(s, "ascii"))) { c ^= b << 8; for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; }
  return c.toString(16).toUpperCase().padStart(4, "0");
}
/** Chuỗi VietQR (chuẩn EMVCo của NAPAS), có sẵn số tiền và nội dung nên khách không gõ sai. */
export function vietQr(bin: string, account: string, amount: number, content: string) {
  const acc = account.replace(/[^0-9A-Za-z]/g, "");
  const s = f("00", "01") + f("01", "12") + f("38", f("00", "A000000727") + f("01", f("00", bin) + f("01", acc)) + f("02", "QRIBFTTA")) + f("53", "704") + f("54", String(amount)) + f("58", "VN") + f("62", f("08", content)) + "6304";
  return s + crc(s);
}
export async function payQr(amount: number, content: string) {
  const b = bankInfo(), bin = b && binOf(b.name);
  return b && bin ? QRCode.toString(vietQr(bin, b.account, amount, content), { type: "svg", errorCorrectionLevel: "M", margin: 2 }) : null;
}

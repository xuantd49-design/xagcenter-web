import { cookies } from "next/headers";

export type Locale = "vi" | "en";
export const LOCALES: Locale[] = ["vi", "en"];
export const DEFAULT_LOCALE: Locale = "vi";

export function getLocale(): Locale {
  const c = cookies().get("locale")?.value as Locale | undefined;
  return c && LOCALES.includes(c) ? c : DEFAULT_LOCALE;
}

export const dict = {
  vi: {
    nav: { features: "Tính năng", pricing: "Bảng giá", catalog: "Catalogue", guide: "Hướng dẫn", contact: "Liên hệ", login: "Đăng nhập", register: "Đăng ký", dashboard: "Tài khoản", admin: "Quản trị", logout: "Đăng xuất" },
    hero: {
      badge: "Plugin AutoCAD · Nhôm kính Xingfa hệ 55, 63, 93",
      h1a: "Dựng shop drawing", h1b: "nhôm kính ngay trong AutoCAD",
      sub: "Chọn mẫu cửa, nhập kích thước, plugin đặt cửa vào khung bản vẽ, tự chọn tỷ lệ và ghi kích thước.",
      cta1: "Dùng thử miễn phí", cta2: "Xem tính năng",
    },
    features: {
      kicker: "Tính năng", h2: "Các khâu dựng hồ sơ, gói trong một bảng", soon: "Sắp mở",
      items: [
        ["Thư viện cửa thông minh", "Cửa đi, cửa sổ, cửa lùa, xếp trượt và vách kính Xingfa hệ 55, 63, 93. Nhập rộng, cao là cửa đổi theo."],
        ["Khung tự scale vừa khít", "Nhập kích thước cửa, khung tự chọn tỷ lệ từ 1:15 đến 1:100, chữ kích thước đổi theo."],
        ["Đánh số & danh mục tự động", "Đánh số hàng loạt rồi lập bảng danh mục ngay trong CAD, Model & Layout."],
        ["Xuất PDF chuẩn in", "In đúng khung, đúng tỉ lệ, nét đậm rõ. Gộp nhiều trang, cả Model lẫn Layout."],
      ],
    },
    cta: { h2: "Sẵn sàng tăng tốc hồ sơ nhôm kính?", sub: "Tạo tài khoản, tải plugin và dùng thử.", btn: "Tạo tài khoản" },
    zalo: { title: "Nhóm Zalo hỗ trợ", text: "Quét mã bằng Zalo để vào nhóm XAG Center - NHÔM KÍNH, hỏi cách dùng và nhận tin bản mới.", button: "Vào nhóm Zalo", call: "Gọi" },
    foot: { by: "Phát triển bởi XUANTONG · 0348 510 597" },
  },
  en: {
    nav: { features: "Features", pricing: "Pricing", catalog: "Catalogue", guide: "Guide", contact: "Contact", login: "Log in", register: "Sign up", dashboard: "Account", admin: "Admin", logout: "Log out" },
    hero: {
      badge: "AutoCAD plugin · Xingfa 55, 63, 93",
      h1a: "Build aluminium-glass", h1b: "shop drawings inside AutoCAD",
      sub: "Pick a door, enter its size, and the plugin places it in a drawing frame, picks the scale and adds dimensions.",
      cta1: "Start free trial", cta2: "See features",
    },
    features: {
      kicker: "Features", h2: "Drafting steps, in a single panel", soon: "Coming soon",
      items: [
        ["Smart door library", "Doors, windows, sliding, folding and fixed glazing for Xingfa 55, 63 and 93. Enter width and height and the block follows."],
        ["Frames that auto-fit", "Enter the door size and the frame picks a scale from 1:15 to 1:100; dimension text follows."],
        ["Numbering & auto index", "Batch-number sheets then build the index table right in CAD, Model & Layout."],
        ["Print-ready PDF", "Plots exact frames at the right scale with bold lines. Multi-page, Model and Layout."],
      ],
    },
    cta: { h2: "Ready to speed up your drawings?", sub: "Create an account, download the plugin and try it.", btn: "Create account" },
    zalo: { title: "Zalo support group", text: "Scan with Zalo to join XAG Center - NHÔM KÍNH, ask questions and hear about new versions.", button: "Join on Zalo", call: "Call" },
    foot: { by: "Built by XUANTONG · +84 348 510 597" },
  },
};

export type Dict = (typeof dict)["vi"];

export function t(locale: Locale): Dict {
  return dict[locale];
}

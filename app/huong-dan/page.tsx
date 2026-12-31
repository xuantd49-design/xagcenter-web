import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Brand } from "@/components/Logo";
import ZaloGroup from "@/components/ZaloGroup";
import { getCurrentUser } from "@/lib/auth";
import { featureMode, selfUnbindLimit } from "@/lib/features";
import { isAdmin } from "@/lib/roles";

export const metadata: Metadata = { title: "Hướng dẫn sử dụng — XAGCenter", description: "Cách cài plugin XAGCenter, kích hoạt mã, chèn cửa vào bản vẽ và xử lý lỗi hay gặp." };

const B = ({ children }: { children: ReactNode }) => <b className="text-white font-semibold">{children}</b>;
const Cmd = ({ children }: { children: ReactNode }) => <code className="font-mono text-[.92em] text-sky bg-sky/10 rounded px-1.5 py-0.5 whitespace-nowrap">{children}</code>;
const Steps = ({ children }: { children: ReactNode }) => <ol className="list-decimal pl-5 space-y-2.5 marker:text-mut">{children}</ol>;
const Note = ({ children }: { children: ReactNode }) => <p className="bg-card border border-line rounded-lg px-4 py-3 text-sm">{children}</p>;
function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <section id={id} className="scroll-mt-24 space-y-4 text-mut leading-relaxed max-w-[68ch]"><h2 className="text-xl font-extrabold text-white">{title}</h2>{children}</section>;
}
const A = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className="text-sky hover:underline">{children}</Link>;

/** Vị trí số trên ảnh bảng, tính theo phần trăm */
const MARKS: [x: number, y: number, name: string, text: ReactNode][] = [
  [100.5, 8.6, "Bộ lọc", "Lọc theo hãng, hệ, loại cửa, số cánh, hoặc gõ tìm. Gõ không dấu cũng được, ví dụ: cua di 4 canh."],
  [100.5, 20.5, "Mẫu cửa", "Bấm để chọn. Mũi tên ở trên để sang trang."],
  [100.5, 40.3, "Kích thước", "Nhập rộng, cao và các ô riêng của mẫu. Hình bên trái đổi theo ngay."],
  [100.5, 52, "Lấy lỗ mở", "Bấm 2 góc lỗ tường trên bản vẽ, plugin tự điền kích thước cửa. Số bên cạnh là khe hở mỗi bên (mm), trừ ở hai bên và phía trên."],
  [100.5, 69.5, "Thông tin cửa", "Mã cửa và mô tả là bắt buộc. Để trống rồi nhấn Enter thì plugin điền gợi ý."],
  [100.5, 81.7, "Tỷ lệ, kính, kiểu dim", "Tỷ lệ là bắt buộc. Chọn loại kính thì bản vẽ chỉ hiện loại đó."],
  [100.5, 92.2, "Chèn", "Chèn tại điểm hoặc chèn vào khung."],
];

export default async function Guide() {
  const user = await getCurrentUser(), mode = featureMode(), limit = selfUnbindLimit(), adm = !!user && isAdmin(user), more = mode !== "admin" || adm;
  const toc: [string, string][] = [["cai-dat", "Cài đặt"], ["kich-hoat", "Kích hoạt mã"], ["chen-cua", "Chèn cửa"], ["khung", "Khung tên của bạn"], ["dim", "Vẽ lại kích thước"], ...(more ? [["ho-so", "Đánh số, danh mục, PDF"] as [string, string]] : []), ["lenh", "Các lệnh"], ["cap-nhat", "Cập nhật, đổi máy, gỡ cài"], ["loi", "Lỗi hay gặp"]];
  const cmds: [string, string][] = [["XAG", "Mở bảng XAGCenter"], ["XAGKEY", "Nhập hoặc kiểm tra mã bản quyền"], ["XAGLOMO", "Lấy kích thước lỗ mở"], ["XAGDIM", "Vẽ lại kích thước cho cửa đã chọn"], ["XAGKHUNG", "Khai báo khung tên của bạn"],
    ...(more ? [["XAGSO", "Đánh lại số bản vẽ"], ["XAGDANHMUC", "Lập danh mục bản vẽ"], ["XAGBANG", "Vẽ bảng thống kê cửa"], ["XAGRAI", "Rải vít theo mẫu đã chọn ở thẻ Rải vít"]] as [string, string][] : [])];
  const faults: [string, ReactNode][] = [
    ["Windows chặn file cài, hiện “Windows protected your PC”", <>Bấm <B>More info</B> (Thông tin thêm) rồi <B>Run anyway</B> (Vẫn chạy). Chỉ làm vậy với file tải từ trang này.</>],
    ["Bộ cài báo “AutoCAD đang mở”", <>Lưu bản vẽ, tắt hết cửa sổ AutoCAD rồi bấm <B>Cài đặt</B> lại.</>],
    ["Bộ cài báo “Không kết nối được máy chủ XAGCenter”", <>Kiểm tra mạng, tắt VPN rồi bấm <B>Cài đặt</B> lại. Các file đã cài đúng từ trước không phải tải lại.</>],
    ["Gõ XAG mà AutoCAD báo Unknown command", <>Plugin chưa được nạp. Kiểm tra máy đang dùng AutoCAD 2021 đến 2024 bản đầy đủ, không phải AutoCAD LT. Đúng rồi thì tắt AutoCAD, chạy lại bộ cài và mở lại.</>],
    ["Lỡ đóng mất bảng XAGCenter", <>Gõ <Cmd>XAG</Cmd> để mở lại.</>],
    ["Bảng mở lên nhưng không có mẫu cửa nào", <>Thư viện chưa tải đủ. Từ bản 1.6.0, bấm <B>Cập nhật thư viện</B> ở cuối bảng để tải lại. Bản cũ hơn thì tắt AutoCAD và chạy lại bộ cài.</>],
    ["“Không kết nối được máy chủ bản quyền”", <>Máy đang mất mạng hoặc bị tường lửa chặn. Có mạng lại thì gõ <Cmd>XAGKEY</Cmd> và bấm <B>Kích hoạt</B>. Máy đã kích hoạt trước đó dùng được 7 ngày không cần mạng.</>],
    ["“Mã này đã dùng đủ số máy cho phép”", <>Mã đang gắn với máy khác. Vào trang <A href="/dashboard">Tài khoản</A>, bấm <B>Gỡ máy</B> ở máy cũ rồi kích hoạt lại.</>],
    ["“Máy này đã dùng thử ở một tài khoản khác”", <>Mỗi máy được dùng thử một lần. <A href="/pricing">Mua gói</A> để dùng tiếp.</>],
    ["“Đã hết hạn sử dụng”", <><A href="/pricing">Gia hạn</A> trên web. Mã giữ nguyên, sau khi đơn được xác nhận thì gõ <Cmd>XAGKEY</Cmd> và bấm <B>Kích hoạt</B>.</>],
    ["“Cần nhập: mã cửa, mô tả, tỷ lệ”", <>Ba ô này bắt buộc. Với mã cửa và mô tả, để trống rồi nhấn Enter để lấy gợi ý.</>],
    ["“Mã ... đã dùng cho cửa khác”", <>Trong bản vẽ đã có cửa cùng mã nhưng khác mẫu hoặc khác kích thước. Đổi sang mã mới. Cùng mẫu và cùng kích thước thì dùng lại mã cũ được.</>],
    ["Cửa quá lớn, tràn ra ngoài khung", <>Plugin đã thử tới tỷ lệ 1:100 mà vẫn không vừa. Tách cửa thành nhiều phần hoặc dùng khung lớn hơn.</>],
    ...(mode === "admin" ? [["“Chức năng này đang tạm khoá”", <>Đánh số, danh mục, xuất PDF, bảng thống kê và rải vít hiện chưa mở cho khách. Thư viện cửa, ghi kích thước, khung bản vẽ và lấy lỗ mở vẫn dùng bình thường.</>] as [string, ReactNode]] : []),
  ];
  return (
    <div className="min-h-screen">
      <header className="h-16 border-b border-line sticky top-0 z-30 bg-ink flex items-center justify-between px-5">
        <Link href="/"><Brand className="h-5 text-xl" /></Link>
        <Link href={user ? "/dashboard" : "/login"} className="text-sm text-mut hover:text-white">{user ? "Tài khoản" : "Đăng nhập"}</Link>
      </header>
      <div className="max-w-6xl mx-auto px-5 py-10 lg:grid lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-14">
        <nav aria-label="Mục lục" className="mb-10 lg:mb-0"><div className="lg:sticky lg:top-24">
          <p className="font-bold text-sm mb-2">Mục lục</p>
          <ul className="text-sm grid grid-cols-2 lg:grid-cols-1 gap-x-4">{toc.map(([h, l]) => <li key={h}><a href={`#${h}`} className="block py-1.5 text-mut hover:text-white">{l}</a></li>)}</ul>
        </div></nav>
        <main className="space-y-14 min-w-0">
          <div className="max-w-[68ch]"><h1 className="text-3xl font-extrabold">Hướng dẫn sử dụng</h1><p className="text-mut mt-2">Từ lúc tải về tới lúc có bản vẽ cửa đầu tiên. Dùng cho AutoCAD 2021 đến 2024 trên Windows, không chạy trên AutoCAD LT.</p></div>

          <Part id="cai-dat" title="Cài đặt">
            <Steps>
              <li><A href="/register">Tạo tài khoản</A> hoặc <A href="/login">đăng nhập</A>, vào trang <A href="/dashboard">Tài khoản</A> và bấm <B>Tải về</B>.</li>
              <li>Lưu bản vẽ và tắt AutoCAD.</li>
              <li>Chạy file vừa tải, bấm <B>Cài đặt</B>. Bộ cài tải thư viện cửa khoảng 30 MB nên máy cần có mạng.</li>
              <li>Mở lại AutoCAD và một bản vẽ. Bảng XAGCenter tự hiện bên trái.</li>
            </Steps>
            <Note>Nếu AutoCAD hỏi có cho nạp XAGCenter.dll không, chọn <B>Always Load</B> để không hỏi lại.</Note>
          </Part>

          <Part id="kich-hoat" title="Kích hoạt mã">
            <Steps>
              <li>Vào trang <A href="/dashboard">Tài khoản</A>, mục <B>Mã bản quyền</B>, bấm <B>Sao chép</B>.</li>
              <li>Dán vào hộp hiện ra trong AutoCAD. Không thấy hộp thì gõ <Cmd>XAGKEY</Cmd>.</li>
              <li>Bấm <B>Kích hoạt</B>. Dòng chữ xanh báo số ngày còn lại là xong.</li>
            </Steps>
            <p>Mã gắn với máy ở lần kích hoạt đầu. Sau đó plugin kiểm tra lại mỗi khi mở AutoCAD, mất mạng vẫn dùng tiếp được 7 ngày. Mỗi lần kiểm tra, plugin gửi mã bản quyền, mã máy và tên máy tính lên web để quản lý số máy, không gửi bản vẽ.</p>
          </Part>

          <section id="chen-cua" className="scroll-mt-24 space-y-5 text-mut leading-relaxed">
            <h2 className="text-xl font-extrabold text-white">Chèn cửa</h2>
            <div className="grid md:grid-cols-[minmax(0,357px)_minmax(0,1fr)] gap-8 items-start">
              <figure className="relative max-w-[357px] w-full mx-auto">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/huong-dan-bang.png" width={357} height={798} alt="Bảng XAGCenter trong AutoCAD, thẻ Chèn cửa" className="w-full h-auto rounded-lg border border-line" />
                {MARKS.map(([x, y], i) => <span key={i} aria-hidden style={{ left: `${x}%`, top: `${y}%` }} className="absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-warn text-ink text-xs font-bold grid place-items-center ring-2 ring-ink">{i + 1}</span>)}
              </figure>
              <ol className="space-y-4">{MARKS.map(([, , n, t], i) => <li key={i} className="flex gap-3"><span aria-hidden className="shrink-0 w-6 h-6 rounded-full bg-warn text-ink text-xs font-bold grid place-items-center mt-0.5">{i + 1}</span><span><B>{n}.</B> {t}</span></li>)}</ol>
            </div>
            <div className="max-w-[68ch] space-y-4">
              <p><B>Chèn vào khung</B> đặt cửa vào một khung bản vẽ mới, tự canh giữa và tự chọn tỷ lệ vừa khung từ 1:15 đến 1:100. Bấm góc dưới trái của khung, hoặc nhấn Enter để đặt cạnh khung trước.</p>
              <p><B>Chèn tại điểm</B> đặt cửa theo tỷ lệ bạn chọn. Bấm được nhiều điểm liên tiếp, nhấn Enter để kết thúc.</p>
              <p>Bốn ô <B>Mặt cắt, Dim, Tên hình, Bảng</B> quyết định những phần được vẽ kèm mặt đứng.</p>
            </div>
          </section>

          <Part id="khung" title="Khung tên của bạn">
            <p>Chưa khai báo thì plugin dùng khung A3 có sẵn. Muốn dùng khung tên của công ty, làm một lần như sau:</p>
            <Steps>
              <li>Mở bản vẽ có khung tên, bấm <B>Khung mẫu</B> trong bảng hoặc gõ <Cmd>XAGKHUNG</Cmd>.</li>
              <li>Quét chọn toàn bộ một khung tên, không chọn cửa nằm bên trong, rồi nhấn Enter.</li>
              <li>Bấm hai góc của vùng trống dùng để đặt cửa.</li>
              <li>Nhập tỷ lệ mà khung đó đang vẽ, ví dụ 25 nếu khung ở tỷ lệ 1:25.</li>
            </Steps>
          </Part>

          <Part id="dim" title="Vẽ lại kích thước">
            <p>Sau khi sửa cửa đã chèn, chọn tỷ lệ trong bảng, bấm <B>Dim đã chọn</B>, chọn các cửa cần làm lại rồi nhấn Enter. Plugin vẽ lại kích thước, tên hình và bảng thông tin.</p>
            <p>Ở ô <B>Kiểu dim</B>, để <B>tự chọn</B> thì plugin tìm kiểu có tên chứa đúng tỷ lệ, ví dụ 1:25. Không có thì chữ vẫn đúng cỡ theo tỷ lệ.</p>
          </Part>

          {more && (
            <Part id="ho-so" title="Đánh số, danh mục, xuất PDF">
              {mode === "admin" && <Note>Chỉ admin thấy phần này vì các chức năng đang khoá với khách.</Note>}
              {mode === "paid" && <Note>Phần này dành cho khách đang dùng gói trả phí.</Note>}
              <p>Mở thẻ <B>Hồ sơ</B>, chọn <B>Chế độ Model</B> hoặc <B>Chế độ Layout</B> tuỳ cách bạn dựng bản vẽ. Ở chế độ Model, chọn đúng layer chứa khung in.</p>
              <ul className="list-disc pl-5 space-y-2.5 marker:text-mut">
                <li><B>Đánh lại số:</B> chọn layer số và layer tên bản vẽ, nhập phần đầu và số bắt đầu, ví dụ 001.</li>
                <li><B>Danh mục bản vẽ:</B> plugin gom số và tên các trang thành một bảng trong bản vẽ.</li>
                <li><B>Xuất PDF:</B> tick các trang cần in hoặc ghi 1-5,8. Tên file mặc định là tên bản vẽ kèm ngày giờ. Lúc đang in có thể bấm huỷ.</li>
                <li><B>Bảng thống kê cửa:</B> gõ <Cmd>XAGBANG</Cmd>. Gõ lại lần nữa rồi nhấn Enter để cập nhật bảng cũ tại chỗ.</li>
                <li><B>Rải vít:</B> ở thẻ Rải vít, chọn mẫu, nhập khoảng cách đầu cuối và khoảng giữa, rồi bấm hai điểm của cạnh.</li>
              </ul>
            </Part>
          )}

          <Part id="lenh" title="Các lệnh">
            <div className="border border-line rounded-xl overflow-hidden"><table className="w-full text-sm"><thead className="bg-panel text-left"><tr><th scope="col" className="font-medium px-4 py-2.5">Lệnh</th><th scope="col" className="font-medium px-4 py-2.5">Tác dụng</th></tr></thead><tbody className="divide-y divide-line/60 bg-card">{cmds.map(([c, t]) => <tr key={c}><td className="px-4 py-2.5"><Cmd>{c}</Cmd></td><td className="px-4 py-2.5">{t}</td></tr>)}</tbody></table></div>
          </Part>

          <Part id="cap-nhat" title="Cập nhật, đổi máy, gỡ cài">
            <p><B>Cập nhật:</B> từ bản 1.5.2, bảng XAGCenter tự báo khi có bản mới. Bấm <B>Tải về</B>, tắt AutoCAD rồi chạy file cài. Không phải gỡ bản cũ, không phải nhập lại mã.</p>
            <p><B>Mẫu cửa mới:</B> từ bản 1.6.0, khi có mẫu cửa mới bảng XAGCenter hiện thanh báo kèm dung lượng. Bấm <B>Cập nhật</B>, vẽ tiếp trong lúc tải, không phải tắt AutoCAD. Muốn tự kiểm tra thì bấm <B>Cập nhật thư viện</B> ở cuối bảng.</p>
            <p><B>Đổi máy:</B> vào trang <A href="/dashboard">Tài khoản</A>, mục Mã bản quyền, bấm <B>Gỡ máy</B> ở máy cũ. Sau đó cài plugin và nhập lại mã trên máy mới, rồi mới mở AutoCAD trên máy cũ nếu còn dùng.{limit > 0 && ` Mỗi mã tự gỡ được ${limit} lần trong 30 ngày, hết lượt thì nhắn nhóm Zalo.`}</p>
            <p><B>Gỡ cài:</B> tắt AutoCAD, vào Settings của Windows, mục Apps, chọn XAGCenter và bấm Uninstall. Bản vẽ và mã bản quyền được giữ lại.</p>
          </Part>

          <Part id="loi" title="Lỗi hay gặp">
            <div className="divide-y divide-line border-y border-line">
              {faults.map(([q, a]) => <details key={q} className="group"><summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden py-3.5 flex items-start justify-between gap-4 font-semibold text-white hover:text-sky"><span>{q}</span><span aria-hidden className="text-mut group-open:rotate-45 transition text-lg leading-6">+</span></summary><p className="pb-4 pr-8">{a}</p></details>)}
            </div>
          </Part>

          <section className="bg-card border border-line rounded-2xl p-6"><ZaloGroup title="Vẫn chưa được?" text="Vào nhóm Zalo, gửi ảnh chụp màn hình và dòng báo lỗi để được hỗ trợ." /></section>
        </main>
      </div>
    </div>
  );
}

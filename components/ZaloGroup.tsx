import { PHONE, ZALO_GROUP } from "@/lib/support";

/** Mã QR và nút vào nhóm Zalo. Trên điện thoại không tự quét được màn hình của mình nên luôn có nút bấm. */
export default function ZaloGroup({ title = "Nhóm Zalo hỗ trợ", text = "Quét mã bằng Zalo để vào nhóm XAG Center - NHÔM KÍNH, hỏi cách dùng và nhận tin bản mới.", button = "Vào nhóm Zalo", call = "Gọi" }: { title?: string; text?: string; button?: string; call?: string }) {
  return (
    <div className="flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/zalo-nhom.svg" alt="Mã QR vào nhóm Zalo XAG Center - NHÔM KÍNH" width={168} height={168} className="w-[168px] h-[168px] rounded-xl bg-white p-1 shrink-0" />
      <div>
        <h2 className="font-bold text-lg">{title}</h2>
        <p className="text-mut text-sm mt-1.5 leading-relaxed max-w-md">{text}</p>
        <div className="mt-4 flex flex-wrap gap-2.5 justify-center sm:justify-start">
          <a href={ZALO_GROUP} target="_blank" rel="noreferrer" className="bg-sky hover:bg-sky2 text-ink font-bold rounded-lg px-5 py-2.5 text-sm transition">{button}</a>
          <a href={`tel:${PHONE.replace(/ /g, "")}`} className="border border-line hover:border-sky/50 font-semibold rounded-lg px-5 py-2.5 text-sm transition whitespace-nowrap">{call} {PHONE}</a>
        </div>
      </div>
    </div>
  );
}

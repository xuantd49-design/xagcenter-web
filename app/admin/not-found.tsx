import Link from "next/link";
export default function NotFound() {
  return <div className="bg-card border border-line rounded-xl p-8 max-w-lg"><h1 className="text-lg font-bold">Không tìm thấy</h1><p className="text-mut text-sm mt-2">Mục này đã bị xoá hoặc đường dẫn không đúng.</p><Link href="/admin" className="text-sky text-sm mt-4 inline-block hover:underline">Về Tổng quan</Link></div>;
}

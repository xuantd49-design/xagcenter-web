import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { selfUnbind } from "@/lib/licensing";

const body = z.object({ licenseId: z.string().min(1).max(60), machineId: z.string().min(1).max(200) });

/** Khách tự gỡ một máy khỏi License của chính mình. */
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "Bạn cần đăng nhập lại." }, { status: 401 });
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  const err = await selfUnbind(me.id, p.data.licenseId, p.data.machineId);
  return err ? NextResponse.json({ error: err }, { status: 409 }) : NextResponse.json({ ok: true });
}

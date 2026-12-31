import { NextResponse } from "next/server";
import { ZALO_GROUP } from "@/lib/support";

export const dynamic = "force-dynamic";
export function GET() { return NextResponse.redirect(ZALO_GROUP, 302); }

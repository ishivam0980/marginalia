import { connectDB } from "@/lib/db";
import { methodNotAllowed } from "@/server/lib/api";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  try {
    const conn = await connectDB();
    await conn.connection.db.admin().ping();
    return NextResponse.json(
      { ok: true, time: new Date().toISOString() },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { ok: false, time: new Date().toISOString() },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export const POST = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;

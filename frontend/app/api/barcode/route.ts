import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const code = (searchParams.get("code") || "").trim();
    if (!code) {
      return NextResponse.json({ ok: false, error: "Barcode is required" }, { status: 400 });
    }

    const backendUrl = process.env.BACKEND_URL || "http://127.0.0.1:8000";
    const backendRes = await fetch(`${backendUrl}/barcode/${encodeURIComponent(code)}`, {
      method: "GET",
      cache: "no-store",
    });

    if (!backendRes.ok) {
      const errText = await backendRes.text();
      return NextResponse.json(
        { ok: false, error: errText || "Barcode not found" },
        { status: backendRes.status }
      );
    }

    const data = await backendRes.json();
    return NextResponse.json({ ok: true, data });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Failed to query barcode service" },
      { status: 503 }
    );
  }
}

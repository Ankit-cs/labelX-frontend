import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const backendUrl = process.env.BACKEND_URL || "http://127.0.0.1:8000";
    
    const backendRes = await fetch(`${backendUrl}/batch-analyze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Connection": "close",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    if (!backendRes.ok) {
      const errorText = await backendRes.text();
      return NextResponse.json(
        { ok: false, error: errorText },
        { status: backendRes.status }
      );
    }

    const data = await backendRes.json();
    return NextResponse.json(data);
  } catch (err: any) {
    let message = err instanceof Error ? err.message : "Batch analysis failed";
    if (message.includes("fetch failed") || err?.cause?.code === "ECONNREFUSED") {
      message = "Backend server is not running on http://127.0.0.1:8000. Please start uvicorn in your backend terminal.";
    }
    console.error("Batch Proxy Error:", message);
    return NextResponse.json({ ok: false, error: message }, { status: 503 });
  }
}

import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8000";

// ---------------------------------------------------------------------------
// GET /api/report/[scanId] — proxy PDF report download from FastAPI backend
// ---------------------------------------------------------------------------

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ scanId: string }> }
): Promise<NextResponse> {
  const { scanId } = await params;

  if (!scanId || scanId.trim() === "") {
    return NextResponse.json({ error: "scanId is required" }, { status: 400 });
  }

  const safeId = encodeURIComponent(scanId.trim());

  try {
    const backendResponse = await fetch(
      `${BACKEND_URL}/api/report/${safeId}`,
      { method: "GET" }
    );

    if (!backendResponse.ok) {
      const text = await backendResponse.text().catch(() => "");
      return NextResponse.json(
        { error: text || "PDF generation failed" },
        { status: backendResponse.status }
      );
    }

    const pdfBuffer = await backendResponse.arrayBuffer();

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="mcp-scan-${scanId.slice(0, 8)}.pdf"`,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to connect to scanner backend";
    return NextResponse.json(
      { error: `Backend unreachable: ${message}` },
      { status: 502 }
    );
  }
}

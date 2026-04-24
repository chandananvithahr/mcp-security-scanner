import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Validation schemas
// ---------------------------------------------------------------------------

const PostBodySchema = z.object({
  url: z
    .string()
    .min(1, "URL is required")
    .refine(
      (v) => v.startsWith("http://") || v.startsWith("https://"),
      "URL must start with http:// or https://"
    ),
  email: z.string().email().optional().or(z.literal("")).optional(),
});

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8000";

// ---------------------------------------------------------------------------
// POST /api/scan — proxy scan request to FastAPI backend
// ---------------------------------------------------------------------------

export async function POST(request: NextRequest): Promise<NextResponse> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON in request body" },
      { status: 400 }
    );
  }

  const parsed = PostBodySchema.safeParse(body);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstError?.message ?? "Validation failed" },
      { status: 422 }
    );
  }

  const { url, email } = parsed.data;

  try {
    const backendResponse = await fetch(`${BACKEND_URL}/api/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, email: email || null }),
    });

    const data = await backendResponse.json();

    if (!backendResponse.ok) {
      return NextResponse.json(
        { error: data?.detail ?? "Scan failed on backend" },
        { status: backendResponse.status }
      );
    }

    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to connect to scanner backend";
    return NextResponse.json(
      { error: `Backend unreachable: ${message}` },
      { status: 502 }
    );
  }
}

// ---------------------------------------------------------------------------
// GET /api/scan?scanId=xxx — proxy get scan result from FastAPI backend
// ---------------------------------------------------------------------------

export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const scanId = searchParams.get("scanId");

  if (!scanId || scanId.trim() === "") {
    return NextResponse.json(
      { error: "scanId query parameter is required" },
      { status: 400 }
    );
  }

  const safeId = encodeURIComponent(scanId.trim());

  try {
    const backendResponse = await fetch(`${BACKEND_URL}/api/scan/${safeId}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });

    const data = await backendResponse.json();

    if (!backendResponse.ok) {
      return NextResponse.json(
        { error: data?.detail ?? "Scan not found" },
        { status: backendResponse.status }
      );
    }

    return NextResponse.json(data);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to connect to scanner backend";
    return NextResponse.json(
      { error: `Backend unreachable: ${message}` },
      { status: 502 }
    );
  }
}

import { NextResponse } from "next/server";
import { isFfmpegAvailable } from "@/server/ai-video-generator";

export const runtime = "nodejs";

export async function GET() {
  const ffmpegAvailable = await isFfmpegAvailable();
  return NextResponse.json(
    {
      status: "ok",
      service: "duace-os",
      version: "1.0.0",
      uptimeSec: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      capabilities: {
        localAudioDsp: true,
        ffmpegVisualizer: ffmpegAvailable,
        pdfEngine: true,
        rbac4Levels: true,
      },
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}


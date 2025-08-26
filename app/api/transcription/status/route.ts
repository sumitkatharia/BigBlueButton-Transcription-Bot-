// src/app/api/transcription/status/route.ts
import { NextRequest, NextResponse } from "next/server";

// Share the same bot structure across routes
interface BotInstance {
  meetingId: string;
  isConnected: boolean;
  isTranscribing: boolean;
  lastActivity: Date;
  startedAt: Date;
}

// This should be shared with start/stop routes (use external storage in production)
declare global {
  var activeBots: Map<string, BotInstance> | undefined;
}

const activeBots = global.activeBots ?? new Map<string, BotInstance>();
if (process.env.NODE_ENV !== "production") global.activeBots = activeBots;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const meetingId = searchParams.get("meetingId");

    if (!meetingId) {
      return NextResponse.json(
        { error: "meetingId is required" },
        { status: 400 }
      );
    }

    const status = activeBots.get(meetingId) || null;

    // If bot exists, update last activity
    if (status) {
      status.lastActivity = new Date();
    }

    return NextResponse.json({
      status,
      timestamp: new Date(),
      totalActiveBots: activeBots.size,
    });
  } catch (error) {
    console.error("Get status error:", error);
    return NextResponse.json(
      { error: "Failed to get bot status" },
      { status: 500 }
    );
  }
}

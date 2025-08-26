// src/app/api/transcription/stop/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";

// In-memory bot storage (in production, use Redis or similar)
const activeBots = new Map();

export async function POST(request: NextRequest) {
  try {
    const { meetingId } = await request.json();

    const bot = activeBots.get(meetingId);
    if (bot) {
      await bot.disconnect();
      activeBots.delete(meetingId);
    }

    // Update meeting status
    await prisma.meeting.update({
      where: { id: meetingId },
      data: { botConnected: false },
    });

    return NextResponse.json({ status: "Bot stopped successfully" });
  } catch (error) {
    console.error("Stop transcription error:", error);
    return NextResponse.json(
      { error: "Failed to stop transcription bot" },
      { status: 500 }
    );
  }
}

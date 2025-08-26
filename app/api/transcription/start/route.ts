// src/app/api/transcription/start/route.ts
import { NextRequest, NextResponse } from "next/server";
import { MeetingBot } from "@/lib/bbb/bot";
import { BBBApi } from "@/lib/bbb/api";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const bbbApi = new BBBApi(process.env.BBB_SERVER_URL!, process.env.BBB_SECRET!);
const activeBots = new Map<string, MeetingBot>();

export async function POST(request: NextRequest) {
  try {
    const { meetingId } = await request.json();

    const meeting = await prisma.meeting.findUnique({
      where: { id: meetingId },
    });

    if (!meeting) {
      return NextResponse.json({ error: "Meeting not found" }, { status: 404 });
    }

    // Check if bot is already active
    if (activeBots.has(meetingId)) {
      return NextResponse.json(
        { error: "Bot already active for this meeting" },
        { status: 400 }
      );
    }

    // Create bot join URL
    const botJoinUrl = bbbApi.getJoinUrl(
      meeting.meetingID,
      process.env.BOT_NAME || "Transcription Bot",
      meeting.moderatorPW,
      { userdata_bbb_listen_only_mode: "true" }
    );

    // Create and start bot
    const bot = new MeetingBot(meetingId);

    // Set up event handlers
    bot.on("transcription", async (data: any) => {
      await prisma.transcriptionEntry.create({
        data: {
          meetingId,
          speakerId: data.speakerId,
          speakerName: data.speakerName,
          text: data.text,
          confidence: data.confidence,
        },
      });

      // Broadcast to WebSocket clients
      // Implementation depends on your WebSocket setup
    });

    bot.on("error", (error) => {
      console.error("Bot error:", error);
      activeBots.delete(meetingId);
    });

    // Start the bot
    await bot.joinMeeting(botJoinUrl);
    activeBots.set(meetingId, bot);

    // Update meeting status
    await prisma.meeting.update({
      where: { id: meetingId },
      data: { botConnected: true },
    });

    return NextResponse.json({ status: "Bot started successfully" });
  } catch (error) {
    console.error("Start transcription error:", error);
    return NextResponse.json(
      { error: "Failed to start transcription bot" },
      { status: 500 }
    );
  }
}

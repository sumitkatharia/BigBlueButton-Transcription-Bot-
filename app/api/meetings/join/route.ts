// src/app/api/meetings/join/route.ts
import { NextRequest, NextResponse } from "next/server";
import { BBBApi } from "@/lib/bbb/api";
import { prisma } from "@/lib/database/prisma";

const bbbApi = new BBBApi(process.env.BBB_SERVER_URL!, process.env.BBB_SECRET!);

export async function POST(request: NextRequest) {
  try {
    const { meetingID, fullName, role = "viewer" } = await request.json();

    const meeting = await prisma.meeting.findUnique({
      where: { meetingID },
    });

    if (!meeting) {
      return NextResponse.json({ error: "Meeting not found" }, { status: 404 });
    }

    const password =
      role === "moderator" ? meeting.moderatorPW : meeting.attendeePW;
    const joinUrl = bbbApi.getJoinUrl(meetingID, fullName, password);

    // Log participant
    await prisma.participant.create({
      data: {
        userID: `user_${Date.now()}`,
        fullName,
        role: role.toUpperCase(),
        meetingId: meeting.id,
      },
    });

    return NextResponse.json({ joinUrl });
  } catch (error) {
    console.error("Join meeting error:", error);
    return NextResponse.json(
      { error: "Failed to join meeting" },
      { status: 500 }
    );
  }
}

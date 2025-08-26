// src/app/api/meetings/create/route.ts
import { NextRequest, NextResponse } from "next/server";
import { BBBApi } from "@/lib/bbb/api";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const bbbApi = new BBBApi(process.env.BBB_SERVER_URL!, process.env.BBB_SECRET!);

export async function POST(request: NextRequest) {
  try {
    const { name, meetingID } = await request.json();

    if (!name || !meetingID) {
      return NextResponse.json(
        { error: "Name and meetingID are required" },
        { status: 400 }
      );
    }

    // Create meeting in BBB
    const bbbResponse = await bbbApi.createMeeting(meetingID, name);

    if (bbbResponse.returncode !== "SUCCESS") {
      return NextResponse.json(
        { error: "Failed to create BBB meeting" },
        { status: 500 }
      );
    }

    // Store meeting in database
    const meeting = await prisma.meeting.create({
      data: {
        meetingID,
        name,
        moderatorPW: bbbResponse.moderatorPW,
        attendeePW: bbbResponse.attendeePW,
      },
    });

    return NextResponse.json({
      meeting,
      joinUrl: bbbApi.getJoinUrl(
        meetingID,
        "Participant",
        bbbResponse.attendeePW
      ),
      moderatorUrl: bbbApi.getJoinUrl(
        meetingID,
        "Moderator",
        bbbResponse.moderatorPW
      ),
    });
  } catch (error) {
    console.error("Create meeting error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

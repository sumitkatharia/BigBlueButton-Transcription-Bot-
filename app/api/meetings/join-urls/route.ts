// src/app/api/meetings/join-urls/route.ts
import { NextRequest, NextResponse } from "next/server";
import { BBBApi } from "@/lib/bbb/api";
import { prisma } from "@/lib/database/prisma";

export async function POST(request: NextRequest) {
  try {
    const { meetingID } = await request.json();

    if (!meetingID) {
      return NextResponse.json(
        { error: "meetingID is required" },
        { status: 400 }
      );
    }

    // Check environment variables
    if (!process.env.BBB_SERVER_URL || !process.env.BBB_SECRET) {
      return NextResponse.json(
        { error: "BBB server configuration missing" },
        { status: 500 }
      );
    }

    const bbbApi = new BBBApi(
      process.env.BBB_SERVER_URL,
      process.env.BBB_SECRET
    );

    // Get meeting from database to get the correct name
    const meeting = await prisma.meeting.findFirst({
      where: { meetingID },
    });

    if (!meeting) {
      return NextResponse.json(
        { error: "Meeting not found in database" },
        { status: 404 }
      );
    }

    console.log("Creating/ensuring BBB meeting exists...");
    console.log("Meeting details:", { meetingID, name: meeting.name });

    // Ensure the meeting exists in BBB
    try {
      const createResult = await bbbApi.createMeeting(meetingID, meeting.name);
      console.log("BBB create result:", createResult);

      if (
        createResult.returncode === "SUCCESS" ||
        createResult.messageKey === "idNotUnique"
      ) {
        // Meeting created or already exists

        // Update database with the fixed passwords used by BBB API
        await prisma.meeting.update({
          where: { meetingID },
          data: {
            moderatorPW: "mp", // Fixed password from your implementation
            attendeePW: "ap", // Fixed password from your implementation
          },
        });

        // Generate join URLs using the BBB API method (which uses fixed passwords internally)
        const moderatorUrl = bbbApi.getJoinUrl(
          meetingID,
          "Moderator",
          true,
          "moderator@meeting.com"
        );
        const participantUrl = bbbApi.getJoinUrl(
          meetingID,
          "Participant",
          false,
          "participant@meeting.com"
        );

        console.log("Generated URLs:", { moderatorUrl, participantUrl });

        return NextResponse.json({
          moderatorUrl,
          participantUrl,
          meetingID,
          passwords: {
            moderator: "mp",
            attendee: "ap",
          },
        });
      } else {
        throw new Error(
          `BBB meeting creation failed: ${createResult.message || "Unknown error"}`
        );
      }
    } catch (bbbError) {
      console.error("BBB meeting creation error:", bbbError);
      return NextResponse.json(
        { error: "Failed to create meeting in BBB: " + bbbError.message },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Generate join URLs error:", error);
    return NextResponse.json(
      { error: "Failed to generate join URLs: " + error.message },
      { status: 500 }
    );
  }
}

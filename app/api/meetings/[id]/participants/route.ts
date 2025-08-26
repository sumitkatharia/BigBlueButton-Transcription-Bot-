// src/app/api/meetings/[id]/participants/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { BBBApi } from "@/lib/bbb/api";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const meeting = await prisma.meeting.findUnique({
      where: { id },
      include: { participants: true },
    });

    if (!meeting) {
      return NextResponse.json({ error: "Meeting not found" }, { status: 404 });
    }

    // Get real participants from BBB
    if (process.env.BBB_SERVER_URL && process.env.BBB_SECRET) {
      try {
        const bbbApi = new BBBApi(
          process.env.BBB_SERVER_URL,
          process.env.BBB_SECRET
        );
        const meetingInfo = await bbbApi.getMeetingInfo(meeting.meetingID);

        console.log("BBB Meeting Info for participants:", meetingInfo);

        if (meetingInfo.returncode === "SUCCESS" && meetingInfo.running) {
          // Convert BBB attendees to our participant format
          const bbbParticipants = await convertBBBAttendeesToParticipants(
            meetingInfo.attendees || [],
            meeting.id
          );

          return NextResponse.json({
            participants: bbbParticipants,
            meetingRunning: true,
            participantCount: meetingInfo.participantCount || 0,
            voiceParticipantCount: meetingInfo.voiceParticipantCount || 0,
            lastUpdated: new Date(),
          });
        } else if (meetingInfo.messageKey === "notFound") {
          console.log("Meeting not found in BBB - might not be started yet");
        }
      } catch (error) {
        console.log("Error getting BBB meeting info:", error.message);
      }
    }

    // Fallback to database participants
    return NextResponse.json({
      participants: meeting.participants,
      meetingRunning: false,
      participantCount: meeting.participants.length,
      lastUpdated: new Date(),
    });
  } catch (error) {
    console.error("Get participants error:", error);
    return NextResponse.json(
      { error: "Failed to fetch participants" },
      { status: 500 }
    );
  }
}

// Helper function to convert BBB attendees to our participant format
async function convertBBBAttendeesToParticipants(
  bbbAttendees: any[],
  meetingId: string
) {
  const participants = [];

  for (const attendee of bbbAttendees) {
    try {
      // Check if participant already exists in database
      let participant = await prisma.participant.findFirst({
        where: {
          userID: attendee.userID,
          meetingId,
        },
      });

      const participantData = {
        userID: attendee.userID,
        fullName: attendee.fullName,
        role: attendee.role === "MODERATOR" ? "MODERATOR" : "VIEWER",
        meetingId,
        voiceId: attendee.hasJoinedVoice ? `voice_${attendee.userID}` : null,
        leftAt: null, // Mark as active since they're in the BBB response
      };

      if (!participant) {
        // Create new participant
        participant = await prisma.participant.create({
          data: participantData,
        });
        console.log("Created new participant:", attendee.fullName);
      } else {
        // Update existing participant
        participant = await prisma.participant.update({
          where: { id: participant.id },
          data: {
            voiceId: attendee.hasJoinedVoice
              ? `voice_${attendee.userID}`
              : null,
            leftAt: null, // Mark as rejoined
          },
        });
        console.log("Updated participant:", attendee.fullName);
      }

      participants.push(participant);
    } catch (dbError) {
      console.error("Error handling participant:", attendee.fullName, dbError);
    }
  }

  return participants;
}

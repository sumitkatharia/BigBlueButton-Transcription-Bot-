// src/app/api/test/bbb/route.ts
import { NextRequest, NextResponse } from "next/server";
import { BBBApi } from "@/lib/bbb/api";

export async function GET(request: NextRequest) {
  try {
    if (!process.env.BBB_SERVER_URL || !process.env.BBB_SECRET) {
      return NextResponse.json(
        {
          error: "BBB configuration missing",
          config: {
            serverUrl: !!process.env.BBB_SERVER_URL,
            secret: !!process.env.BBB_SECRET,
          },
        },
        { status: 500 }
      );
    }

    const bbbApi = new BBBApi(
      process.env.BBB_SERVER_URL,
      process.env.BBB_SECRET
    );

    // Test meeting creation
    const testMeetingID = `test-${Date.now()}`;
    console.log("Testing BBB connection with meeting:", testMeetingID);

    const createResult = await bbbApi.createMeeting(
      testMeetingID,
      "Connection Test"
    );

    if (createResult.returncode === "SUCCESS") {
      // Generate test join URL
      const joinUrl = bbbApi.getJoinUrl(
        testMeetingID,
        "Test User",
        createResult.moderatorPW
      );

      return NextResponse.json({
        status: "success",
        message: "BBB connection working!",
        testResult: {
          meetingCreated: true,
          meetingID: testMeetingID,
          moderatorPW: createResult.moderatorPW,
          attendeePW: createResult.attendeePW,
          joinUrl,
        },
        config: {
          serverUrl: process.env.BBB_SERVER_URL,
          secretLength: process.env.BBB_SECRET.length,
        },
      });
    } else {
      return NextResponse.json(
        {
          status: "error",
          message: "BBB meeting creation failed",
          bbbResponse: createResult,
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("BBB test error:", error);
    return NextResponse.json(
      {
        status: "error",
        message: "BBB test failed",
        error: error instanceof Error ? error.message : String(error),
        config: {
          serverUrl: process.env.BBB_SERVER_URL,
          secretPresent: !!process.env.BBB_SECRET,
        },
      },
      { status: 500 }
    );
  }
}

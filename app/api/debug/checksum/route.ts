import { NextRequest, NextResponse } from "next/server";
import { BBBApi } from "@/lib/bbb/api";

export async function POST(request: NextRequest) {
  try {
    const { meetingID, moderatorPW, attendeePW } = await request.json();

    if (!process.env.BBB_SERVER_URL || !process.env.BBB_SECRET) {
      return NextResponse.json(
        { error: "BBB config missing" },
        { status: 500 }
      );
    }

    const bbbApi = new BBBApi(
      process.env.BBB_SERVER_URL,
      process.env.BBB_SECRET
    );

    // Test join URL generation
    const moderatorUrl = bbbApi.getJoinUrl(
      meetingID,
      "Test Moderator",
      moderatorPW
    );
    const participantUrl = bbbApi.getJoinUrl(
      meetingID,
      "Test Participant",
      attendeePW
    );

    // Manual checksum calculation for debugging
    const joinParams = {
      meetingID,
      fullName: "Test Moderator",
      password: moderatorPW,
    };

    const sortedKeys = Object.keys(joinParams).sort();
    const queryString = sortedKeys
      .map((key) => `${key}=${encodeURIComponent(joinParams[key])}`)
      .join("&");
    const dataToHash = "join" + queryString + process.env.BBB_SECRET;

    const crypto = require("crypto");
    const manualChecksum = crypto
      .createHash("sha1")
      .update(dataToHash, "utf8")
      .digest("hex");

    return NextResponse.json({
      moderatorUrl,
      participantUrl,
      debug: {
        serverUrl: process.env.BBB_SERVER_URL,
        queryString,
        dataToHash,
        manualChecksum,
        secretLength: process.env.BBB_SECRET?.length,
      },
    });
  } catch (error) {
    console.error("Debug checksum error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

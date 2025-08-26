// src/app/api/meetings/[id]/transcriptions/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const transcriptions = await prisma.transcriptionEntry.findMany({
      where: { meetingId: id },
      orderBy: { timestamp: "asc" },
    });

    return NextResponse.json({ transcriptions });
  } catch (error) {
    console.error("Get transcriptions error:", error);
    return NextResponse.json(
      { error: "Failed to fetch transcriptions" },
      { status: 500 }
    );
  }
}

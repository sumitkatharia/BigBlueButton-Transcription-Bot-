-- CreateTable
CREATE TABLE "public"."MeetingAttendance" (
    "id" INTEGER NOT NULL,
    "meeting_id" TEXT NOT NULL,
    "participant_name" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "join_time" TIMESTAMP(3) NOT NULL,
    "leave_time" TIMESTAMP(3) NOT NULL,
    "role" TEXT NOT NULL,
    "duration_minutes" INTEGER NOT NULL,

    CONSTRAINT "MeetingAttendance_pkey" PRIMARY KEY ("id")
);

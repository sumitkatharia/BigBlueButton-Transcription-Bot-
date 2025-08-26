/*
  Warnings:

  - A unique constraint covering the columns `[meeting_id,user_id]` on the table `MeetingAttendance` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
CREATE SEQUENCE "public".meetingattendance_id_seq;
ALTER TABLE "public"."MeetingAttendance" ALTER COLUMN "id" SET DEFAULT nextval('"public".meetingattendance_id_seq');
ALTER SEQUENCE "public".meetingattendance_id_seq OWNED BY "public"."MeetingAttendance"."id";

-- CreateIndex
CREATE UNIQUE INDEX "MeetingAttendance_meeting_id_user_id_key" ON "public"."MeetingAttendance"("meeting_id", "user_id");

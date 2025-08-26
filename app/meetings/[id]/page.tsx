// src/app/meetings/[id]/page.tsx
"use client";

import { useState, useEffect } from "react";
import { notFound } from "next/navigation";
import TranscriptionViewer from "@/components/TranscriptionViewer";
import BotControls from "@/components/BotControls";
import JoinUrlPanel from "@/components/JoinUrlPanel";
import TestTranscriptionPanel from "@/components/TestTranscriptionPanel";
import { Meeting, Participant } from "@/types";

interface MeetingPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default function MeetingPage({ params }: MeetingPageProps) {
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [liveParticipants, setLiveParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMeeting = async () => {
      try {
        const { id } = await params;

        const response = await fetch(`/api/meetings/${id}`);
        if (response.ok) {
          const data = await response.json();
          setMeeting(data.meeting);
        } else {
          setMeeting(null);
        }
      } catch (error) {
        console.error("Failed to fetch meeting:", error);
        setMeeting(null);
      } finally {
        setLoading(false);
      }
    };

    fetchMeeting();
  }, [params]);

  const handleParticipantsUpdate = (participants: Participant[]) => {
    setLiveParticipants(participants);
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">Loading meeting...</div>
      </div>
    );
  }

  if (!meeting) {
    return notFound();
  }

  const displayParticipants =
    liveParticipants.length > 0 ? liveParticipants : meeting.participants;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">{meeting.name}</h1>
        <p className="text-gray-600">Meeting ID: {meeting.meetingID}</p>
        <p className="text-sm text-gray-500">
          Created: {new Date(meeting.createdAt).toLocaleString()}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-200px)]">
        <div className="lg:col-span-2">
          <div className="h-full border rounded-lg">
            <TranscriptionViewer
              meetingId={meeting.id}
              initialTranscriptions={meeting.transcriptions}
              participants={displayParticipants}
              onParticipantsUpdate={handleParticipantsUpdate}
            />
          </div>
        </div>

        <div className="space-y-6">
          {/* Join URLs Panel */}
          <JoinUrlPanel meetingID={meeting.meetingID} />

          <BotControls meetingId={meeting.id} />

          {/* Live Participants Panel */}
          <div className="p-4 border rounded-lg bg-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium">Participants</h3>
              <span className="text-xs text-gray-500">
                {liveParticipants.length > 0
                  ? "Live from BBB"
                  : "From Database"}
              </span>
            </div>
            <div className="space-y-2">
              {displayParticipants.map((participant) => (
                <div
                  key={participant.id}
                  className="flex items-center justify-between"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-sm">{participant.fullName}</span>
                    {participant.voiceId && (
                      <span
                        className="w-2 h-2 bg-green-500 rounded-full"
                        title="Has voice"
                      ></span>
                    )}
                  </div>
                  <span
                    className={`text-xs px-2 py-1 rounded ${
                      participant.role === "MODERATOR"
                        ? "bg-blue-100 text-blue-800"
                        : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {participant.role}
                  </span>
                </div>
              ))}
              {displayParticipants.length === 0 && (
                <p className="text-sm text-gray-500">No participants yet</p>
              )}
            </div>

            {liveParticipants.length > 0 && (
              <div className="mt-3 pt-3 border-t text-xs text-gray-500">
                <p>
                  🟢 {liveParticipants.length} participant(s) currently in BBB
                  meeting
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// src/components/MeetingDashboard.tsx
"use client";

import { useState, useEffect } from "react";
import { Meeting, BotStatus } from "@/types";
import Link from "next/link";

export default function MeetingDashboard() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [botStatuses, setBotStatuses] = useState<Record<string, BotStatus>>({});
  const [loading, setLoading] = useState(true);
  const [showJoinUrls, setShowJoinUrls] = useState<string | null>(null);
  const [joinUrls, setJoinUrls] = useState<{
    moderatorUrl: string;
    participantUrl: string;
  } | null>(null);

  useEffect(() => {
    fetchMeetings();
  }, []);

  const fetchMeetings = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/meetings");
      const data = await response.json();
      setMeetings(data.meetings || []);
    } catch (error) {
      console.error("Failed to fetch meetings:", error);
    } finally {
      setLoading(false);
    }
  };

  const generateJoinUrls = async (meeting: Meeting) => {
    try {
      const response = await fetch("/api/meetings/join-urls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          meetingID: meeting.meetingID,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setJoinUrls(data);
        setShowJoinUrls(meeting.id);
      } else {
        const errorData = await response.json();
        alert(
          "Failed to generate join URLs: " +
            (errorData.error || "Unknown error")
        );
      }
    } catch (error) {
      console.error("Failed to generate join URLs:", error);
      alert("Failed to generate join URLs");
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      alert("URL copied to clipboard!");
    } catch (error) {
      // Fallback
      const textArea = document.createElement("textarea");
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      alert("URL copied to clipboard!");
    }
  };

  const startTranscription = async (meetingId: string) => {
    try {
      const response = await fetch("/api/transcription/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meetingId }),
      });

      if (response.ok) {
        // Update UI
        fetchMeetings();
      } else {
        const errorData = await response.json();
        alert(errorData.error || "Failed to start transcription");
      }
    } catch (error) {
      console.error("Failed to start transcription:", error);
      alert("Failed to start transcription");
    }
  };

  const stopTranscription = async (meetingId: string) => {
    try {
      const response = await fetch("/api/transcription/stop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meetingId }),
      });

      if (response.ok) {
        fetchMeetings();
      } else {
        const errorData = await response.json();
        alert(errorData.error || "Failed to stop transcription");
      }
    } catch (error) {
      console.error("Failed to stop transcription:", error);
      alert("Failed to stop transcription");
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-6">Meeting Dashboard</h1>
        <div className="text-center py-8">Loading meetings...</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Meeting Dashboard</h1>

      {meetings.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <p>No meetings found.</p>
          <p className="text-sm">Create a new meeting to get started.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {meetings.map((meeting) => (
            <div key={meeting.id} className="border rounded-lg p-4">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <Link
                    href={`/meetings/${meeting.id}`}
                    className="text-lg font-semibold text-blue-600 hover:text-blue-800"
                  >
                    {meeting.name}
                  </Link>
                  <p className="text-sm text-gray-600">
                    ID: {meeting.meetingID}
                  </p>
                  <p className="text-sm text-gray-600">
                    Created: {new Date(meeting.createdAt).toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-600">
                    Participants: {meeting.participants?.length || 0}
                  </p>
                  <p className="text-sm text-gray-600">
                    Transcriptions: {meeting.transcriptions?.length || 0}
                  </p>
                </div>

                <div className="flex gap-2 ml-4 flex-wrap">
                  <Link
                    href={`/meetings/${meeting.id}`}
                    className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
                  >
                    View
                  </Link>

                  <button
                    onClick={() => generateJoinUrls(meeting)}
                    className="px-3 py-1 bg-purple-500 text-white rounded text-sm hover:bg-purple-600"
                  >
                    Join URLs
                  </button>

                  {meeting.botConnected ? (
                    <button
                      onClick={() => stopTranscription(meeting.id)}
                      className="px-3 py-1 bg-red-500 text-white rounded text-sm hover:bg-red-600"
                    >
                      Stop Bot
                    </button>
                  ) : (
                    <button
                      onClick={() => startTranscription(meeting.id)}
                      className="px-3 py-1 bg-green-500 text-white rounded text-sm hover:bg-green-600"
                    >
                      Start Bot
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-2 text-sm">
                <span
                  className={`inline-block px-2 py-1 rounded ${
                    meeting.botConnected
                      ? "bg-green-100 text-green-800"
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {meeting.botConnected ? "Bot Active" : "Bot Inactive"}
                </span>
              </div>

              {/* Join URLs Modal */}
              {showJoinUrls === meeting.id && joinUrls && (
                <div className="mt-4 p-4 bg-gray-50 rounded border">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="font-medium">
                      Join URLs for {meeting.name}
                    </h4>
                    <button
                      onClick={() => setShowJoinUrls(null)}
                      className="text-gray-500 hover:text-gray-700"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Moderator URL:
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={joinUrls.moderatorUrl}
                          readOnly
                          className="flex-1 px-2 py-1 text-xs border rounded bg-white"
                        />
                        <button
                          onClick={() => copyToClipboard(joinUrls.moderatorUrl)}
                          className="px-2 py-1 bg-blue-500 text-white rounded text-xs hover:bg-blue-600"
                        >
                          Copy
                        </button>
                        <a
                          href={joinUrls.moderatorUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-1 bg-green-500 text-white rounded text-xs hover:bg-green-600"
                        >
                          Join
                        </a>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Participant URL:
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={joinUrls.participantUrl}
                          readOnly
                          className="flex-1 px-2 py-1 text-xs border rounded bg-white"
                        />
                        <button
                          onClick={() =>
                            copyToClipboard(joinUrls.participantUrl)
                          }
                          className="px-2 py-1 bg-blue-500 text-white rounded text-xs hover:bg-blue-600"
                        >
                          Copy
                        </button>
                        <a
                          href={joinUrls.participantUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-1 bg-green-500 text-white rounded text-xs hover:bg-green-600"
                        >
                          Join
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

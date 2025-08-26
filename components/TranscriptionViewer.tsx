// src/components/TranscriptionViewer.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { TranscriptionEntry, Participant } from "@/types";

interface TranscriptionViewerProps {
  meetingId: string;
  initialTranscriptions?: TranscriptionEntry[];
  participants?: Participant[];
  onParticipantsUpdate?: (participants: Participant[]) => void;
}

export default function TranscriptionViewer({
  meetingId,
  initialTranscriptions = [],
  participants: initialParticipants = [],
  onParticipantsUpdate,
}: TranscriptionViewerProps) {
  const [transcriptions, setTranscriptions] = useState<TranscriptionEntry[]>(
    initialTranscriptions
  );
  const [participants, setParticipants] =
    useState<Participant[]>(initialParticipants);
  const [isConnected, setIsConnected] = useState(true);
  const [meetingRunning, setMeetingRunning] = useState(false);
  const [filter, setFilter] = useState<string>("all");
  const transcriptionEndRef = useRef<HTMLDivElement>(null);
  const pollingRef = useRef<NodeJS.Timeout>();
  const participantPollingRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    // Poll for transcriptions every 2 seconds
    const pollTranscriptions = async () => {
      try {
        const response = await fetch(
          `/api/meetings/${meetingId}/transcriptions`
        );
        if (response.ok) {
          const data = await response.json();
          setTranscriptions(data.transcriptions);
          setIsConnected(true);
        }
      } catch (error) {
        console.error("Failed to fetch transcriptions:", error);
        setIsConnected(false);
      }
    };

    // Poll for participants every 5 seconds to get real BBB participants
    const pollParticipants = async () => {
      try {
        const response = await fetch(`/api/meetings/${meetingId}/participants`);
        if (response.ok) {
          const data = await response.json();
          setParticipants(data.participants);
          setMeetingRunning(data.meetingRunning);

          // Notify parent component of participant updates
          if (onParticipantsUpdate) {
            onParticipantsUpdate(data.participants);
          }

          console.log(
            "Updated participants:",
            data.participants.length,
            "Meeting running:",
            data.meetingRunning
          );
        }
      } catch (error) {
        console.error("Failed to fetch participants:", error);
      }
    };

    // Start polling
    pollingRef.current = setInterval(pollTranscriptions, 2000);
    participantPollingRef.current = setInterval(pollParticipants, 5000);

    // Initial fetch
    pollTranscriptions();
    pollParticipants();

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
      if (participantPollingRef.current) {
        clearInterval(participantPollingRef.current);
      }
    };
  }, [meetingId]);

  useEffect(() => {
    // Auto-scroll to bottom when new transcriptions arrive
    transcriptionEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcriptions]);

  const filteredTranscriptions =
    filter === "all"
      ? transcriptions
      : transcriptions.filter((t) => t.speakerId === filter);

  const getSpeakerName = (speakerId: string | null) => {
    const participant = participants.find((p) => p.voiceId === speakerId);
    return (
      participant?.fullName ||
      `Speaker ${speakerId?.split("_")[1] || "Unknown"}`
    );
  };

  const formatTimestamp = (timestamp: Date) => {
    return new Date(timestamp).toLocaleTimeString("en-US", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return "text-green-600";
    if (confidence >= 0.6) return "text-yellow-600";
    return "text-red-600";
  };

  const exportTranscriptions = () => {
    const content = filteredTranscriptions
      .map(
        (t) =>
          `[${formatTimestamp(new Date(t.timestamp))}] ${getSpeakerName(t.speakerId)}: ${t.text}`
      )
      .join("\n\n");

    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `meeting-${meetingId}-transcription.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex justify-between items-center p-4 border-b">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-semibold">Live Transcription</h2>
          {meetingRunning && (
            <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">
              Meeting Active
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-500" : "bg-red-500"}`}
            ></div>
            <span className="text-sm">
              {isConnected ? "Connected" : "Disconnected"}
            </span>
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-3 py-1 border rounded"
          >
            <option value="all">All Speakers</option>
            {participants.map((p) => (
              <option key={p.id} value={p.voiceId || p.id}>
                {p.fullName}
              </option>
            ))}
          </select>

          <button
            onClick={exportTranscriptions}
            className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
          >
            Export
          </button>
        </div>
      </div>

      {/* Transcriptions */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {filteredTranscriptions.length === 0 ? (
          <div className="text-center text-gray-500 mt-10">
            <p>No transcriptions yet...</p>
            <p className="text-sm">
              {meetingRunning
                ? "Transcriptions will appear here when someone speaks."
                : "Start the meeting and bot to see transcriptions."}
            </p>
          </div>
        ) : (
          filteredTranscriptions.map((transcription, index) => (
            <div
              key={transcription.id || index}
              className="p-3 bg-gray-50 rounded-lg"
            >
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-blue-600">
                    {getSpeakerName(transcription.speakerId)}
                  </span>
                  <span className="text-sm text-gray-500">
                    {formatTimestamp(new Date(transcription.timestamp))}
                  </span>
                </div>
                <span
                  className={`text-xs ${getConfidenceColor(transcription.confidence)}`}
                >
                  {Math.round(transcription.confidence * 100)}%
                </span>
              </div>
              <p className="text-gray-800 leading-relaxed">
                {transcription.text}
              </p>
            </div>
          ))
        )}
        <div ref={transcriptionEndRef} />
      </div>
    </div>
  );
}

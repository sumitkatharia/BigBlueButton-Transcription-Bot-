// src/components/TestTranscriptionPanel.tsx
"use client";

import { useState } from "react";

interface TestTranscriptionPanelProps {
  meetingId: string;
  participants: Array<{ id: string; fullName: string; voiceId: string | null }>;
}

export default function TestTranscriptionPanel({
  meetingId,
  participants,
}: TestTranscriptionPanelProps) {
  const [text, setText] = useState("");
  const [selectedSpeaker, setSelectedSpeaker] = useState("");
  const [loading, setLoading] = useState(false);

  const addManualTranscription = async () => {
    if (!text.trim() || !selectedSpeaker) {
      alert("Please enter text and select a speaker");
      return;
    }

    setLoading(true);
    try {
      const participant = participants.find((p) => p.id === selectedSpeaker);

      const response = await fetch("/api/transcription/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          meetingId,
          text: text.trim(),
          speakerName: participant?.fullName || "Unknown Speaker",
          speakerId: participant?.voiceId || `manual_${Date.now()}`,
        }),
      });

      if (response.ok) {
        setText("");
        console.log("Manual transcription added successfully");
      } else {
        const errorData = await response.json();
        alert("Failed to add transcription: " + errorData.error);
      }
    } catch (error) {
      console.error("Failed to add manual transcription:", error);
      alert("Failed to add transcription");
    } finally {
      setLoading(false);
    }
  };

  const addRandomTranscription = async () => {
    if (participants.length === 0) {
      alert("No participants available");
      return;
    }

    setLoading(true);
    try {
      const randomParticipant =
        participants[Math.floor(Math.random() * participants.length)];

      const response = await fetch(
        `/api/transcription/manual?meetingId=${meetingId}&speakerName=${encodeURIComponent(randomParticipant.fullName)}`
      );

      if (response.ok) {
        console.log("Random transcription added successfully");
      } else {
        alert("Failed to add random transcription");
      }
    } catch (error) {
      console.error("Failed to add random transcription:", error);
      alert("Failed to add random transcription");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 border rounded-lg bg-yellow-50 border-yellow-200">
      <h3 className="text-lg font-medium mb-4 text-yellow-800">
        Test Transcriptions
      </h3>
      <p className="text-sm text-yellow-700 mb-4">
        Use this panel to test real-time transcription updates while developing
        the audio capture.
      </p>

      <div className="space-y-4">
        {/* Manual Transcription */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Add Manual Transcription:
          </label>
          <div className="space-y-2">
            <select
              value={selectedSpeaker}
              onChange={(e) => setSelectedSpeaker(e.target.value)}
              className="w-full px-3 py-2 border rounded"
            >
              <option value="">Select Speaker</option>
              {participants.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} {p.voiceId ? "🎤" : ""}
                </option>
              ))}
            </select>

            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Enter what the speaker said..."
              className="w-full px-3 py-2 border rounded h-20 resize-none"
            />

            <button
              onClick={addManualTranscription}
              disabled={loading || !text.trim() || !selectedSpeaker}
              className="w-full px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700 disabled:opacity-50"
            >
              {loading ? "Adding..." : "Add Transcription"}
            </button>
          </div>
        </div>

        {/* Quick Test */}
        <div className="pt-4 border-t border-yellow-200">
          <label className="block text-sm font-medium mb-2">Quick Test:</label>
          <button
            onClick={addRandomTranscription}
            disabled={loading || participants.length === 0}
            className="w-full px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600 disabled:opacity-50"
          >
            {loading ? "Adding..." : "Add Random Transcription"}
          </button>
          <p className="text-xs text-yellow-600 mt-1">
            Adds a random transcription from a random participant
          </p>
        </div>

        {/* Stats */}
        <div className="pt-4 border-t border-yellow-200 text-sm text-yellow-700">
          <p>
            Active Participants: {participants.filter((p) => p.voiceId).length}
          </p>
          <p>Total Participants: {participants.length}</p>
        </div>
      </div>
    </div>
  );
}

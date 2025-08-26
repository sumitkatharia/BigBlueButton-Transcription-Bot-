// src/components/MeetingCreator.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function MeetingCreator() {
  const [name, setName] = useState("");
  const [meetingID, setMeetingID] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const generateMeetingID = () => {
    const id = `meeting_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    setMeetingID(id);
  };

  const createMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/meetings/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, meetingID }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create meeting");
      }

      // Redirect to meeting page
      router.push(`/meetings/${data.meeting.id}`);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Failed to create meeting"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-6">Create New Meeting</h2>

      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>
      )}

      <form onSubmit={createMeeting} className="space-y-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium mb-2">
            Meeting Name
          </label>
          <input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter meeting name"
            required
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="meetingID" className="block text-sm font-medium mb-2">
            Meeting ID
          </label>
          <div className="flex gap-2">
            <input
              id="meetingID"
              type="text"
              value={meetingID}
              onChange={(e) => setMeetingID(e.target.value)}
              placeholder="Enter or generate meeting ID"
              required
              className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={generateMeetingID}
              className="px-3 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
            >
              Generate
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
        >
          {loading ? "Creating..." : "Create Meeting"}
        </button>
      </form>
    </div>
  );
}

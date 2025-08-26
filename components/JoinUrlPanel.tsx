// src/components/JoinUrlPanel.tsx
"use client";

import { useState, useEffect } from "react";

interface JoinUrlPanelProps {
  meetingID: string;
  moderatorPW: string;
  attendeePW: string;
}

export default function JoinUrlPanel({
  meetingID,
  moderatorPW,
  attendeePW,
}: JoinUrlPanelProps) {
  const [joinUrls, setJoinUrls] = useState<{
    moderatorUrl: string;
    participantUrl: string;
  }>({ moderatorUrl: "", participantUrl: "" });
  const [copySuccess, setCopySuccess] = useState<string>("");

  useEffect(() => {
    generateJoinUrls();
  }, [meetingID, moderatorPW, attendeePW]);

  const generateJoinUrls = async () => {
    try {
      const response = await fetch("/api/meetings/join-urls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meetingID, moderatorPW, attendeePW }),
      });

      if (response.ok) {
        const data = await response.json();
        setJoinUrls(data);
      }
    } catch (error) {
      console.error("Failed to generate join URLs:", error);
    }
  };

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopySuccess(`${type} URL copied!`);
      setTimeout(() => setCopySuccess(""), 2000);
    } catch (error) {
      console.error("Failed to copy to clipboard:", error);
      // Fallback for browsers that don't support clipboard API
      const textArea = document.createElement("textarea");
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      setCopySuccess(`${type} URL copied!`);
      setTimeout(() => setCopySuccess(""), 2000);
    }
  };

  const openInNewTab = (url: string) => {
    window.open(url, "_blank");
  };

  return (
    <div className="p-4 border rounded-lg bg-white">
      <h3 className="text-lg font-medium mb-4">Join Meeting</h3>

      {copySuccess && (
        <div className="mb-3 p-2 bg-green-100 text-green-700 rounded text-sm">
          {copySuccess}
        </div>
      )}

      <div className="space-y-4">
        {/* Moderator URL */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Moderator Link
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={joinUrls.moderatorUrl}
              readOnly
              className="flex-1 px-3 py-2 border rounded text-sm bg-gray-50"
              placeholder="Generating moderator URL..."
            />
            <button
              onClick={() =>
                copyToClipboard(joinUrls.moderatorUrl, "Moderator")
              }
              disabled={!joinUrls.moderatorUrl}
              className="px-3 py-2 bg-blue-500 text-white rounded text-sm hover:bg-blue-600 disabled:opacity-50"
            >
              Copy
            </button>
            <button
              onClick={() => openInNewTab(joinUrls.moderatorUrl)}
              disabled={!joinUrls.moderatorUrl}
              className="px-3 py-2 bg-green-500 text-white rounded text-sm hover:bg-green-600 disabled:opacity-50"
            >
              Join
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Full meeting control and moderation privileges
          </p>
        </div>

        {/* Participant URL */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Participant Link
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={joinUrls.participantUrl}
              readOnly
              className="flex-1 px-3 py-2 border rounded text-sm bg-gray-50"
              placeholder="Generating participant URL..."
            />
            <button
              onClick={() =>
                copyToClipboard(joinUrls.participantUrl, "Participant")
              }
              disabled={!joinUrls.participantUrl}
              className="px-3 py-2 bg-blue-500 text-white rounded text-sm hover:bg-blue-600 disabled:opacity-50"
            >
              Copy
            </button>
            <button
              onClick={() => openInNewTab(joinUrls.participantUrl)}
              disabled={!joinUrls.participantUrl}
              className="px-3 py-2 bg-green-500 text-white rounded text-sm hover:bg-green-600 disabled:opacity-50"
            >
              Join
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Standard participation with limited privileges
          </p>
        </div>

        {/* Meeting Info */}
        <div className="pt-3 border-t">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-medium text-gray-700">Meeting ID:</span>
              <p className="text-gray-600 font-mono">{meetingID}</p>
            </div>
            <div>
              <span className="font-medium text-gray-700">Status:</span>
              <p className="text-green-600">Ready to Join</p>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex gap-2 pt-2">
          <button
            onClick={() =>
              copyToClipboard(
                `Join the meeting "${meetingID}"\n\nModerator: ${joinUrls.moderatorUrl}\nParticipant: ${joinUrls.participantUrl}`,
                "Meeting info"
              )
            }
            disabled={!joinUrls.moderatorUrl || !joinUrls.participantUrl}
            className="px-3 py-1 bg-gray-500 text-white rounded text-xs hover:bg-gray-600 disabled:opacity-50"
          >
            Copy All Info
          </button>
          <button
            onClick={generateJoinUrls}
            className="px-3 py-1 bg-gray-200 text-gray-700 rounded text-xs hover:bg-gray-300"
          >
            Refresh URLs
          </button>
        </div>
      </div>
    </div>
  );
}

// src/components/BotControls.tsx
"use client";

import { useState, useEffect } from "react";
import { BotStatus } from "@/types";

interface BotControlsProps {
  meetingId: string;
  onStatusChange?: (status: BotStatus | null) => void;
}

export default function BotControls({
  meetingId,
  onStatusChange,
}: BotControlsProps) {
  const [status, setStatus] = useState<BotStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    checkBotStatus();
    const interval = setInterval(checkBotStatus, 5000); // Check every 5 seconds
    return () => clearInterval(interval);
  }, [meetingId]);

  const checkBotStatus = async () => {
    try {
      const response = await fetch(
        `/api/transcription/status?meetingId=${meetingId}`
      );

      if (response.ok) {
        const text = await response.text();
        if (text) {
          try {
            const data = JSON.parse(text);
            setStatus(data.status);
            onStatusChange?.(data.status);
          } catch (parseError) {
            console.error("Failed to parse status response:", text);
            setStatus(null);
            onStatusChange?.(null);
          }
        } else {
          setStatus(null);
          onStatusChange?.(null);
        }
      }
    } catch (error) {
      console.error("Failed to check bot status:", error);
      setStatus(null);
      onStatusChange?.(null);
    }
  };

  const startBot = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/transcription/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meetingId }),
      });

      if (response.ok) {
        const data = await response.json();
        // Wait a moment then check status
        setTimeout(checkBotStatus, 2000);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to start bot");
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to start bot");
    } finally {
      setLoading(false);
    }
  };

  const stopBot = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/transcription/stop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meetingId }),
      });

      if (response.ok) {
        setStatus(null);
        onStatusChange?.(null);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to stop bot");
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to stop bot");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 border rounded-lg bg-white">
      <h3 className="text-lg font-medium mb-4">Transcription Bot Controls</h3>

      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>
      )}

      <div className="space-y-4">
        {/* Status Display */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Bot Status:</span>
          <span
            className={`px-2 py-1 rounded text-sm ${
              status?.isConnected
                ? "bg-green-100 text-green-800"
                : "bg-gray-100 text-gray-800"
            }`}
          >
            {status?.isConnected ? "Active" : "Inactive"}
          </span>
        </div>

        {status?.isConnected && (
          <>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Transcribing:</span>
              <span
                className={`px-2 py-1 rounded text-sm ${
                  status.isTranscribing
                    ? "bg-blue-100 text-blue-800"
                    : "bg-yellow-100 text-yellow-800"
                }`}
              >
                {status.isTranscribing ? "Yes" : "Paused"}
              </span>
            </div>

            <div className="text-sm text-gray-600">
              Last Activity:{" "}
              {new Date(status.lastActivity).toLocaleTimeString()}
            </div>
          </>
        )}

        {/* Control Buttons */}
        <div className="flex gap-2">
          {!status?.isConnected ? (
            <button
              onClick={startBot}
              disabled={loading}
              className="flex-1 px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
            >
              {loading ? "Starting..." : "Start Bot"}
            </button>
          ) : (
            <button
              onClick={stopBot}
              disabled={loading}
              className="flex-1 px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 disabled:opacity-50"
            >
              {loading ? "Stopping..." : "Stop Bot"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

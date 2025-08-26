// src/types/index.ts
export interface Meeting {
  id: string;
  meetingID: string;
  name: string;
  moderatorPW: string;
  attendeePW: string;
  isRecording: boolean;
  botConnected: boolean;
  participants: Participant[];
  transcriptions: TranscriptionEntry[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Participant {
  id: string;
  userID: string;
  fullName: string;
  role: string; // Changed from union to string to match Prisma
  joinedAt: Date;
  leftAt: Date | null; // Changed from optional to nullable
  voiceId: string | null; // Changed from optional to nullable
  meetingId: string;
}

export interface TranscriptionEntry {
  id: string;
  meetingId: string;
  speakerId: string | null; // Changed from optional to nullable
  speakerName: string;
  text: string;
  confidence: number;
  timestamp: Date;
  audioSegmentUrl: string | null; // Changed from optional to nullable
}

export interface BotStatus {
  meetingId: string;
  isConnected: boolean;
  isTranscribing: boolean;
  error?: string;
  lastActivity: Date;
}

export interface BBBCreateResponse {
  returncode: string;
  meetingID: string;
  internalMeetingID: string;
  parentMeetingID: string;
  attendeePW: string;
  moderatorPW: string;
  createTime: number;
  voiceBridge: number;
  dialNumber: string;
  createDate: string;
  hasUserJoined: boolean;
  duration: number;
  hasBeenForciblyEnded: boolean;
  messageKey?: string;
  message?: string;
}

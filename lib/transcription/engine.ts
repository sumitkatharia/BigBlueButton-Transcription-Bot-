// src/lib/transcription/engine.ts
import { speech } from "@google-cloud/speech";
import OpenAI from "openai";
import { TranscriptionEntry } from "@/types";

export class TranscriptionEngine {
  private speechClient?: speech.SpeechClient;
  private openai?: OpenAI;
  private useOpenAI: boolean;

  constructor() {
    this.useOpenAI = !!process.env.OPENAI_API_KEY;

    if (this.useOpenAI) {
      this.openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });
    } else {
      this.speechClient = new speech.SpeechClient({
        keyFilename: process.env.GOOGLE_CLOUD_KEY_FILE,
      });
    }
  }

  async transcribeAudio(
    audioBuffer: Buffer,
    speakerId?: string,
    speakerName?: string
  ): Promise<TranscriptionEntry> {
    try {
      let transcription: string;
      let confidence: number;

      if (this.useOpenAI && this.openai) {
        const response = await this.openai.audio.transcriptions.create({
          file: new File([audioBuffer], "audio.wav", { type: "audio/wav" }),
          model: "whisper-1",
          language: "en",
          response_format: "verbose_json",
        });

        transcription = response.text;
        confidence = 0.9; // OpenAI doesn't provide confidence scores
      } else if (this.speechClient) {
        const request = {
          audio: { content: audioBuffer.toString("base64") },
          config: {
            encoding: "WEBM_OPUS" as const,
            sampleRateHertz: 48000,
            languageCode: "en-US",
            enableAutomaticPunctuation: true,
            enableSpeakerDiarization: true,
            diarizationSpeakerCount: 10,
          },
        };

        const [response] = await this.speechClient.recognize(request);
        const alternative = response.results?.[0]?.alternatives?.[0];

        transcription = alternative?.transcript || "";
        confidence = alternative?.confidence || 0;
      } else {
        throw new Error("No transcription service configured");
      }

      return {
        id: "", // Will be set by database
        meetingId: "", // Will be set by caller
        speakerId,
        speakerName: speakerName || "Unknown Speaker",
        text: transcription,
        confidence,
        timestamp: new Date(),
      };
    } catch (error) {
      throw new Error(`Transcription failed: ${error.message}`);
    }
  }

  async processRealtimeAudio(audioData: Float32Array): Promise<string> {
    // Convert Float32Array to Buffer
    const buffer = Buffer.from(audioData.buffer);

    try {
      const result = await this.transcribeAudio(buffer);
      return result.text;
    } catch (error) {
      console.error("Real-time transcription error:", error);
      return "";
    }
  }
}

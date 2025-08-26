import { TranscriptionEngine } from "./engine";
import { SpeakerDetection } from "./speaker-detection";
import { AudioProcessor } from "../utils/audio-utils";
import { TranscriptionEntry } from "@/types";
import { EventEmitter } from "events";

export class TranscriptionProcessor extends EventEmitter {
  private transcriptionEngine: TranscriptionEngine;
  private speakerDetection: SpeakerDetection;
  private audioProcessor: AudioProcessor;
  private isProcessing = false;
  private audioQueue: Float32Array[] = [];
  private processingInterval?: NodeJS.Timeout;

  constructor() {
    super();
    this.transcriptionEngine = new TranscriptionEngine();
    this.speakerDetection = new SpeakerDetection();
    this.audioProcessor = new AudioProcessor();
  }

  startProcessing(): void {
    this.isProcessing = true;
    this.processingInterval = setInterval(() => {
      this.processAudioQueue();
    }, 2000); // Process every 2 seconds
  }

  stopProcessing(): void {
    this.isProcessing = false;
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
    }
  }

  addAudioData(audioData: Float32Array): void {
    if (this.isProcessing) {
      this.audioQueue.push(audioData);
    }
  }

  private async processAudioQueue(): Promise<void> {
    if (this.audioQueue.length === 0) return;

    const audioData = this.audioQueue.shift()!;

    try {
      // Extract speaker features
      const features = this.speakerDetection.extractAudioFeatures(audioData);
      const speakerId = this.speakerDetection.identifySpeaker(features);

      // Convert to WAV buffer for transcription
      const wavBuffer = this.audioProcessor.float32ArrayToWav(audioData);
      const buffer = Buffer.from(wavBuffer);

      // Transcribe audio
      const transcriptionEntry = await this.transcriptionEngine.transcribeAudio(
        buffer,
        speakerId,
        `Speaker ${speakerId.split("_")[1]}`
      );

      if (transcriptionEntry.text.trim().length > 0) {
        this.emit("transcription", transcriptionEntry);
      }
    } catch (error) {
      console.error("Transcription processing error:", error);
      this.emit("error", error);
    }
  }

  updateSpeakerName(speakerId: string, name: string): void {
    this.speakerDetection.updateSpeakerName(speakerId, name);
  }
}

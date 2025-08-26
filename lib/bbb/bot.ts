// src/lib/bbb/bot.ts
import puppeteer, { Browser, Page } from "puppeteer-extra";
import StealthPlugin from "puppeteer-extra-plugin-stealth";
import { TranscriptionEngine } from "../transcription/engine";
import { SpeakerDetection } from "../transcription/speaker-detection";
import { BotStatus, TranscriptionEntry } from "@/types";
import { EventEmitter } from "events";

puppeteer.use(StealthPlugin());

export class MeetingBot extends EventEmitter {
  private browser: Browser | null = null;
  private page: Page | null = null;
  private transcriptionEngine: TranscriptionEngine;
  private speakerDetection: SpeakerDetection;
  private isRecording = false;
  private meetingId: string;

  constructor(meetingId: string) {
    super();
    this.meetingId = meetingId;
    this.transcriptionEngine = new TranscriptionEngine();
    this.speakerDetection = new SpeakerDetection();
  }

  async joinMeeting(joinUrl: string): Promise<void> {
    try {
      this.browser = await puppeteer.launch({
        headless: false, // Set to true in production
        args: [
          "--no-sandbox",
          "--disable-setuid-sandbox",
          "--use-fake-ui-for-media-stream",
          "--use-fake-device-for-media-stream",
          "--autoplay-policy=no-user-gesture-required",
        ],
      });

      this.page = await this.browser.newPage();

      // Grant permissions
      await this.page.evaluateOnNewDocument(() => {
        Object.defineProperty(navigator, "mediaDevices", {
          writable: true,
          value: {
            getUserMedia: () =>
              Promise.resolve({
                getTracks: () => [],
                getVideoTracks: () => [],
                getAudioTracks: () => [],
              }),
          },
        });
      });

      await this.page.goto(joinUrl, { waitUntil: "networkidle2" });

      // Wait for and handle the join process
      await this.handleJoinProcess();

      // Start capturing audio
      await this.startAudioCapture();

      this.emit("joined", { meetingId: this.meetingId });
    } catch (error) {
      this.emit("error", { meetingId: this.meetingId, error: error.message });
      throw error;
    }
  }

  private async handleJoinProcess(): Promise<void> {
    if (!this.page) throw new Error("Page not initialized");

    // Wait for audio settings
    await this.page.waitForSelector('button[aria-label="Microphone"]', {
      timeout: 10000,
    });

    // Click microphone button
    await this.page.click('button[aria-label="Microphone"]');

    // Wait for and click join audio
    await this.page.waitForSelector('button[aria-label="Join audio"]', {
      timeout: 5000,
    });
    await this.page.click('button[aria-label="Join audio"]');

    // Wait for the meeting to load
    await this.page.waitForSelector('[data-test="userListItem"]', {
      timeout: 15000,
    });
  }

  private async startAudioCapture(): Promise<void> {
    if (!this.page) throw new Error("Page not initialized");

    // Inject audio capture script
    await this.page.evaluateOnNewDocument(() => {
      // Capture WebRTC audio streams
      const originalGetUserMedia = navigator.mediaDevices.getUserMedia;
      navigator.mediaDevices.getUserMedia = async function (constraints) {
        const stream = await originalGetUserMedia.call(this, constraints);

        if (constraints?.audio) {
          // Create audio context for processing
          const audioContext = new AudioContext();
          const source = audioContext.createMediaStreamSource(stream);
          const processor = audioContext.createScriptProcessor(4096, 1, 1);

          processor.onaudioprocess = (event) => {
            const audioData = event.inputBuffer.getChannelData(0);
            // Send audio data to transcription service
            window.postMessage(
              {
                type: "AUDIO_DATA",
                data: Array.from(audioData),
                timestamp: Date.now(),
              },
              "*"
            );
          };

          source.connect(processor);
          processor.connect(audioContext.destination);
        }

        return stream;
      };
    });

    // Listen for audio data messages
    await this.page.evaluateOnNewDocument(() => {
      window.addEventListener("message", (event) => {
        if (event.data.type === "AUDIO_DATA") {
          // Process audio data for transcription
          console.log("Audio data received:", event.data.data.length);
        }
      });
    });

    this.isRecording = true;
    this.emit("recording-started", { meetingId: this.meetingId });
  }

  async getParticipants(): Promise<any[]> {
    if (!this.page) return [];

    return await this.page.evaluate(() => {
      const participants = [];
      const userElements = document.querySelectorAll(
        '[data-test="userListItem"]'
      );

      userElements.forEach((element) => {
        const nameElement = element.querySelector('[data-test="userName"]');
        const roleElement = element.querySelector('[data-test="userRole"]');

        if (nameElement) {
          participants.push({
            name: nameElement.textContent?.trim(),
            role: roleElement?.textContent?.trim() || "VIEWER",
            isMuted:
              element.querySelector('[data-test="muteIndicator"]') !== null,
          });
        }
      });

      return participants;
    });
  }

  async disconnect(): Promise<void> {
    this.isRecording = false;

    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.page = null;
    }

    this.emit("disconnected", { meetingId: this.meetingId });
  }

  getStatus(): BotStatus {
    return {
      meetingId: this.meetingId,
      isConnected: this.browser !== null,
      isTranscribing: this.isRecording,
      lastActivity: new Date(),
    };
  }
}

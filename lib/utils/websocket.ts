import { Server as HttpServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import { TranscriptionEntry } from "@/types";

export class WebSocketManager {
  private io: SocketIOServer;

  constructor(server: HttpServer) {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"],
      },
    });

    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.io.on("connection", (socket) => {
      console.log("Client connected:", socket.id);

      socket.on("join-meeting", (meetingId: string) => {
        socket.join(`meeting-${meetingId}`);
        console.log(`Socket ${socket.id} joined meeting ${meetingId}`);
      });

      socket.on("leave-meeting", (meetingId: string) => {
        socket.leave(`meeting-${meetingId}`);
        console.log(`Socket ${socket.id} left meeting ${meetingId}`);
      });

      socket.on("disconnect", () => {
        console.log("Client disconnected:", socket.id);
      });
    });
  }

  broadcastTranscription(
    meetingId: string,
    transcription: TranscriptionEntry
  ): void {
    this.io.to(`meeting-${meetingId}`).emit("new-transcription", transcription);
  }

  broadcastBotStatus(meetingId: string, status: any): void {
    this.io.to(`meeting-${meetingId}`).emit("bot-status", status);
  }

  broadcastParticipantUpdate(meetingId: string, participants: any[]): void {
    this.io
      .to(`meeting-${meetingId}`)
      .emit("participants-updated", participants);
  }
}

# BigBlueButton Transcription Bot

A comprehensive transcription bot for BigBlueButton meetings, similar to Fireflies.ai, built with Next.js and TypeScript.

## Features

- 🤖 **Automated Bot Joining**: Automatically joins BBB meetings
- 🎙️ **Real-time Transcription**: Live speech-to-text using OpenAI Whisper or Google Speech-to-Text
- 👥 **Speaker Identification**: Identifies and tracks different speakers
- 💾 **Database Storage**: Stores all transcriptions with timestamps and metadata
- 📊 **Dashboard Interface**: Manage meetings and monitor bot status
- 📤 **Export Functionality**: Export transcriptions in various formats
- 🔄 **Real-time Updates**: WebSocket-based live updates
- 🎯 **TypeScript Support**: Full type safety throughout the application

## Setup Instructions

1. **Clone and Install**:

   ```bash
   git clone <your-repo>
   cd bbb-transcription-bot
   npm install
   ```

2. **Environment Configuration**:

   ```bash
   cp .env.example .env.local
   # Edit .env.local with your configurations
   ```

3. **Database Setup**:

   ```bash
   npx prisma generate
   npx prisma db push
   ```

4. **Run Development Server**:
   ```bash
   npm run dev
   ```

## Environment Variables

- `BBB_SERVER_URL`: Your BigBlueButton server URL
- `BBB_SECRET`: Your BBB server secret key
- `OPENAI_API_KEY`: OpenAI API key for Whisper transcription
- `GOOGLE_CLOUD_KEY_FILE`: Path to Google Cloud service account key (alternative to OpenAI)
- `DATABASE_URL`: Database connection string

## Usage

1. **Create Meeting**: Use the web interface to create a new meeting
2. **Start Bot**: Click "Start Bot" to have the bot join the meeting
3. **View Transcription**: Real-time transcriptions appear in the dashboard
4. **Export**: Export transcriptions to text files
5. **Manage**: Stop/start bots and monitor their status

## Architecture

- **Frontend**: Next.js 14 with TypeScript and Tailwind CSS
- **Backend**: Next.js API routes
- **Database**: Prisma with SQLite (configurable)
- **Bot Engine**: Puppeteer for browser automation
- **Transcription**: OpenAI Whisper or Google Cloud Speech-to-Text
- **Real-time**: Socket.IO for live updates

## Production Deployment

1. Set up production database (PostgreSQL recommended)
2. Configure environment variables
3. Deploy to Vercel, AWS, or your preferred platform
4. Ensure BBB server is accessible from your deployment

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

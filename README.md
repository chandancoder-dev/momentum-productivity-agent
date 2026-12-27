# Momentum — Your Personal Productivity Agent

Momentum turns a learning or productivity goal into a structured plan with manageable tasks. It supports English and Kannada planning, saved plans, task management, speech input, and spoken plan playback.

## Features

- Sarvam 105B generates validated productivity plans.
- Native Kannada, English, and supported romanized Kannada input is used to select response language.
- Saaras V4 transcribes uploaded microphone recordings and returns language metadata.
- Bulbul V4 Flash generates MP3 speech with configured English and Kannada speakers. Long plans are split into requests of at most 2,500 Unicode characters and played sequentially.
- Goals, plans, and tasks are stored in MongoDB through Mongoose.
- Goal, task, and saved-plan APIs support retrieval and their implemented create, update, completion, and delete operations.
- The dashboard reports API and database connectivity separately.

## Stack and architecture

- **Frontend:** React 19, Vite, Tailwind CSS
- **Backend:** Node.js, Express 5, Mongoose
- **AI and speech:** Sarvam 105B, Saaras V4, Bulbul V4 Flash
- **Database:** MongoDB

The frontend is under `client/`. API calls are in `client/src/services/`; agent and dashboard UI are under `client/src/features/`. The Express backend is under `server/src/`, organized into routes, controllers, services, models, middleware, configuration, and utilities. The browser calls the Express API; Sarvam credentials are read only by the backend.

## Local setup

Use a current Node.js release with npm. Install dependencies in both workspaces:

```sh
npm install --prefix server
npm install --prefix client
```

Copy `server/.env.example` to `server/.env` and set a valid MongoDB URI and Sarvam API key locally. Keep the `.env` file private. The checked-in `client/.env.example` has the API base URL template; the frontend does not need Sarvam credentials.

Start the backend and frontend in separate terminals:

```sh
npm run dev --prefix server
npm run dev --prefix client
```

The default local backend is `http://localhost:5000`; Vite serves the client on its development port and proxies `/api` to the backend when `VITE_API_BASE_URL` is empty. For a direct API host, set `VITE_API_BASE_URL` in the client environment.

## Environment variables

Server variables are documented by `server/.env.example`:

- `PORT`: Express port (default 5000).
- `NODE_ENV`: runtime mode.
- `CLIENT_ORIGIN`: allowed frontend origin or comma-separated origins.
- `MONGODB_URI`: MongoDB connection string; required for database operations.
- `SARVAM_API_KEY`: server-side credential used by Sarvam integrations.
- `SARVAM_MODEL_ID`: planning model (default `sarvam-105b`).
- `SARVAM_STT_MODEL_ID`: transcription model (default `saaras:v4`).
- `SARVAM_TIMEOUT_MS`: planning and transcription request timeout.
- `SARVAM_TTS_EN_SPEAKER`, `SARVAM_TTS_KN_SPEAKER`: configured Bulbul speakers.
- `VITE_API_BASE_URL`: frontend API base URL in `client/.env.example`; this is a public server URL, never a place for credentials.

Do not add API keys or database credentials to frontend variables, source files, or Git.

## API overview

- `GET /api/health` — API status and MongoDB connection state.
- `/api/goals` — list and create goals; retrieve, update, or safely delete a goal.
- `/api/tasks` — list and create tasks; retrieve, update, complete, or delete a task.
- `/api/plans` — list saved plans; retrieve a plan with associated goal/tasks or delete it.
- `POST /api/agent/plan` — request a productivity plan or receive an unsupported-intent response.
- `POST /api/agent/transcribe` — multipart audio transcription; the file field is `audio`.
- `POST /api/agent/tts` — JSON text and language code; returns MP3 bytes. Each request is limited to 2,500 Unicode characters.

## Checks

```sh
npm test --prefix client
npm run build --prefix client
npm test --prefix server
```

The tests use Node's built-in test runner and do not require additional test dependencies. To opt into the MongoDB integration test, set `RUN_MONGODB_INTEGRATION_TESTS=1` in the server environment before running `npm test --prefix server`; it uses temporary records and cleans up only those exact IDs. Live Sarvam, browser microphone, and audio playback checks require the corresponding configuration and devices.

## Demo checklist

- Enter a clear productivity goal and generate a plan.
- Try English, Kannada script, and a clearly romanized Kannada request.
- Use microphone transcription and review/edit the transcript before sending.
- Open a saved plan and review its tasks; create, update, complete, and delete a task.
- Try plan audio in English and Kannada, then pause, resume, stop, and replay it.
- Use a long plan to confirm sequential speech playback.
- Confirm the header distinguishes API connectivity from MongoDB status.
- Try an external tutorial/link request and confirm Momentum does not generate an unrelated plan.

# Momentum — Your Personal Productivity Agent

Momentum helps turn goals into realistic daily actions. People often know what they want to achieve but feel overwhelmed deciding where to begin or how to stay consistent. Momentum combines AI planning, task management, and multilingual voice interaction to guide that journey:

**From intention → to an actionable plan → to consistent execution.**

Momentum is being built as a personal productivity planner and companion, not just a chatbot or a static task list.

*Screenshots and a demo recording will be added after the final UI capture.*

> 🚧 **Currently under development** — Momentum is being actively developed for the Sarvam Year-End Hackathon 2026. This README describes functionality implemented and verified so far; further improvements are in progress. The project is not presented as a fully launched or production-ready service.

## The problem and the approach

Large goals can be difficult to break into manageable steps. Without a clear next action, it is easy to procrastinate or lose consistency. Traditional task managers generally expect people to create that plan themselves.

Momentum accepts a goal through text or voice and uses Sarvam 105B to produce a structured productivity plan with daily tasks, priorities, estimated time, and next steps. Users can save plans, manage the associated goals and tasks, and listen to generated guidance. English and Kannada support makes planning and voice interaction more accessible.

## Implemented features

- Structured AI-generated productivity plans with daily tasks and next actions.
- English and Kannada plan generation; native Kannada and supported romanized Kannada detection. Ambiguous typed language can require an explicit choice.
- Microphone input transcribed through Saaras V4; the transcript can be edited before sending.
- Bulbul V4 Flash speech output with configured English and Kannada voices.
- Explicit Listen, Pause, Resume, Stop, and Replay controls; audio does not autoplay.
- Long-plan speech split into sequential chunks of at most 2,500 Unicode characters per Sarvam request.
- MongoDB persistence and retrieval for Goals, Plans, and Tasks.
- Goal and task management, including task creation, editing, completion, and deletion; saved plans can be retrieved and deleted.
- Goal deletion is blocked when a Plan or Task still references it.
- Header status distinguishes API availability from MongoDB connection status.
- A lightweight intent gate directs productivity requests to plan generation and responds to unsupported resource or general-information requests without creating an unrelated plan.

## Sarvam integrations

Sarvam is the AI platform used for Momentum's planning and voice features.

| Product | Model in this implementation | Role |
| --- | --- | --- |
| Sarvam 105B | `sarvam-105b` | Interprets a productivity goal and returns a validated structured plan. Prompts require plan fields and tasks in the selected response language. |
| Saaras | `saaras:v4` | Transcribes uploaded voice recordings and returns transcript language metadata for the agent flow. |
| Bulbul | `bulbul:v4-flash` | Converts plan text to MP3 speech. Configured English and Kannada speakers are `ishita_enhi_companion` and `chaitra_kn_conversation`. |
| Sarvam Vision through Document AI | Parse API default (`sarvam-vision-v1`) | Extracts printed and handwritten material from uploaded documents for user-reviewed document-to-plan workflows. |

The document workflow accepts PDF, PNG, JPG/JPEG, TIFF, and DOCX files, up to 100 MiB and 20 pages where page count can be determined before submission. Users choose a supported Sarvam Document AI language, select printed, handwritten, or mixed content, then review and edit extracted text before asking Sarvam 105B to create and save a plan. Original documents are held in backend memory for submission and are not saved as application records. OCR text is treated as untrusted reference material. Sarvam Voice Agents remain a separate planned Day 4 integration and are not implemented features.

The API key is kept on the backend. The frontend requests speech from Momentum's API and does not call Sarvam with a secret.

## How Momentum works

1. A user enters a goal as text or records a voice message.
2. Saaras transcribes voice input and supplies detected language metadata. The transcript remains editable in the composer.
3. The backend checks the request intent. Clear productivity requests go to Sarvam 105B; unsupported requests receive a helpful response without plan generation.
4. Sarvam 105B returns a structured plan. The backend validates it before saving the Goal, Plan, and associated Tasks in MongoDB.
5. The frontend displays the saved plan and tasks. Users can retrieve plans and manage tasks through the API.
6. When the user selects **Listen**, the frontend requests Bulbul speech with the plan's language code. Long text is chunked within the service limit and the MP3 chunks play in order.

```mermaid
flowchart LR
    User[User: text or voice] --> Client[React client]
    Client -->|Voice recording| API[Express API]
    API -->|Transcription request| Saaras[Saaras V4]
    Saaras -->|Transcript and language| API
    Client -->|Goal and language| API
    API --> Intent{Productivity request?}
    Intent -->|Yes| PlanAI[Sarvam 105B]
    Intent -->|No| Reply[Unsupported-request response]
    PlanAI --> Validate[Validate structured plan]
    Validate --> DB[(MongoDB via Mongoose)]
    DB --> Client
    Client -->|Listen: chunked text and language| API
    API --> Bulbul[Bulbul V4 Flash]
    Bulbul -->|MP3 chunk| Client
```

## Architecture and technology

The React client owns the dashboard, agent conversation, microphone capture, API requests, and sequential audio playback. The Express server validates requests, coordinates AI services, and performs MongoDB operations through Mongoose. Sarvam credentials remain on the server.

```mermaid
flowchart TB
    subgraph Browser[Browser]
        UI[React dashboard and Agent panel]
        Voice[Microphone and transcript editing]
        Audio[Chunked MP3 playback controls]
        UI --- Voice
        UI --- Audio
    end
    subgraph Backend[Node.js and Express]
        Routes[API routes]
        Controllers[Controllers and validation]
        Services[Goal, Task, Plan and Sarvam services]
        Routes --> Controllers --> Services
    end
    subgraph External[Connected services]
        Sarvam[105B, Saaras V4, Bulbul V4 Flash]
        Mongo[(MongoDB)]
    end
    UI <-->|JSON and MP3| Routes
    Services <--> Sarvam
    Services <--> Mongo
```

| Area | Technologies |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS 4 |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose 9 |
| AI and speech | Sarvam 105B, Sarvam Vision Document AI, Saaras V4, Bulbul V4 Flash |
| Development | npm, Git, GitHub, Node's built-in test runner |

## Repository structure

```text
momentum-productivity-agent/
├── .gitignore
├── README.md
├── client/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── components/          # Shared status, icon, and illustration components
│       ├── features/
│       │   ├── agent/            # Agent panel, messages, plan card, prompts
│       │   ├── dashboard/        # Dashboard cards and task UI
│       │   └── workspace/data/   # Static workspace presentation data
│       ├── hooks/                # Health, voice, focus timer, and plan audio
│       ├── layouts/              # Dashboard shell and navigation
│       ├── pages/                # Dashboard page
│       ├── services/             # Backend API and voice upload clients
│       ├── styles/               # Tailwind and global styles
│       └── utils/                # Duration, language, health, and TTS helpers/tests
├── server/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── config/               # Environment configuration
│       ├── controllers/          # HTTP request handlers
│       ├── db/                   # MongoDB connection and shutdown
│       ├── middleware/           # Upload and API error handling
│       ├── models/               # Goal, Plan, and Task Mongoose models
│       ├── routes/               # Health, agent, goal, plan, and task routes
│       ├── services/             # Persistence and Sarvam service integrations
│       ├── utils/                # Validation and language/intent helpers
│       └── server.js             # Startup and graceful shutdown
```

## Run locally

### Prerequisites

- Node.js **20.19 or later** and npm (the installed Mongoose version requires Node.js 20.19+).
- A MongoDB deployment, such as MongoDB Atlas, with a database user and network access configured for the backend.
- A Sarvam API key with access to the models used by the project.

### Install

```sh
git clone https://github.com/chandancoder-dev/momentum-productivity-agent.git
cd momentum-productivity-agent
npm install --prefix server
npm install --prefix client
```

Copy `server/.env.example` to `server/.env`, then set a private MongoDB connection string and Sarvam API key. Keep actual `.env` files out of Git. The root `.gitignore` excludes `.env` files while allowing the example templates. The checked-in `client/.env.example` contains the local API base URL; the frontend must never contain Sarvam or MongoDB credentials.

Run these commands in separate terminals:

```sh
npm run dev --prefix server
npm run dev --prefix client
```

The backend defaults to port `5000`. Vite runs on its development port and proxies `/api` to `http://localhost:5000` when `VITE_API_BASE_URL` is empty. The example client environment points directly to the local backend. For a different backend host, set `VITE_API_BASE_URL` to that public API base URL.

### Environment variables

Use the names in the checked-in templates; put real values only in ignored local environment files.

| Variable | Used by | Description |
| --- | --- | --- |
| `PORT` | Server | Express port; defaults to `5000`. |
| `NODE_ENV` | Server | Runtime mode; defaults to development. |
| `CLIENT_ORIGIN` | Server | Allowed frontend origin or comma-separated origins. |
| `MONGODB_URI` | Server | MongoDB connection string; required for database operations. |
| `SARVAM_API_KEY` | Server | Private Sarvam credential shared by planning and speech services. |
| `SARVAM_MODEL_ID` | Server | Planning model; defaults to `sarvam-105b`. |
| `SARVAM_STT_MODEL_ID` | Server | Speech-to-text model; defaults to `saaras:v4`. |
| `SARVAM_TIMEOUT_MS` | Server | Configured planning and transcription request timeout. |
| `SARVAM_TTS_EN_SPEAKER` | Server | Bulbul English speaker; defaults to `ishita_enhi_companion`. |
| `SARVAM_TTS_KN_SPEAKER` | Server | Bulbul Kannada speaker; defaults to `chaitra_kn_conversation`. |
| `VITE_API_BASE_URL` | Client | Momentum API base URL; not a credential. |

## API overview

All routes are mounted under `/api`.

| Group | Method and endpoint | Purpose |
| --- | --- | --- |
| Health | `GET /api/health` | Returns API status and database state (`connected`, `disconnected`, or `configuration_required`). |
| Agent | `POST /api/agent/plan` | Classifies a request and generates/persists a productivity plan when supported. |
| Voice transcription | `POST /api/agent/transcribe` | Accepts multipart audio in the `audio` field and returns transcript/language metadata. |
| Text to speech | `POST /api/agent/tts` | Accepts `text` and `languageCode`; returns MP3 bytes. Each request is limited to 2,500 Unicode characters. |
| Document parse | `POST /api/documents/parse` | Accepts multipart `file`, `language`, and `contentType`; returns an asynchronous job ID. |
| Document parse | `GET /api/documents/parse/:jobId` | Returns parse status/progress or extracted text; partial results include a warning. |
| Plans | `GET /api/plans` | Lists saved plans, newest first. |
| Plans | `GET /api/plans/:id` | Retrieves a plan with its associated Goal and Tasks. |
| Plans | `DELETE /api/plans/:id` | Deletes a saved plan and its associated tasks; removes its Goal when no other Plan references it. |
| Goals | `GET /api/goals` · `POST /api/goals` | Lists or creates goals. |
| Goals | `GET /api/goals/:id` · `PATCH /api/goals/:id` · `DELETE /api/goals/:id` | Retrieves, updates, or deletes a goal. Deletion is rejected while a Plan or Task references it. |
| Tasks | `GET /api/tasks` · `POST /api/tasks` | Lists or creates tasks. Listing supports `associatedGoal` and `status` filters. |
| Tasks | `GET /api/tasks/:id` · `PATCH /api/tasks/:id` | Retrieves or updates a task. |
| Tasks | `PATCH /api/tasks/:id/complete` · `DELETE /api/tasks/:id` | Completes or deletes a task. |

## Tests and verification

Run the checked-in test suites and frontend production build:

```sh
npm test --prefix client
npm run build --prefix client
npm test --prefix server
```

The regular suites use Node's built-in test runner. The MongoDB goal-deletion integration test is opt-in because it creates temporary database records. Set `RUN_MONGODB_INTEGRATION_TESTS=1` before running the server suite to enable it. On PowerShell:

```powershell
$env:RUN_MONGODB_INTEGRATION_TESTS = "1"
npm test --prefix server
Remove-Item Env:\RUN_MONGODB_INTEGRATION_TESTS
```

Recent local verification: frontend tests **4 passed**; frontend production build **passed**; default backend tests **7 passed** with the live database test skipped; the opt-in MongoDB integration suite **8 passed** against the configured database; backend syntax checks passed for **34 JavaScript files**; `git diff --check` passed. Long-plan chunk tests cover short text, sentence-boundary splitting, the 2,500-code-point cap, and unbroken Kannada Unicode text. These automated checks do not substitute for a manual browser, microphone, or real Sarvam audio audition.

## What's Next?

Momentum is still evolving. Planned improvements may include more personalized productivity guidance, better learning and project resource recommendations, additional language and voice experience improvements, and deployment and final user-experience polish. These are future work, not claims of completed functionality.

## Acknowledgements

Thanks to Sarvam AI for the models and APIs used for productivity planning, speech-to-text, and text-to-speech. Momentum is being developed for the Sarvam Year-End Hackathon 2026; this project does not imply official endorsement or partnership.

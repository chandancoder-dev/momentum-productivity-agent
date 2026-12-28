# Momentum — Your Personal Productivity Agent

Momentum helps turn goals into realistic daily actions. People often know what they want to achieve but feel overwhelmed deciding where to begin or how to stay consistent. Momentum combines AI planning, task management, and multilingual voice interaction to guide that journey:

**From intention → to an actionable plan → to consistent execution.**

Momentum is being built as a personal productivity planner and companion, not just a chatbot or a static task list. Users can also turn uploaded study material into reviewed, actionable learning plans.

*Screenshots and a demo recording will be added after the final UI capture.*

> 🚧 **Currently under development** — Momentum is being actively developed for the Sarvam Year-End Hackathon 2026. The latest milestone adds a Sarvam Document AI workflow that extracts uploaded study material, lets users review it, and sends it to the existing Sarvam 105B planner. Further improvements are in progress; this is not presented as a fully launched or production-ready service.

## The problem and the approach

Large goals can be difficult to break into manageable steps. Without a clear next action, it is easy to procrastinate or lose consistency. Traditional task managers generally expect people to create that plan themselves.

Momentum accepts a goal through text or voice and uses Sarvam 105B to produce a structured productivity plan with daily tasks, priorities, estimated time, and next steps. Users can also upload notes or study documents, review the extracted content, and turn it into a plan. Plans are saved with their goals and tasks; Bulbul can read plans aloud where a speaker is configured.

## Implemented features

- Structured AI-generated productivity plans with daily tasks and next actions.
- Sarvam Document AI extraction for PDF, PNG, JPG/JPEG, TIFF, and DOCX study material, with an editable extracted-content review before plan generation.
- Separate language selection for 23 document-extraction languages and 11 plan-output languages.
- Document-to-plan preferences for goal, plan duration in days, available hours per day, and output language. Study time supports 0.5-hour increments from 0.5 to 24 hours and is converted to minutes for the existing planner API.
- English and Kannada plan generation in the regular Agent flow; native Kannada and supported romanized Kannada detection. The document-to-plan flow also supports the 11 output languages listed below.
- Microphone input transcribed through Saaras V4; the transcript can be edited before sending.
- Real-time speech-to-speech conversations with a deployed Sarvam Voice Agent, including language selection, live transcripts, microphone mute, and session cleanup.
- Bulbul V4 Flash speech output with configured English and Kannada voices. Other supported plan languages remain available as text until a speaker is configured in Momentum.
- Explicit Listen, Pause, Resume, Stop, and Replay controls; audio does not autoplay.
- Long-plan speech split into sequential chunks of at most 2,500 Unicode characters per Sarvam request.
- A responsive document modal with independently scrollable content, sticky actions, a resizable text preview, and page-scroll locking while open.
- MongoDB persistence and retrieval for Goals, Plans, and Tasks.
- Goal and task management, including task creation, editing, completion, and deletion; saved plans can be retrieved and deleted.
- Goal deletion is blocked when a Plan or Task still references it.
- Header status distinguishes API availability from MongoDB connection status.
- A lightweight intent gate directs productivity requests to plan generation and responds to unsupported resource or general-information requests without creating an unrelated plan.

## Sarvam integrations

Sarvam powers Momentum's planning, speech, document-understanding, and live voice features.

| Product | Model in this implementation | Role |
| --- | --- | --- |
| Sarvam 105B | `sarvam-105b` | Interprets a productivity goal and returns a validated structured plan. Prompts require plan fields and tasks in the selected response language. |
| Saaras | `saaras:v4` | Transcribes uploaded voice recordings and returns transcript language metadata for the agent flow. |
| Bulbul | `bulbul:v4-flash` | Converts plan text to MP3 speech. Configured English and Kannada speakers are `ishita_enhi_companion` and `chaitra_kn_conversation`. |
| Sarvam Vision through Document AI Parse | `sarvam-vision-v1` (Parse API default) | Sarvam Vision is the document-understanding model; Document AI Parse is the asynchronous API workflow Momentum uses to extract text and reading order from uploaded material. |
| Sarvam Voice Agents (Samvaad) | Deployed Voice Agent app | Provides live speech-to-speech sessions through Sarvam's browser SDK. The agent's prompt, greeting, enabled languages, and voices are configured in Sarvam. |

The document workflow accepts PDF, PNG, JPG/JPEG, TIFF, and DOCX files, up to 100 MiB and 20 pages where page count can be determined before submission. Users select a document language and printed, handwritten, or mixed content type, then review and edit extracted text before asking Sarvam 105B to create and save a plan. Original files are held in backend memory for submission and are not saved as Momentum application records. Extracted OCR is treated as untrusted reference material.

Sarvam API keys stay on the backend. For live voice, the backend uses the dedicated `SARVAM_VOICE_AGENT_API_KEY` to request short-lived signed session URLs and returns only the URL and session reference to the browser. The browser SDK connects to Sarvam over a secure WebSocket; it never receives either API key. Live voice conversations are not saved as Momentum plans. Sarvam supports API tools/webhooks, but this integration does not configure plan-creation tools; Momentum currently has no user-bound identity/ownership model for safely authorizing plan writes from a live session.

### Configure live voice

Create and deploy a Sarvam Voice Agent app, configure its personality and greeting, enable the languages and voices available to that agent, and set `SARVAM_VOICE_AGENT_API_KEY`, `SARVAM_VOICE_AGENT_ORG_ID`, `SARVAM_VOICE_AGENT_WORKSPACE_ID`, and `SARVAM_VOICE_AGENT_APP_ID` in the server's ignored `server/.env`. The three app identifiers are returned to the browser, but neither API key is. The Live Voice tab displays an actionable configuration error if the dedicated key or any identifier is missing.

The starting-language selector reflects the browser SDK's currently supported list: English, Kannada, Hindi, Bengali, Gujarati, Marathi, Tamil, Telugu, Malayalam, Punjabi, and Odia. The agent must also be configured for the selected language. Voice selection is controlled by the deployed Sarvam agent, not by Momentum's Bulbul speaker settings; do not assume that a Bulbul voice is enabled for Voice Agents without checking the Sarvam app configuration.

### Document extraction languages

Sarvam Document AI accepts these 23 BCP-47 language codes:

| Language | Code | Language | Code | Language | Code |
| --- | --- | --- | --- | --- | --- |
| English | `en-IN` | Hindi | `hi-IN` | Bengali | `bn-IN` |
| Tamil | `ta-IN` | Telugu | `te-IN` | Marathi | `mr-IN` |
| Gujarati | `gu-IN` | Kannada | `kn-IN` | Malayalam | `ml-IN` |
| Odia | `od-IN` | Punjabi | `pa-IN` | Assamese | `as-IN` |
| Bodo | `brx-IN` | Dogri | `doi-IN` | Kashmiri | `ks-IN` |
| Konkani | `kok-IN` | Maithili | `mai-IN` | Manipuri | `mni-IN` |
| Nepali | `ne-IN` | Sanskrit | `sa-IN` | Santali | `sat-IN` |
| Sindhi | `sd-IN` | Urdu | `ur-IN` |  |  |

### Plan output languages

The Document-to-Plan selector supports the 11 languages supported by Sarvam 105B and Bulbul V4 Flash: English (`en-IN`), Hindi (`hi-IN`), Bengali (`bn-IN`), Gujarati (`gu-IN`), Marathi (`mr-IN`), Tamil (`ta-IN`), Telugu (`te-IN`), Kannada (`kn-IN`), Malayalam (`ml-IN`), Punjabi (`pa-IN`), and Odia (`od-IN`). Momentum currently configures Bulbul speakers only for English (`ishita_enhi_companion`) and Kannada (`chaitra_kn_conversation`). Plans in the other output languages can be viewed and managed, but audio playback reports that no speaker is configured.

## How Momentum works

1. A user enters a goal as text or records a voice message. Saaras transcribes voice input and supplies detected language metadata; the transcript stays editable in the composer.
2. For study material, the user opens **Create plan from notes**, uploads a supported document, and chooses its language and content type.
3. Sarvam Document AI Parse processes the upload using Sarvam Vision. Momentum returns the extracted text for the user to review and edit.
4. The user enters a goal, duration in days, available hours per day, and plan output language. The client converts hours to minutes for the existing planner request.
5. Sarvam 105B returns a structured plan. The backend validates it before saving the Goal, Plan, and associated Tasks in MongoDB.
6. The frontend displays the saved plan and tasks. Users can retrieve plans and manage tasks through the existing API.
7. When the user selects **Listen**, the frontend requests Bulbul speech with the saved plan language. Long text is chunked within the service limit and MP3 chunks play in order; playback is available for configured English and Kannada speakers.

```mermaid
flowchart LR
    User[User: text or voice] --> Client[React client]
    Client -->|Voice recording| API[Express API]
    API -->|Transcription request| Saaras[Saaras V4]
    Saaras -->|Transcript and language| API
    Client -->|Goal and language| API
    Client -->|Document file + language + content type| DocumentsAPI[Documents API]
    DocumentsAPI -->|Asynchronous Parse job| DocumentAI[Sarvam Document AI Parse]
    DocumentAI -->|Status and results| DocumentsAPI
    DocumentsAPI -->|Extracted text| Client
    Client -->|Review and edit extracted text| DocReview[Document preview]
    DocReview -->|Reviewed text + planning preferences| API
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

## Create a plan from notes

1. In the Agent panel, select **Create plan from notes** and upload a PDF, PNG, JPG/JPEG, TIFF, or DOCX file.
2. Choose the document language and whether its content is printed, handwritten, or mixed, then select **Extract Notes**.
3. Review and edit the extracted text. OCR can misread unclear handwriting, so correct the preview before continuing.
4. Enter the goal, plan duration, hours available per day, and desired plan language. Hours are sent to the existing planner as minutes (for example, 2.5 hours becomes 150 minutes).
5. Select **Generate Plan from Notes**. The saved plan and tasks appear in Saved Plans and the task dashboard. Use **Listen** when the plan language has a configured Bulbul speaker.

## Architecture and technology

The React client owns the dashboard, agent conversation, microphone capture, live voice SDK session, document upload and review, API requests, and sequential audio playback. Express validates requests and coordinates Sarvam Document AI, Sarvam 105B, Saaras, and Bulbul services; it also proxies Voice Agents session URL requests without exposing the API key. Mongoose handles MongoDB operations.

```mermaid
flowchart TB
    subgraph Browser[Browser]
        UI[React dashboard and Agent panel]
        Voice[Microphone and transcript editing]
        LiveVoice[Live speech and transcript]
        Audio[Chunked MP3 playback controls]
        UI --- Voice
        UI --- LiveVoice
        UI --- Audio
    end
    subgraph Backend[Node.js and Express]
        Routes[API routes]
        Controllers[Controllers and validation]
        Services[Goal, Task, Plan and Sarvam services]
        DocumentService[Document AI service]
        Routes --> Controllers --> Services
        Routes --> Controllers --> DocumentService
    end
    subgraph External[Connected services]
        Sarvam[105B, Saaras V4, Bulbul V4 Flash, Vision]
        VoiceAgent[Sarvam Voice Agents]
        Mongo[(MongoDB)]
    end
    UI <-->|JSON and MP3| Routes
    LiveVoice -->|Signed URL request| Routes
    LiveVoice <-->|Secure live audio WebSocket| VoiceAgent
    Routes -->|Server-side API key| VoiceAgent
    Services <--> Sarvam
    DocumentService <--> Sarvam
    Services <--> Mongo
```

| Area | Technologies |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS 4 |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose 9 |
| AI and speech | Sarvam 105B, Sarvam Vision Document AI, Saaras V4, Bulbul V4 Flash, Sarvam Voice Agents browser SDK |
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
│       ├── services/             # Backend API, voice, and document parsing clients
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
│       ├── routes/               # Health, agent, document, goal, plan, and task routes
│       ├── services/             # Persistence and Sarvam service integrations
│       ├── utils/                # Validation and language/intent helpers
│       └── server.js             # Startup and graceful shutdown
```

## Run locally

### Prerequisites

- Node.js **20.19 or later** and npm (the installed Mongoose version requires Node.js 20.19+).
- A MongoDB deployment, such as MongoDB Atlas, with a database user and network access configured for the backend.
- A Sarvam API key with access to the models used by the project.
- A deployed Sarvam Voice Agent app and its server-side API key and organization/workspace/app identifiers to use live voice.

### Install

```sh
git clone https://github.com/chandancoder-dev/momentum-productivity-agent.git
cd momentum-productivity-agent
npm install --prefix server
npm install --prefix client
```

Copy `server/.env.example` to `server/.env`, then set a private MongoDB connection string and the credentials for the Sarvam services you use. Live voice requires the deployed Voice Agent identifiers and separate Voice Agents API key described above. Keep actual `.env` files out of Git. The root `.gitignore` excludes `.env` files while allowing the example templates. The checked-in `client/.env.example` contains the local API base URL; the frontend must never contain Sarvam or MongoDB credentials.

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
| `SARVAM_API_KEY` | Server | Private Sarvam credential for planning, speech, and Document AI. |
| `SARVAM_MODEL_ID` | Server | Planning model; defaults to `sarvam-105b`. |
| `SARVAM_STT_MODEL_ID` | Server | Speech-to-text model; defaults to `saaras:v4`. |
| `SARVAM_TIMEOUT_MS` | Server | Configured planning and transcription request timeout. |
| `SARVAM_TTS_EN_SPEAKER` | Server | Bulbul English speaker; defaults to `ishita_enhi_companion`. |
| `SARVAM_TTS_KN_SPEAKER` | Server | Bulbul Kannada speaker; defaults to `chaitra_kn_conversation`. |
| `SARVAM_VOICE_AGENT_API_KEY` | Server | Dedicated private Voice Agents key used only by the backend proxy. |
| `SARVAM_VOICE_AGENT_ORG_ID` | Server | Organization identifier for the configured deployed Voice Agent app. |
| `SARVAM_VOICE_AGENT_WORKSPACE_ID` | Server | Workspace identifier for the configured deployed Voice Agent app. |
| `SARVAM_VOICE_AGENT_APP_ID` | Server | Deployed Voice Agent app identifier. |
| `VITE_API_BASE_URL` | Client | Momentum API base URL; not a credential. |

## API overview

All routes are mounted under `/api`.

| Group | Method and endpoint | Purpose |
| --- | --- | --- |
| Health | `GET /api/health` | Returns API status and database state (`connected`, `disconnected`, or `configuration_required`). |
| Agent | `POST /api/agent/plan` | Classifies a request and generates/persists a productivity plan when supported. |
| Voice transcription | `POST /api/agent/transcribe` | Accepts multipart audio in the `audio` field and returns transcript/language metadata. |
| Text to speech | `POST /api/agent/tts` | Accepts `text` and `languageCode`; returns MP3 bytes. Each request is limited to 2,500 Unicode characters. |
| Live voice | `GET /api/agent/voice/config` | Returns the configured public organization, workspace, and app identifiers, or a not-configured response. |
| Live voice | `GET /api/agent/voice/orgs/:orgId/workspaces/:workspaceId/apps/:appId/url?interaction_type=call` | Server-side request for a short-lived signed Sarvam session URL, limited to 10 attempts per client IP per minute. |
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

Check backend syntax and whitespace as well:

```powershell
Get-ChildItem server/src -Recurse -Filter '*.js' | ForEach-Object { node --check $_.FullName }
git diff --check
```

The regular suites use Node's built-in test runner. The MongoDB goal-deletion integration test is opt-in because it creates temporary database records. Set `RUN_MONGODB_INTEGRATION_TESTS=1` before running the server suite to enable it. On PowerShell:

```powershell
$env:RUN_MONGODB_INTEGRATION_TESTS = "1"
npm test --prefix server
Remove-Item Env:\RUN_MONGODB_INTEGRATION_TESTS
```

Latest automated verification: frontend tests **21 passed**; backend tests **24 passed and 1 skipped**; frontend production build **passed**; server JavaScript syntax checks and `git diff --check` **passed**. Frontend tests include document upload/status, plan-length follow-up continuity, Voice Agents configuration/error handling, and signed-URL log filtering. Backend tests include preserved-goal intent classification, the signed-session proxy, and per-IP rate limiting. The skipped backend test is the opt-in live MongoDB goal-deletion integration test.

A genuine one-page Sarvam Document AI smoke test during integration returned HTTP 201, reached `completed`, and returned results with HTTP 200. This is separate from the automated mocked tests. No genuine live Voice Agents session was verified because it requires a deployed Samvaad app and valid server-side configuration. The automated test suite does not render the React panels or replace manual browser, microphone, and audio checks.

## What's Next?

Momentum is still evolving. Live voice plan creation through Sarvam API tools/webhooks is not configured; other planned improvements may include more personalized productivity guidance, better learning and project resource recommendations, additional language and voice experience improvements, and deployment and final user-experience polish. These are future work, not claims of completed functionality.

## Acknowledgements

Thanks to Sarvam AI for the models and APIs used for productivity planning, document understanding, speech-to-text, text-to-speech, and Voice Agents. Momentum is being developed for the Sarvam Year-End Hackathon 2026; this project does not imply official endorsement or partnership.

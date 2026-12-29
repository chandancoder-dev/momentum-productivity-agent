# Momentum - Your Personal Productivity Agent

Momentum turns a broad goal or a set of study notes into a realistic, structured plan that users can save and execute.

**From intention -> an actionable plan -> consistent daily progress**

Built for the **Sarvam Year-End Hackathon 2026**, Momentum combines Sarvam AI planning and document understanding with speech input, text-to-speech playback, live voice conversations, MongoDB persistence, and a responsive React dashboard.

> Momentum is a hackathon project, not a production-ready SaaS service. The repository documents implementation and automated verification without claiming live credentials, a deployed demo, or external-service validation that the codebase alone cannot prove.

## Problem statement

People often know what they want to achieve but struggle to decide where to begin. Long-term goals are difficult to turn into the right next action, and a normal task list does not automatically consider constraints such as a deadline, available time, or language.

Study material creates another gap: notes may be available as PDFs or images, but converting them into a paced learning plan still requires significant manual work.

## Solution and vision

Momentum provides a productivity workspace that:

- interprets a text or voice goal with Sarvam 105B;
- asks for clarification when a duration is ambiguous;
- creates a validated plan with daily tasks, priorities, estimates, and a next action;
- extracts study material through Sarvam Document AI;
- lets users review OCR text before it becomes planning context;
- persists goals, plans, and tasks in MongoDB;
- supports speech input, plan playback, and a live Sarvam Voice Agent conversation.

The project vision is a personal agent that combines planning, execution, and reflection rather than acting only as a chatbot or static task list.

## Implemented features

- **AI productivity planning:** Sarvam 105B generates structured JSON plans for productivity goals.
- **Validated plan output:** the backend checks required fields, task counts, day numbering, priorities, durations, and requested response language.
- **Ambiguity handling:** daily-versus-total availability requests can return a clarification instead of guessing.
- **Natural-language duration extraction:** duration text can be detected from the goal in common forms.
- **English and 10 additional plan languages:** English, Hindi, Bengali, Gujarati, Marathi, Tamil, Telugu, Kannada, Malayalam, Punjabi, and Odia.
- **Native or romanized Kannada detection:** planning requests can be identified as Kannada.
- **Saved workspace:** goals, plans, and tasks are stored in MongoDB and associated for retrieval.
- **Goal and task management:** create, retrieve, update, complete, and delete tasks and goals through the API and dashboard.
- **Reference-material planning:** reviewed document text is supplied to the 105B planner as untrusted reference material.
- **Microphone transcription:** browser recording is transcribed through Sarvam Saaras V4 and remains editable before use.
- **Chunked plan playback:** Bulbul V4 Flash audio is requested in sequential chunks of at most 2,500 Unicode characters.
- **Playback controls:** Listen, pause, resume, stop, and replay behavior is implemented in the client.
- **Document-to-plan workflow:** PDF, PNG, JPG/JPEG, TIFF, and DOCX uploads can become reviewed study notes and saved plans.
- **Live voice panel:** the browser SDK connects to a deployed Sarvam Voice Agent, displays live transcripts, supports language selection and microphone mute, and cleans up sessions.
- **Service status:** the header distinguishes API availability from MongoDB connection state.
- **Intent routing:** supported productivity requests go to plan generation; resource lookup and general-information requests receive an unsupported-request response.

## Sarvam integrations

| Sarvam product | Implementation | Role in Momentum |
| --- | --- | --- |
| **Sarvam 105B** | Chat Completions V2, model configurable through `SARVAM_MODEL_ID` and defaulting to `sarvam-105b` | Generates and repair-validates structured productivity plans. |
| **Saaras** | `saaras:v4` through `/api/agent/transcribe` | Transcribes browser microphone recordings and reports detected language metadata. |
| **Bulbul** | `bulbul:v4-flash` through `/api/agent/tts` | Generates MP3 playback. English and Kannada speakers are configured by server environment variables. |
| **Sarvam Vision / Document AI Parse** | `/doc-ai/v1/job/parse`, job status, and job results | Asynchronously parses uploaded documents and extracts text in page and reading order. |
| **Voice Agents (Samvaad)** | `@sarvam/voice-agents-sdk` browser SDK plus a server-side signed-session proxy | Opens live speech sessions with a deployed Voice Agent app. |

### Sarvam 105B planning

The `/api/agent/plan` endpoint accepts a goal, optional deadline, daily or total availability, response language, and optional extracted reference material.

The backend:

1. classifies the request as a productivity plan or unsupported intent;
2. validates input and limits plans to 30 requested days;
3. sends a system instruction and user prompt to Sarvam 105B;
4. requires JSON response formatting;
5. validates and, where possible, repairs incomplete or invalid model output;
6. persists the result as a Goal, Plan, and associated Tasks.

Supported plan response languages are English, Hindi, Bengali, Gujarati, Marathi, Tamil, Telugu, Kannada, Malayalam, and Punjabi/Odia variants normalized to `*-IN` codes.

### Saaras speech-to-text

The browser records at most 30 seconds using the MediaRecorder API. It forwards the recording to the Express server as multipart field `audio`, and the server submits it to Saaras.

The transcript and detected language code are returned to the composer. The user can edit the transcript before generating a plan. Microphone permission, missing-device, busy-device, timeout, and upstream transcription errors have dedicated UI handling.

### Bulbul text-to-speech

The plan audio hook builds a readable text sequence from the plan title, summary, tasks, next action, and encouragement.

- English speaker default: `ishita_enhi_companion`
- Kannada speaker default: `chaitra_kn_conversation`
- Audio codec: MP3
- Maximum text per request: 2,500 Unicode characters
- Pace: `0.95`

Momentum does not configure a Bulbul speaker for the other nine plan-output languages. Those plans remain viewable and saved; playback returns a clear "not configured" response until server speaker settings are added.

### Sarvam Vision and Document AI

The document workflow accepts:

| Constraint | Implemented limit |
| --- | --- |
| File types | PDF, PNG, JPG/JPEG, TIFF, DOCX |
| Maximum upload size | 100 MiB |
| Maximum known page count | 20 pages |
| Document language | 23 supported BCP-47 language codes |
| Content type | `printed`, `handwritten`, or `mixed` |
| Document retention | Uploaded bytes are held in memory for processing, not persisted as application records |

Supported document languages are English, Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Odia, Punjabi, Assamese, Bodo, Dogri, Kashmiri, Konkani, Maithili, Manipuri, Nepali, Sanskrit, Santali, Sindhi, and Urdu.

The modal:

1. validates the local file;
2. submits an asynchronous Parse job with an idempotency key;
3. polls status and progress;
4. retrieves the completed result;
5. extracts text in page and reading order;
6. displays partial-result warnings when relevant;
7. lets the user edit extracted text before planning.

Extracted text is treated as untrusted reference material and is explicitly isolated from instructions sent to 105B. Original files are not stored in MongoDB.

### Sarvam Voice Agents (Samvaad)

The Live Voice panel uses `@sarvam/voice-agents-sdk` and a browser `BrowserAudioInterface` with 16 kHz input and output.

Implemented behavior includes:

- loading the server-approved organization, workspace, and app identifiers;
- selecting one of 11 starting languages;
- creating a temporary browser session identifier;
- requesting a signed session URL through Momentum's Express backend;
- opening the SDK's secure WebSocket session;
- live connected, listening, speaking, muted, and error states;
- live user and assistant transcript display;
- start, retry, mute/unmute, and end-session controls;
- session cleanup on stop, remote end, component unmount, and connection failure;
- console log filtering for signed URLs and raw SDK messages;
- per-IP rate limiting of 10 signed-session requests per 60 seconds.

The backend never exposes the dedicated Voice Agents API key to the browser. It validates the requested organization, workspace, app, and `interaction_type=call`, requires a `wss://` signed URL, and forwards only the signed URL and `reference_id` to the client. The API key is sent upstream as `X-API-Key`.

Live voice transcripts are currently displayed only in the browser session. The integration does not create plans or persist voice conversations. It does not configure Sarvam API tools or webhooks for plan creation.

Starting-language support in Momentum:

English, Kannada, Hindi, Bengali, Gujarati, Marathi, Tamil, Telugu, Malayalam, Punjabi, and Odia.

The selected language must also be enabled on the deployed Sarvam agent. Agent personality, greeting, enabled languages, and voice configuration are controlled in Sarvam, not by the Momentum Bulbul settings.

## How Momentum works

```mermaid
flowchart LR
    User[User] --> Text[Text goal]
    User --> Mic[Microphone recording]
    Text --> Client[React client]
    Mic --> STTClient[MediaRecorder]
    STTClient --> API[Express API]
    API --> Saaras[Saaras V4]
    Saaras --> Transcript[Transcript and language]
    Transcript --> Client
    Client --> PlanRequest[Goal and preferences]
    PlanRequest --> API
    API --> Intent{Supported plan intent?}
    Intent -->|No| Unsupported[Unsupported response]
    Intent -->|Yes| Planner[Sarvam 105B]
    Planner --> Validation[Schema and language validation]
    Validation --> Persistence[(MongoDB)]
    Persistence --> Dashboard[Dashboard and saved plans]
    Client -->|Listen| API
    API --> Bulbul[Bulbul V4 Flash]
    Bulbul --> MP3[MP3 chunks]
    MP3 --> Player[Sequential playback controls]
```

## Document-to-plan workflow

```mermaid
flowchart TD
    A[Open Create Plan from Notes] --> B[Select PDF, image, TIFF, or DOCX]
    B --> C[Choose document language and content type]
    C --> D[Submit multipart Parse job]
    D --> E[Sarvam Document AI Parse]
    E --> F[Poll status and results]
    F --> G[Review and edit extracted text]
    G --> H[Choose goal, 1 to 30 days, and daily hours]
    H --> I[Convert hours to minutes]
    I --> J[Send reviewed text as untrusted reference material]
    J --> K[Sarvam 105B]
    K --> L[Validate and persist Goal, Plan, and Tasks]
```

1. Open **Create Plan from Notes**.
2. Upload a supported document and choose its language and content type.
3. Wait for the asynchronous document job.
4. Review or edit all extracted text.
5. Enter a goal, duration, available study hours, and response language.
6. Generate the plan through the existing planner API.
7. Save the resulting Goal, Plan, and Tasks in MongoDB.

## Live voice workflow

```mermaid
sequenceDiagram
    participant U as User
    participant C as React client
    participant B as Express backend
    participant S as Sarvam Voice Agents

    U->>C: Open Live Voice
    C->>B: GET /api/agent/voice/config
    B-->>C: Public app identifiers
    U->>C: Choose language and start
    C->>C: Create browser session identifier
    C->>B: Request signed session URL
    B->>S: GET app-runtime URL with server-side API key
    S-->>B: Signed WSS URL and reference ID
    B-->>C: Signed URL and reference ID
    C->>S: Open Browser SDK connection
    U->>C: Speak
    S-->>C: Agent audio and transcript
    C-->>U: Live audio and transcript
    U->>C: Mute or end session
    C->>S: SDK mute or stop
```

## Architecture

```mermaid
flowchart TB
    subgraph Browser
        UI[React dashboard]
        Agent[Agent and plan cards]
        Document[Document upload and review]
        Voice[Recording and live Voice SDK]
        Player[Bulbul playback controls]
    end

    subgraph Backend
        Express[Express 5 API]
        Controllers[Request controllers]
        Services[Planning, speech, document, and voice services]
        Models[Goal, Plan, and Task models]
    end

    subgraph External
        Sarvam105B[Sarvam 105B]
        Saaras[Saaras]
        Bulbul[Bulbul]
        Vision[Document AI / Vision]
        Samvaad[Sarvam Voice Agents]
        Mongo[(MongoDB)]
    end

    UI --> Express
    Agent --> Express
    Document --> Express
    Voice -->|Signed URL request| Express
    Voice <-->|Secure WebSocket| Samvaad
    Player --> Express
    Express --> Controllers --> Services
    Services --> Models
    Services --> Sarvam105B
    Services --> Saaras
    Services --> Bulbul
    Services --> Vision
    Models --> Mongo
```

## Technology stack

| Area | Technology |
| --- | --- |
| Frontend | React 19, Vite 6, Tailwind CSS 4 |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose 9 |
| AI integrations | Sarvam 105B, Saaras V4, Bulbul V4 Flash, Document AI / Sarvam Vision, Voice Agents SDK |
| Audio | MediaRecorder, BrowserAudioInterface, Web Audio playback |
| Testing | Node.js built-in `node --test` runner |
| Package management | npm |

## Project structure

```text
momentum-productivity-agent/
├── client/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── components/
│       ├── features/
│       │   ├── agent/
│       │   ├── dashboard/
│       │   └── workspace/
│       ├── hooks/
│       ├── layouts/
│       ├── pages/
│       ├── services/
│       ├── styles/
│       └── utils/
└── server/
    ├── .env.example
    ├── package.json
    └── src/
        ├── config/
        ├── controllers/
        ├── db/
        ├── middleware/
        ├── models/
        ├── routes/
        ├── services/
        ├── utils/
        ├── app.js
        ├── server.js
        └── *.test.js
```

## Prerequisites

- Node.js 20.19 or later
- npm
- MongoDB, such as MongoDB Atlas
- A Sarvam API key for 105B, Saaras, Bulbul, and Document AI
- A deployed Sarvam Voice Agent app and its organization, workspace, app, and dedicated API key for live voice
- Browser microphone permission for speech input and live voice

## Local installation

```sh
git clone https://github.com/chandancoder-dev/momentum-productivity-agent.git
cd momentum-productivity-agent
npm install --prefix server
npm install --prefix client
```

Create local environment files from the checked-in templates:

```sh
copy server\.env.example server\.env
copy client\.env.example client\.env
```

For a Unix-like shell, use `cp server/.env.example server/.env` and `cp client/.env.example client/.env`.

Set server and client values as described below. Never commit `.env` or real credentials.

Start the backend and frontend in separate terminals:

```sh
npm run dev --prefix server
npm run dev --prefix client
```

- Express: `http://localhost:5000`
- Vite: `http://localhost:5173`
- Vite proxy: `/api` to `http://localhost:5000` when `VITE_API_BASE_URL` is empty

The server starts even if MongoDB is unavailable, but database-backed endpoints return service-unavailable responses until a connection is available.

## Environment variables

### Server

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | Express port; default `5000` |
| `NODE_ENV` | No | Runtime mode; default `development` |
| `CLIENT_ORIGIN` | No | Allowed frontend origin or comma-separated origins |
| `MONGODB_URI` | Yes for persistence | MongoDB connection string |
| `SARVAM_API_KEY` | Yes for planning and speech | Server-side key for 105B, Saaras, Bulbul, and Document AI |
| `SARVAM_MODEL_ID` | No | 105B model ID; default `sarvam-105b` |
| `SARVAM_STT_MODEL_ID` | No | Speech-to-text model; default `saaras:v4` |
| `SARVAM_TIMEOUT_MS` | No | Planning and transcription timeout; default `60000` |
| `SARVAM_TTS_EN_SPEAKER` | No | Bulbul English speaker; default `ishita_enhi_companion` |
| `SARVAM_TTS_KN_SPEAKER` | No | Bulbul Kannada speaker; default `chaitra_kn_conversation` |
| `SARVAM_VOICE_AGENT_API_KEY` | Yes for live voice | Dedicated server-side Voice Agents key |
| `SARVAM_VOICE_AGENT_ORG_ID` | Yes for live voice | Deployed app organization ID |
| `SARVAM_VOICE_AGENT_WORKSPACE_ID` | Yes for live voice | Deployed app workspace ID |
| `SARVAM_VOICE_AGENT_APP_ID` | Yes for live voice | Deployed app ID |

### Client

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | No | API base URL. Use `http://localhost:5000` for direct local access or your deployed API origin. Leave empty in development to use the Vite proxy. |

## API overview

All routes are mounted under `/api`.

| Group | Method and route | Purpose |
| --- | --- | --- |
| Health | `GET /api/health` | API status and MongoDB state |
| Agent | `POST /api/agent/plan` | Intent check and generated-plan persistence |
| Agent | `POST /api/agent/transcribe` | Multipart `audio` upload through Saaras |
| Agent | `POST /api/agent/tts` | MP3 generation for text and language |
| Live voice | `GET /api/agent/voice/config` | Public organization, workspace, and app IDs |
| Live voice | `GET /api/agent/voice/orgs/:orgId/workspaces/:workspaceId/apps/:appId/url?interaction_type=call` | Server-generated signed session URL |
| Documents | `POST /api/documents/parse` | Submit a document Parse job |
| Documents | `GET /api/documents/parse/:jobId` | Poll status or retrieve extracted text |
| Plans | `GET /api/plans` | List saved plans |
| Plans | `GET /api/plans/:id` | Retrieve a plan and associated records |
| Plans | `DELETE /api/plans/:id` | Delete a plan and related tasks |
| Goals | `GET /api/goals` | List goals |
| Goals | `POST /api/goals` | Create a goal |
| Goals | `GET /api/goals/:id` | Retrieve a goal |
| Goals | `PATCH /api/goals/:id` | Update a goal |
| Goals | `DELETE /api/goals/:id` | Delete an unreferenced goal |
| Tasks | `GET /api/tasks` | List tasks; supports `associatedGoal` and `status` filters |
| Tasks | `POST /api/tasks` | Create a task |
| Tasks | `GET /api/tasks/:id` | Retrieve a task |
| Tasks | `PATCH /api/tasks/:id` | Update a task |
| Tasks | `PATCH /api/tasks/:id/complete` | Mark a task completed |
| Tasks | `DELETE /api/tasks/:id` | Delete a task |

## Security considerations

- Real Sarvam and MongoDB credentials belong only in server environment variables.
- The browser receives no Sarvam API key or MongoDB credential.
- The dedicated Voice Agents key is used only by the server; only app identifiers, a signed URL, and reference ID return to the browser.
- Document uploads are held in memory and original files are not stored in MongoDB.
- Document reference text is escaped and explicitly identified as untrusted source material.
- CORS allows configured origins plus local development origins.
- Express uses JSON size limits and upload size limits.
- Signed Voice Agent session requests are validated and limited per client IP.
- Plan and document endpoints support idempotency keys where implemented.
- MongoDB-backed operations require an available database.
- Secrets must remain excluded through `.gitignore`; the examples contain variable names, not credentials.

## Tests and verification

Run all available suites:

```sh
npm test --prefix client
npm test --prefix server
npm run build --prefix client
```

Run JavaScript syntax checks on PowerShell:

```powershell
Get-ChildItem server/src -Recurse -Filter '*.js' | ForEach-Object { node --check $_.FullName }
git diff --check
```

The MongoDB goal-deletion integration test is opt-in:

```powershell
$env:RUN_MONGODB_INTEGRATION_TESTS = "1"
npm test --prefix server
Remove-Item Env:\RUN_MONGODB_INTEGRATION_TESTS
```

### Current automated verification

The checked-in suites currently report:

- 21 passing client tests;
- 26 passing server tests and 1 intentionally skipped opt-in MongoDB integration test;
- successful Vite production build;
- no failures in the regular test suites.

Client tests cover API paths, health/status handling, document upload and polling, plan-duration continuation, supported languages, speech splitting, Voice Agent SDK configuration, log filtering, and microphone error guidance.

Server tests cover health and database behavior, document validation and parsing, signed Voice Agent sessions and rate limiting, Bulbul limitations, intent classification, 105B response validation, and goal-deletion policy.

### External-service verification boundary

The repository includes tests that mock Sarvam responses and validate request construction. It does not contain verified credentials or a live deployed demo.

The following require valid configuration and account access and should be tested manually:

- Sarvam 105B generation;
- live Saaras transcription;
- live Bulbul MP3 playback;
- live Document AI Parse;
- live signed-session creation and a connected Samvaad conversation.

Automated tests do not replace browser microphone, speaker, WebSocket, CORS, or deployed-user experience checks.

## Deployment

No deployment manifest or verified live demo URL is present in the repository. A deployment must configure the server environment, MongoDB, Sarvam credentials, CORS, and a deployed Sarvam Voice Agent app. The client `VITE_API_BASE_URL` must point to the deployed API.

Do not assume the local ports or localhost URLs are valid in production.

## Current limitations

- No live demo URL or deployment configuration is verified here.
- Voice transcripts are not persisted.
- Live Voice Agent API tools and plan creation actions are not configured.
- Bulbul playback is configured only for English and Kannada in the included environment template.
- The live Voice Agent feature depends on a separately deployed, correctly configured Sarvam app.
- Live Sarvam responses cannot be proven by unit tests with mocked upstream calls.
- Goal deletion depends on MongoDB transaction support.
- Document job metadata is held in memory and expires; restarting the server can make existing job IDs unavailable.

## Acknowledgements

Thanks to Sarvam AI for the Sarvam AI APIs and SDKs used in this project, including 105B, Saaras, Bulbul, Vision / Document AI Parse, and Voice Agents.

Momentum is developed for the **Sarvam Year-End Hackathon 2026**. This project does not imply official endorsement or partnership.

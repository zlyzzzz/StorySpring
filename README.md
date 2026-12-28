# StorySpring

StorySpring is an interactive web application for creating English short stories with a large language model. It provides two writing modes: **Guided Choices**, which helps users develop ideas through editable, structured questions, and **Free Writing**, which allows users to enter their own story brief. Both modes use the same story-generation service.

The application uses HTML, CSS, vanilla JavaScript and a Node.js server. DeepSeek generates optional follow-up questions, contextual suggestions, stories and on-demand passage annotations. Core question banks and character names are preconfigured, so browsing them does not require an AI request.

The website link: https://storyspring-yahi.onrender.com/

## 1. Getting started

### Requirements

- Node.js 24.x (the project requires Node.js 24 or later within the 24.x release line).
- A modern web browser, such as Chrome, Edge or Firefox.
- Internet access and a valid DeepSeek API key for AI-powered features.

No external database, npm dependencies, dataset download or front-end bundling is required.

### Run locally on Windows

1. Extract the project into a folder and open that folder.
2. Check that Node.js is available:

   ```bash
   node --version
   ```

3. Copy `.env.example` to `.env`. Open the new file and replace the API-key placeholder with your own valid key. Keep the key private.

   ```powershell
   Copy-Item .env.example .env
   ```

4. Double-click `Start-StorySpring.cmd`, or open a terminal in the project directory and run:

   ```bash
   npm start
   ```

5. Keep the server window open and visit [http://127.0.0.1:3013](http://127.0.0.1:3013).

If the port is already in use, change `PORT` in `.env` and open the corresponding local address. Do not open `index.html` directly as a file, because the application relies on the Node.js server.

The question editor and preset suggestions can be explored without a configured API key. A valid key is required to generate adaptive questions, contextual options, stories and passage annotations.

## 2. Using StorySpring

### Home and Quick Guide

The homepage shows five story categories, the Free Writing entry point and access to Saved stories. Click **Guide** to start the homepage tutorial.

Short page-specific guides also appear when entering Guided Choices, Free Writing or Saved stories. The tour highlights the relevant interface element and displays concise instructions.

- **Next / Back:** move between guide cards.
- **Skip section:** dismiss the current page's guidance while keeping the tour navigation available.
- **Replay guide:** return to Home and restart the tour.
- **Close (×):** close the entire tour using the button on the bottom toolbar. Automatic guidance remains disabled for the current page load until Guide is opened again.

The homepage does not display the tour by default. Guide-reading time is excluded from the story-planning timer. The tour is implemented in `onboarding.js`.

### Guided Choices

Select any of the five categories to start a story. Categories can be visited in any order.

| Category | Required core questions |
| --- | ---: |
| Characters & Relationships | 3 |
| Setting & World | 3 |
| Plot & Development | 3 |
| Theme & Meaning | 2 |
| Narration & Style | 3 |
| **Total** | **14** |

1. Read the question and select one of the three displayed suggestions. Alternatively, edit a suggestion or enter your own answer.
2. Use **Save and continue** to confirm the answer. Use the category sidebar to switch between categories and monitor progress.
3. Use **Next suggestions** or **Previous suggestions** to browse other sets of suggestions. **Current selection** returns to the latest chosen answer and its original suggestion page.
4. After completing a category's required questions, choose **Continue exploring** for optional adaptive follow-up questions, or **Do not explore further** to stop exploring that category. You may switch to another category.
5. Open **Story map** to review the relationships between confirmed choices. You can also switch to the All choices view and revise your answers.
6. Complete all 14 core questions across the five categories to unlock **Generate my story**. Follow-up questions are optional.

The Guided Choices tutorial focuses on four essential topics: overall requirements, category requirements, suggestion navigation and Story map.

Optional follow-up questions are generated from confirmed answers. Reminders appear once per draft when at least 25, 35 and 45 answers have been saved. These are review reminders, not maximum question limits.

### Free Writing

1. Select **Try free writing** on the homepage.
2. Describe the story in your own words. You may include characters, setting, plot, theme, mood, narrative perspective and any other requirements.
3. Click **Generate my story** when the brief is ready.

There is no required question count in this mode. The brief must contain text before a story can be generated.

### Saved stories

Drafts and completed stories are stored in the current browser. Open **Saved stories** to:

- View and continue a draft, review guided choices or view the original Free Writing prompt.
- Filter records by writing mode or completion status, and search story titles or writing details. Click **Search** to apply filters or **Clear** to reset them.
- Read completed stories and inspect their planning time and version.
- Download the available story, questions and choices, or Free Writing prompt as Word documents. Free Writing also supports downloading the prompt and story together.
- Delete records and restore them through **Recently deleted**.

Editing a previously generated story creates a separate draft. Generating from that draft creates a new story version while preserving the earlier completed version. When continuing editing from a review page, the editor's Back button returns to the originating review view; Back to home is independent.

## 3. How story generation works

### Core questions and adaptive follow-ups

The required questions are defined in `questions.json`. Their preset option banks are stored in `core-options.json`.

- Thirteen core questions have 50 preset suggestions each. The narrator question has six preset grammatical-person options. There are also 50 preset character names.
- Three suggestions are displayed at a time. The application prioritizes unseen suggestions and avoids immediately repeating a set when possible. Preset banks can cycle after their options have been exhausted.
- An uncached adaptive follow-up question is generated using confirmed answers, previous questions, the selected category and an answered parent. The corresponding option bank is generated in batches of nine.
- Three unseen adaptive suggestions are displayed per set. An additional batch may be requested after the current batch is exhausted, up to five batches (45 unique candidates per follow-up). Once all 45 have been shown, further generation for that bank is disabled; editing and custom answers remain available.
- Follow-ups visit the answered core roots in category order, then deepen the existing branches. Parent links are stored so the Story map can display how answers relate.
- When a change to a confirmed parent answer is accepted, dependent descendants are removed before the branch is rebuilt. Unrelated branches remain intact.

Preset options do not automatically change with the story context. Users can edit them, and the generation model receives the confirmed story details. Automatic wording and duplicate checks do not guarantee perfect semantic relevance.

### Story output and streaming

Both writing modes request an English story of approximately 2,000 words. The server accepts a length between 1,600 and 2,400 words. If the initial result falls outside this range, one bounded length revision is attempted.

The DeepSeek response is streamed. The browser polls the task queue for incremental preview text and progress. Only a complete, length-checked story is saved. A preview is not a completed story, and failed or incomplete streams are not saved as final output.

### Story markers and prompt connections

Passage annotation is optional and is not performed automatically during story generation.

- In a Guided Choices story, choose **Show choice markers** to locate passages related to confirmed answers.
- In a Free Writing story, choose **Show full prompt** to view the original prompt and its interpreted connections to the text.
- Hover over, tap or focus an available highlighted passage to inspect the corresponding detail.

Validated matches are cached with that story version. An annotation is an interpreted connection rather than proof that every requirement has been fully satisfied. Some instructions may affect the story globally instead of appearing in one specific passage.

## 4. Configuration

The server reads environment variables from `.env` or the hosting platform; values are not exposed in browser scripts.

| Variable | Default or example | Purpose |
| --- | --- | --- |
| `DEEPSEEK_API_KEY` | Your private key | Required for AI-powered requests |
| `DEEPSEEK_MODEL` | `deepseek-flash` | Model identifier configured for the project; use a model available to your API account |
| `PORT` | `3013` | Local HTTP port |
| `HOST` | `127.0.0.1` locally | Server binding address; use `0.0.0.0` for hosted deployment |
| `AI_MAX_CONCURRENCY` | `20` | Maximum simultaneous AI tasks |
| `AI_MAX_QUEUE` | `200` | Maximum waiting AI tasks |
| `AI_TASK_TTL_SECONDS` | `3600` | Temporary task retention |
| `AI_TASK_DIR` | `.runtime/tasks` locally | Task-file storage directory |

Use `.env.example` as the configuration template. Never publish a real `.env` file or an API key to GitHub, the front end or a submitted source package.

## 5. Deployment on Render

1. Upload the project contents to the GitHub repository root, preserving the directory structure. Do not upload the ZIP file itself, `.env`, `.runtime/` or private task records.
2. Connect the repository to a Render Node web service.
3. For this project, use the following service configuration:

| Setting | Value |
| --- | --- |
| Root directory | Leave blank if package.json is at the repository root |
| Build command | `npm run build` |
| Start command | `npm start` |
| Node version | `24.16.0` or another compatible 24.x release |
| Host | `0.0.0.0` |

4. Set `DEEPSEEK_API_KEY` and `DEEPSEEK_MODEL` in the service's private environment variables. Configure `NODE_VERSION` and `HOST` as needed. Render supplies the listening port, so do not hard-code `PORT` in the hosted configuration.
5. Deploy the service and open its assigned URL. Test both writing modes, saved-story actions, the Quick Guide and an AI generation request before sharing the application.

For persistent queue recovery, configure a supported persistent disk mounted at `/var/data` and set `AI_TASK_DIR=/var/data/storyspring-tasks`. Without persistent storage, temporary queued tasks may be lost during a restart or redeployment. See [Render-queue-setup.md](Render-queue-setup.md) for additional configuration and queue details.

This file-backed queue is designed for one service instance and one Node.js process. It does not support multiple processes sharing the same task directory.

## 6. Storage, privacy and task handling

- Saved stories, drafts, option history, user edits and planning time are stored in browser `localStorage`. They are not shared across browsers or devices. Clearing browser/site data can remove this history, so export important work.
- AI-powered requests use a server-side FIFO task queue. The browser polls for waiting, running, completed or failed status and uses a task-specific token to access its result.
- The task queue temporarily stores submitted story data and results. Task files are not publicly served as static assets. By default, temporary records expire after one hour, except while a task is actively running.
- Pending task credentials are retained in the current tab's session storage. Reloading and repeating the same action may resume a task; closing the tab or switching devices may prevent recovery.
- With persistent storage, interrupted tasks may be retried after a server restart. This does not guarantee exactly-once provider billing.
- Actual AI requests transmit the required story details to DeepSeek. Avoid entering sensitive personal information into the writing prompts. Provider requests require connectivity and are subject to service limits and usage charges.

The project does not require an external story knowledge database. Core suggestion banks were prepared during development and are stored as editable English strings.

## 7. Project structure

| File or directory | Responsibility |
| --- | --- |
| `index.html` | Main page shell, dialogs and tour markup |
| `styles.css` | Layout, interface styling and guide-card appearance |
| `app.js` | Page rendering, navigation, answer editing, planning timer and API interactions |
| `onboarding.js` | Context-aware page guidance and tour controls |
| `ui.js` | Shared interface icons and visual helpers |
| `questions.json`, `core-options.json` | Five categories, 14 required questions, preset suggestions and names |
| `core-progress.js` | Required-answer checks and generation eligibility |
| `option-rules.js` | Suggestion bank sizes, novelty checks and display sampling |
| `answer-state.js`, `answer-edits.js`, `branch-state.js` | Answer provenance, editing, review reminders and branch maintenance |
| `story-storage.js` | Browser-local draft and generated-version management |
| `word-download.js`, `docx.mjs` | Word document export |
| `task-client.js` | AI task submission, authenticated polling and progress handling |
| `server/index.mjs` | Node.js HTTP server, static asset allowlist and API routes |
| `server/prompts.mjs` | Prompt instructions for story generation, follow-ups and annotation |
| `server/suggestions.mjs`, `server/names.mjs` | Suggestion generation and validation of names and candidate wording |
| `server/followups.mjs` | Contextual follow-up questions and validated parent links |
| `server/deepseek.mjs`, `server/streaming.mjs` | Provider communication and SSE streaming |
| `server/story.mjs`, `server/annotations.mjs` | Story generation, word-count validation and on-demand passage alignment |
| `server/task-queue.mjs` | Queue scheduling, protected task access and recovery |
| `scripts/check-syntax.mjs`, `tests/` | Syntax checks and automated regression tests |
| `Start-StorySpring.cmd` | Windows startup shortcut |
| `SOURCES.md` and license files | Source and asset attributions |

## 8. Validation and troubleshooting

Run the following commands from the project root:

```bash
npm run build
npm test
```

The build command checks JavaScript syntax; it does not create a separate production bundle. Automated tests cover required-answer checks, suggestion banking and navigation, answer edits and branches, story versions, Word export, onboarding, annotation, streaming and task queues. Simulated queue tests do not establish real DeepSeek throughput for 50–100 concurrent users; test realistic provider capacity before a deployment or user study.

| Problem | What to check |
| --- | --- |
| The website does not open | Confirm Node.js 24.x is installed, start the server from the project root, and check the port. |
| The AI reports a configuration or request error | Verify the private API key, model, internet connection and provider availability. Keep the existing draft and retry when appropriate. |
| Story generation is unavailable in Guided Choices | Complete all 14 required core questions, not just 14 arbitrary answers including follow-ups. |
| No more adaptive suggestions are displayed | The 45-option limit may have been reached; edit a suggestion or write your own answer. |
| Saved stories are missing | Open the same browser, device and website origin used when creating them; check the active filters and Recently deleted. |
| The tour does not appear | Open Guide manually. Closing the tour disables automatic guidance until it is reopened or the page is reloaded. |

## 9. Included licenses and attribution

Keep the following files with distributed source copies:

- `Caveat-OFL.txt`: Caveat font license.
- `LUCIDE-LICENSE.txt`: Lucide icon license.
- `docx-LICENSE.txt`: bundled Word-export library license.
- `SOURCES.md`: source and asset attribution notes.

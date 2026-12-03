# Notes App

A simple file management system for text notes. Users can create, view, edit and delete notes, which are stored in a SQLite database.

**Live demo:** https://notes-app-production-433628a7.up.railway.app/

> The demo runs on Railway's free/trial plan. The first request after a quiet period may be slow while the service wakes up, and data may not be kept long term.

## Features

- Create a note with a title and content
- View all notes, newest first
- Edit an existing note with the same form used for creating
- Delete a note with a confirmation prompt
- Validation: a title is required, checked in the browser and again on the server
- Loading, empty-list and error messages in the UI
- Notes persist in SQLite, including across redeploys on the live site

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Vue 3 (Vite, Composition API with `<script setup>`), plain CSS |
| Backend | Node.js, Express |
| Database | SQLite (`better-sqlite3`) |
| API calls | `fetch` with `async/await` |
| Deployment | Docker image on Railway, with a persistent volume for the database |

## How It Works

```text
Browser (Vue app)  --fetch /api/notes-->  Express REST API  -->  SQLite file (notes.db)
```

- The Vue app shows the form and the list, and calls the REST API with `fetch`.
- The Express server exposes the API under `/api/notes` and also serves the built Vue app, so the whole project is one deployable service.
- The server reads two environment variables: `PORT` (default `3000`) and `DB_PATH` (default `backend/notes.db`).
- The database table is created automatically on startup if it doesn't exist.

## API

| Method | Path | Description | Success response |
|---|---|---|---|
| `GET` | `/api/notes` | List all notes, newest first | `200` with a JSON array |
| `POST` | `/api/notes` | Create a note (`title` required, `content` optional) | `201` with the new note |
| `PUT` | `/api/notes/:id` | Update a note | `200` with the updated note |
| `DELETE` | `/api/notes/:id` | Delete a note | `204` with no body |

Errors return JSON like `{"error": "Title is required"}`:

| Status | When |
|---|---|
| `400` | Empty title, or an id that is not a whole number |
| `404` | No note with that id |

**Database table**

```sql
CREATE TABLE notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

**Example**

```bash
curl -X POST http://localhost:3000/api/notes \
  -H "Content-Type: application/json" \
  -d '{"title":"First note","content":"Saved in SQLite"}'
```

All queries use parameter placeholders (`?`) instead of string concatenation, so user input is never inserted directly into SQL.

## Project Structure

```text
notes-app/
├── backend/
│   ├── server.js        # Express API, SQLite setup, serves the built frontend
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.vue      # Form, list, edit and delete logic
│   │   ├── main.js
│   │   └── style.css
│   ├── index.html
│   ├── vite.config.js   # Proxies /api to the backend in development
│   └── package.json
├── Dockerfile
├── .dockerignore
└── .gitignore
```

## Running Locally

You need **Node.js 22 or newer** (the Dockerfile uses Node 22), npm and Git. The commands are the same on Windows, macOS and Linux.

### 1. Get the code

```bash
git clone https://github.com/ahadcs20-byte/notes-app.git
cd notes-app
```

### 2. Option A: one server (like production)

Build the frontend, then start the backend, which serves it:

```bash
cd frontend
npm install
npm run build
cd ../backend
npm install
node server.js
```

Open **http://localhost:3000**.

On Windows PowerShell, run each command on its own line as shown.

### 3. Option B: development mode (two terminals)

**Terminal 1: backend**

```bash
cd backend
npm install
node server.js
```

**Terminal 2: frontend**

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. The Vite dev server forwards `/api` requests to the backend on port 3000 (see `frontend/vite.config.js`).

### Troubleshooting

| Problem | Fix |
|---|---|
| `npm install` fails while building `better-sqlite3` | Install build tools. Ubuntu/Debian: `sudo apt install build-essential python3`. Arch: `sudo pacman -S --needed base-devel`. macOS: `xcode-select --install`. Windows: install the "Desktop development with C++" workload from Visual Studio Build Tools |
| Port 3000 already in use | Start the backend on another port, for example `PORT=3001 node server.js` (macOS/Linux) or `$env:PORT=3001; node server.js` (PowerShell) |
| Page loads but notes don't appear in Option B | Make sure the backend is running on port 3000 in the other terminal |
| Notes disappeared | The database file is `backend/notes.db`. It is local and not committed to Git |

## Docker

The repository includes a `Dockerfile` that builds the Vue app, installs the backend and starts Express on `PORT`. The database path defaults to `/data/notes.db`, so mount a volume at `/data` to keep notes.

```bash
docker build -t notes-app .
docker run --rm -p 3000:3000 -v notes-data:/data notes-app
```

Then open **http://localhost:3000**.

> **Status:** I have not run these Docker commands on my own machine, because Docker is not installed there. The same Dockerfile is what Railway built and deployed for the live demo.

## Deployment

The live demo runs on **Railway**, built from this repository's Dockerfile.

- A **volume** is mounted at `/data`.
- The variable `DB_PATH` is set to `/data/notes.db`, so the SQLite file lives on the volume.
- After attaching the volume, I added a note, redeployed, and confirmed the note was still there.

I chose Railway because a free Render service has an ephemeral filesystem, so a local SQLite file would be lost on every restart or redeploy.

## Testing

All testing was manual. No automated tests are included.

**API (with `curl`)**

- Create, list, update and delete a note
- Empty title returns `400` with `Title is required`
- Updating a non-existent id (`9999`) returns `404` with `Note not found`
- Deleting a non-existent id returns `404`
- Deleting with a non-numeric id (`abc`) returns `400` with `Invalid id`

**UI (in the browser)**

1. Add a note and see it appear at the top
2. Submit an empty title and see "Title is required"
3. Edit a note and save the changes
4. Start an edit, then cancel
5. Click delete, then cancel the confirmation, and the note stays
6. Click delete and confirm, and the note disappears
7. Reload the page and the notes are still there
8. Stop the backend and try to add a note, and an error message is shown

The same behaviour was checked again on the live site, including a redeploy.

## Development Process

I am a Year 2 student and had not used Vue, Express or a deployment platform before this task. I built the project step by step with an AI assistant (Claude), as the task encourages. Most of the code was written by the assistant. I did not change the generated code. My part was running every step, testing the results, checking what was about to be committed, and making the hosting decision after the assistant compared the options. Below are three examples.

### Example 1: Setting up Git and committing as I go

**My prompt:** "i wanna make a new repo and push it into it, and after every few steps i will commit changes....how do i do that?"

**AI output:** Commands to check my git identity, create a `.gitignore` (`node_modules/`, `*.db`, `.env`), run `git init`, make a first commit, create an empty public GitHub repository, add the remote and push, plus a routine of `git status`, `git add .`, `git commit`, `git push` after each step.

**How I verified it:** I ran `git status` before each commit and checked that `node_modules` and `notes.db` were not staged. When I added the Vue frontend, I added `dist/` to `.gitignore` first and checked the output again before committing and pushing.

**Why:** Small commits after each working step give a readable history, and keeping dependencies and the database out of the repo keeps it small and avoids committing local data.

### Example 2: Building and testing the CRUD API

**My prompt (summary, not word for word):** I explained that I was a beginner with no backend experience and asked for help building the notes task step by step.

**AI output:** A plan to use Node/Express with SQLite, then working code in stages: a first server returning a fixed list, then a SQLite table with `GET` and `POST`, then `PUT` and `DELETE`, with parameterised SQL, a required title, `404` for missing notes and `400` for invalid ids.

**How I verified it:** I ran each stage and tested it with `curl`. Updating note 1 returned the new title with a changed `updated_at`. Deleting it left an empty list. A second delete and an update on id `9999` both returned "Note not found", and deleting `abc` returned "Invalid id". I also restarted the server and checked that notes were still stored.

**Why:** The task puts working CRUD first, so I tested every error case before building the UI on top of it. I accepted Express with SQLite over Spring Boot because the task allows it and it is simpler to run and deploy.

### Example 3: Notes disappearing on the deployed app

**My prompt:** "i reloaded the web-app but the notes were gone"

**AI output:** Two likely causes: the notes were added before the volume was attached, so the redeploy wiped them, or the database was not stored on the volume. It gave a clean test (add a note, redeploy, check again) and a checklist for the volume mount path (`/data`) and `DB_PATH` (`/data/notes.db`). Earlier, when choosing a host, the assistant checked current documentation and found that Render's free tier loses local SQLite data on restart, while Railway supports a persistent volume.

**How I verified it:** I added a note called "persist test", redeployed, and confirmed it was still there.

**Why:** The first loss was most likely a timing issue, but the redeploy test was the only way to prove persistence. Hosting on Railway with a volume is what made the SQLite requirement work in production.

## Known Limitations

- No user accounts: every visitor sees and can change the same notes
- No automated tests
- No maximum length on titles or content, and no pagination, search or sorting
- Delete confirmation uses the browser's built-in `confirm` dialog
- SQLite means a single server instance; scaling out would need a different database
- The live demo uses a free/trial plan, so it may be slow to wake and its data may not be kept long term
- Docker was not run locally (see the Docker section)

## Possible Next Steps

- Add automated tests for the API and the UI
- Add input length limits and search
- Add authentication so each user has their own notes
- Replace the browser confirm dialog with a custom modal

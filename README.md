# CODE BENCH

An interactive, archival-styled coding workbook for learning **SQL**, **NoSQL**, **Python**, **JavaScript**, and **Node.js** directly in the browser—complete with auto-graded lessons, step-by-step execution visualizers, live sandboxes, a searchable reference, switchable light/dark themes, cross-device cloud sync, and a **Knowledge Bytes** code-breakdown tool.

## Knowledge Doc & Documentation

- **[Knowledge Bytes Prompt (PDF)](./public/assets/aistudio/knowledge-bytes-prompt_2c3c0691.pdf)** — Model-agnostic prompt guide for turning unfamiliar code files into small, self-contained, progressive explanations (*also integrated directly inside the app's **Bytes** tab*).
- **[Security Specification](./security_spec.md)** — Firestore data invariants and adversarial payload contract checks.
- **[Firestore Security Rules](./firestore.rules)** — Per-user access rules protecting cloud-synced progress.
- **[Firebase Data Blueprint](./firebase-blueprint.json)** — Schema definitions for `/userProgress/{userId}`.

## Curriculum Tracks (48 Lessons)

| Track | Lessons | Chapters | Runtime |
| --- | :---: | :---: | --- |
| **SQL** | 12 | 4 | In-browser SQLite via WebAssembly (`sql.js`) |
| **NoSQL** | 8 | 3 | In-memory MongoDB-style document & aggregation engine |
| **Python** | 10 | 4 | Built-in zero-dependency browser Python interpreter |
| **JavaScript** | 10 | 4 | Sandboxed browser async JavaScript runner |
| **Node.js** | 8 | 3 | Simulated browser Node.js runtime (`fs`, `path`, `events`, `http`) |

## Key Features

- **Courses & Lessons** — Short concept breakdowns paired with runnable examples, progressive hints, and automated grading checks.
- **Execution Visualizers** — Step through SQL clause order, NoSQL aggregation pipelines, Python loops, JavaScript array transforms, and Node.js HTTP request lifecycles.
- **Interactive Sandboxes** — Free-form editors with a Northwind Bookshop Schema Explorer & interactive ER Diagram (SQL), JSON/Table views (NoSQL), CSV export, and a virtual filesystem + HTTP request tester (Node.js).
- **Knowledge Bytes (`Bytes` tab)** — Paste any code file (or load a sample) to break it into sequential, under-45-second cards ending with a **Putting It Together** synthesis, powered server-side by Gemini. Includes Step View / All Bytes toggle, clickable `Builds on` links, **Copy Prompt** for any LLM, and Markdown copy/export.
- **Unified Reference** — Searchable syntax cheat sheet across all five tracks with one-click sandbox loading.
- **Switchable Themes** — Toggle between **V6 Sage** (light archival print) and **V7 Dark** (obsidian & terracotta notebook), saved automatically.
- **Local + Cloud Progress Sync** — Progress, active track, theme choice, and sandbox drafts save automatically in `localStorage`. Sign in with **Google** (Firebase Auth + Firestore) to sync across devices while merging any existing local progress.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide icons
- **In-Browser Runtimes:** `sql.js` (WebAssembly SQLite), custom Python interpreter, NoSQL document engine, sandboxed JS & virtual Node.js runtime
- **Backend Proxy:** Express (`server.ts`) calling the `@google/genai` Interactions API server-side for `POST /api/knowledge-bytes`
- **Auth & Cloud Sync:** Firebase Authentication (Google Sign-In) & Cloud Firestore

## Project Structure

```text
├── public/
│   ├── sql-wasm.wasm              # SQLite WebAssembly binaries
│   ├── sql-wasm-browser.wasm
│   └── assets/aistudio/
│       └── knowledge-bytes-prompt_2c3c0691.pdf
├── src/
│   ├── components/                # Views, editors, ER diagram, auth controls, Knowledge Bytes UI
│   ├── data/                      # Curriculum lessons, seed SQL, visualizers, references
│   └── lib/                       # Language engines, local & cloud progress, Firebase init
├── server.ts                      # Express backend + Vite dev middleware + /api/knowledge-bytes
├── firebase-blueprint.json        # Firestore schema blueprint
├── firestore.rules                # Production Firestore security rules
├── firestore.rules.test.ts        # Security rules contract checks
└── security_spec.md               # Security invariants & test spec
```

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and set:
   - `GEMINI_API_KEY` — Required for the **Bytes** tab's server-side breakdown endpoint.
   - `APP_URL` — Optional hosted app URL.

3. **Run in development:**
   ```bash
   npm run dev
   ```
   Opens at `http://localhost:3000`.

4. **Build and run in production:**
   ```bash
   npm run build
   npm run start
   ```

5. **Checks & tests:**
   ```bash
   npm run lint
   npx eslint firestore.rules && npx tsx firestore.rules.test.ts
   ```

# AI-Powered QA Documentation Builder

A lightweight **Test Plan + Test Suite** web app built for QA interviews and real projects.  
It lets you quickly create structured QA documentation (test plan sections, per-module coverage, and test cases), export it (CSV/JSON), and optionally improve your wording using **AI** via a secure backend.

---

## What this app does

### ✅ Test Plan Builder
- Editable Test Plan sections (Purpose & Scope, Assumptions, Strategy, Entry/Exit Criteria, etc.)
- **Edit layout** mode: reorder sections, rename, change textarea rows, hide built-in sections
- Add **custom sections** (e.g., “Out of Scope”, “Test Accounts”, “Release Notes”)
- **Build Version** field (e.g., `2025.11.08-rc1`)

### ✅ Test Suite Builder
- Create **modules/pages** (e.g., Home, Plans, Manage)
- Each module has:
  - Automated Test Coverage list
  - Manual Test Coverage list
  - Test Case Matrix (ID, Priority, Type, Title, Steps, Expected)
- Edit modules in-place (toggle **Edit Modules**)

### ✅ Exports & Printing
- Export **Test Plan CSV**
- Export **Test Cases CSV**
- Print / Save as PDF (browser print)

### ✅ Persistence
- Everything auto-saves to **localStorage** in your browser (no login required)

### ✅ Optional AI Editing (Gemini)
- “✨ Edit by AI” rewrites all visible Test Plan sections in professional QA language
- AI calls are handled by a **Node.js backend** (API key never exposed to the browser)


## Live deployment (recommended for interviews)

### Architecture

- **Frontend (GitHub Pages)**: static HTML/CSS/JS  
- **Backend (Render)**: Node.js Express API (`/api/ai-edit`)  
- **Gemini API key**: stored safely in Render environment variables  

---

## 1) Deploy the frontend on GitHub Pages (static site)

### Step A — Put the frontend inside `/docs`
Your static files should be in the `docs/` folder (you already have this).

### Step B — Enable GitHub Pages
1. Go to your GitHub repo → **Settings**
2. Click **Pages**
3. Under **Build and deployment**
   - **Source**: `Deploy from a branch`
   - **Branch**: `main`
   - **Folder**: `/docs`
4. Save

Your site will be available at:
- `https://<your-username>.github.io/<repo-name>/`

> Tip: You can also point a custom domain later (like your `ai.qa.documantation.builder.co.uk`) once it’s working.

---

## 2) Deploy the backend on Render (AI endpoint)

Your backend is required only for **AI features**. Everything else works without it.

### Step A — Create a Render Web Service
1. Go to Render → **New** → **Web Service**
2. Connect your GitHub repo
3. Choose the service root **as the `server/` folder**
   - If Render asks for “Root Directory”, set it to: `server`
4. Build command:
   ```bash
   npm install

GitHub Pages (Static)
index.html / app.js / styles.css
        |
        | fetch() /api/ai-edit
        v
Render (Node + Express + Gemini)
server.js  (GEMINI_API_KEY in env vars)
        |
        v
Gemini API



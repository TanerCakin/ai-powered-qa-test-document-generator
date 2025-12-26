Test Plan — Web App
================================

FILES
- index.html  -> UI (loads styles.css and app.js)
- styles.css  -> styling
- app.js      -> logic: state, render, add pages & cases, export JSON/CSV, print
- data.json   -> optional seed data (auto-loaded if available)
- (localStorage) -> your edits persist in the browser automatically

FEATURES
- Common Notes editor (Purpose & Scope, Assumptions, Strategy, etc.)
- Per-page sections with Automation Mapping and Test Case Skeletons
- Add pages and test cases via buttons (+ Page, + Test Case)
- Export current plan as JSON or CSV (cases only)
- Print/Save as PDF using the 🖨 Print button
- Data persistence in localStorage on your machine

HOW TO USE
1) Download all files into one folder.
2) Open index.html in a browser.
3) Edit Common Notes and click “Save Common Notes”.
4) Add pages and test cases. Use the page selector to switch pages.
5) Export JSON/CSV for reporting or commit the JSON to your repo.

NOTE1
- When opening via file:// some browsers block fetch() for data.json. The app falls back to defaults and persists to localStorage.
- For consistent loading of data.json, serve the folder with a simple HTTP server (e.g., `python -m http.server`).

NOTE2
“I built a full AI-powered QA documentation generator using a static frontend hosted on GitHub Pages and a serverless Node.js backend deployed on Render. The backend securely handles OpenAI requests using environment variables.”

This shows:
understanding of frontend
backend architecture
API security
modern deployment
AI integration
This is a massive +++ for QA Automation roles.

+---------------------------+
|   GitHub Pages (FREE)     |
|   index.html / app.js     |
+------------+--------------+
             |
             | fetch()
             v
+---------------------------+
|   Render Backend (FREE)   |
|  Node.js Express + OpenAI |
+------------+--------------+
             |
             | API Key (safe)
             v
+---------------------------+
|        OpenAI API         |
+---------------------------+

IMPORTANT:
You cannot deploy your portfolio or HTML site here.
Render is only for your backend (Node.js + OpenAI).

"I built an AI-powered QA documentation builder where 
I can generate and manage test plans and test suites, 
and later wire it into AI to generate test content.”

6. How to describe this project in your CV / interview

You should absolutely sell this as:

AI-Powered QA Documentation Builder (Personal Project)
• Built a web app to generate and manage test plans and test suites (Test Plan sections, Test Suite pages and cases).
• Implemented custom nested dropdown to select testing types (Regression, Smoke, UAT, API, DB, etc.).
• Added CSV export buttons for both Test Plan and Test Cases and print-friendly layout.
• Designed the UI with sticky top bar, responsive layout, and reusable components.
• Prepared the app to later integrate AI (e.g., “Edit by AI” button to auto-generate test content).


GitHub Pages = static hosting → no backend allowed
Render = backend hosting → runs your server.js + Gemini AI

Your frontend must call your Render backend.
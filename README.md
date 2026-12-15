# Learn AI — Liquid Glass AI Learning Platform

Full-stack educational platform built with **Node.js + Express + SQLite (`node:sqlite`)** on the backend and **React + Vite + Tailwind CSS v4 + Framer Motion + Mermaid** on the frontend.

## Implemented Features
- **Public Pages**: Liquid Glass Landing page, User Reviews (with verified review submission), Contact & Support form, Terms & Conditions, Login & Sign Up.
- **Security & Middleware**: Helmet CSP, CORS origin allowlisting, CSRF origin guard, rate limiters (general, auth, AI), prototype-pollution & null-byte sanitization, Zod input validation, bcrypt password hashing, HTTP-only rotating JWT refresh cookies, and per-user resource ownership isolation.
- **Dashboard & Progress Tracker**: Daily study goal ring, streak tracker, 14-day study chart, course/quiz/flashcard/book records, and activity timeline.
- **Personal AI Tutor**: Upload PDF/TXT/MD/CSV/JSON study notes indexed page-by-page; answers cite exact document title & page number, or transparently fall back to Google Search grounding / online references with valid URLs.
- **AI Course Generator**: Generates structured courses with Mermaid block diagrams & figures, transparent generation methodology, cited sources, and university syllabus verification (MIT OCW, Stanford, IIT/NPTEL) plus persistent lesson completion tracking.
- **Books Library & Built-In Reader**: Upload personal books or search & download open-access books from Project Gutenberg / Open Library; read page-by-page with saved progress and side-by-side AI Q&A that cites and jumps to exact pages.
- **Quiz & Flashcard Studios**: Level-calibrated quizzes (`beginner`, `intermediate`, `advanced`, `exam`) with grading & explanations, plus 3D flip flashcards with spaced-repetition mastery tracking.
- **User Profile**: Editable preferences, learning style, avatar accent, password rotation, active session list, and account deletion.

## Setup & Running Locally
1. Add your **Clerk** keys (from `https://dashboard.clerk.com`) and **OpenAI API key** (from `https://platform.openai.com/api-keys`):
   - `client/.env`:
     ```env
     VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
     ```
   - `server/.env`:
     ```env
     CLERK_PUBLISHABLE_KEY=pk_test_...
     CLERK_SECRET_KEY=sk_test_...
     OPENAI_API_KEY=sk-...
     OPENAI_MODEL=gpt-4o-mini
     ```
2. Build & start:
   ```bash
   npm run build
   npm start
   ```
   Open `http://localhost:5000` (or run `npm run dev:server` + `npm run dev:client` on `http://localhost:5173`).
3. Run backend tests:
   ```bash
   npm test
   ```

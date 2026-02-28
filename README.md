<h1 align="center">✨ HInt - The AI-Powered Interview Platform ✨</h1>

<p align="center">
  A seamless, real-time mock interview environment for both Technical Coding and Managerial/Behavioral interviews.
</p>

![Demo App](/frontend/public/screenshot-for-readme.png)

---

## 🌟 Key Features

*   **Dual Interview Modes**: 
    *   **Technical**: Live code execution using OneCompiler, code editor via Monaco, and real-time collaboration.
    *   **Managerial**: Hidden AI Interviewer Dashboard for hosts! The AI generates context-aware questions and speaks them *directly* to the candidate using remote WebSockets, while silently transcribing the candidate's answers back to the host.
*   **Video & Audio Rooms**: Scalable 1-on-1 WebRTC rooms powered by Stream.
*   **Authentication**: Built-in secure auth, user profiles, and session management via Clerk.
*   **Live Dashboard**: Track your interviews, past performance, and AI-generated ratings.
*   **Asynchronous AI Code Generation**: Leverages OpenRouter (Gemini / Stepfun) for dynamic LeetCode problem generation.
*   **Background Jobs**: Reliable deferred tasks processing with Inngest.
*   **Modern UI**: Beautiful, interactive components styled with TailwindCSS and DaisyUI.

---

## 🛠️ Tech Stack

*   **Frontend**: React (Vite), React Router, TailwindCSS, DaisyUI, Zustand (State Management)
*   **Backend**: Node.js, Express, MongoDB (Mongoose)
*   **APIs & Services**: Stream (Video/Chat), Clerk (Auth), OneCompiler (Code Execution), OpenRouter (AI Models), Inngest (Background Jobs)

---

## 🚀 Getting Started Locally

### 1. Clone the Repository
```bash
git clone <your-repo-url>
cd AI-Interview-Taker
```

### 2. Environment Variables Setup

You'll need two `.env` files. Create them and fill in your API keys:

**Backend (`/backend/.env`)**
```env
PORT=3000
NODE_ENV=development

DB_URL=your_mongodb_connection_url

INNGEST_EVENT_KEY=your_inngest_event_key
INNGEST_SIGNING_KEY=your_inngest_signing_key

STREAM_API_KEY=your_stream_api_key
STREAM_API_SECRET=your_stream_api_secret

CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key

GEMINI_API_KEY=your_gemini_key
OPENROUTER_API_KEY=your_openrouter_key

CLIENT_URL=http://localhost:5173
```

**Frontend (`/frontend/.env`)**
```env
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
VITE_API_URL=http://localhost:3000/api
VITE_STREAM_API_KEY=your_stream_api_key
VITE_RAPIDAPI_KEY=your_rapidapi_onecompiler_token
```

### 3. Run the Backend
```bash
cd backend
npm install
npm run dev
```

### 4. Run the Frontend (New Terminal)
```bash
cd frontend
npm install
npm run dev
```

Your app will be running at [http://localhost:5173](http://localhost:5173).

---

## 🌐 Deployment

This application uses a Mono-repo structure but is designed to be split across Host Providers.

*   **Backend**: Optimized for deployment on **Vercel** via Serverless Functions (see `backend/vercel.json`).
*   **Frontend**: Optimized for **Netlify** (see `frontend/netlify.toml` for React Router support).
*   For a complete guide, check the `deployment_guide.md` in the project.

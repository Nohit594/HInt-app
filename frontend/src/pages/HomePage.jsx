import { useState } from "react";
import { Link } from "react-router";
import {
  ArrowRightIcon,
  CheckIcon,
  BrainCircuitIcon,
  ClipboardListIcon,
  VideoIcon,
  ZapIcon,
  Code2Icon,
  ShieldCheckIcon,
  LightbulbIcon,
} from "lucide-react";
import RoleSelectionModal from "../components/RoleSelectionModal";

function HomePage() {
  const [showRoleModal, setShowRoleModal] = useState(false);

  return (
    <div className="bg-gradient-to-br from-base-100 via-base-200 to-base-300">
      {/* NAVBAR */}
      <nav className="bg-base-100/80 backdrop-blur-md border-b border-primary/20 sticky top-0 z-50 shadow-lg">
        <div className="max-w-7xl mx-auto p-4 flex items-center justify-between">
          {/* LOGO */}
          <Link
            to={"/"}
            className="flex items-center gap-3 hover:scale-105 transition-transform duration-200"
          >
            <div className="size-10 rounded-xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center shadow-lg">
              <LightbulbIcon className="size-6 text-yellow-300 drop-shadow-[0_0_8px_rgba(253,224,71,0.8)]" fill="currentColor" />
            </div>
            <div className="flex flex-col">
              <span className="font-black text-xl bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent font-mono tracking-wider">
                HInt
              </span>
              <span className="text-xs text-base-content/60 font-medium -mt-1">Help Interviewer</span>
            </div>
          </Link>

          {/* AUTH BTN */}
          <button
            onClick={() => setShowRoleModal(true)}
            className="group px-6 py-3 bg-gradient-to-r from-primary to-secondary rounded-xl text-white font-semibold text-sm shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105 flex items-center gap-2"
          >
            <span>Get Started</span>
            <ArrowRightIcon className="size-4 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </nav>

      {/* HERO SECTION */}
      <div className="max-w-7xl mx-auto px-4 py-20">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* LEFT CONTENT */}
          <div className="space-y-8">
            <div className="badge badge-primary badge-lg">
              <ZapIcon className="size-4" />
              AI-Powered Interview Tool
            </div>

            <h1 className="text-5xl lg:text-7xl font-black leading-tight">
              <span className="bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
                Run Smarter
              </span>
              <br />
              <span className="text-base-content">Interviews.</span>
            </h1>

            <p className="text-xl text-base-content/70 leading-relaxed max-w-xl">
              The all-in-one platform built for interviewers. Create coding sessions,
              watch candidates solve real problems live, and get AI-powered insights — all in one place.
            </p>

            {/* FEATURE PILLS */}
            <div className="flex flex-wrap gap-3">
              <div className="badge badge-lg badge-outline">
                <CheckIcon className="size-4 text-success" />
                Live Code Sessions
              </div>
              <div className="badge badge-lg badge-outline">
                <CheckIcon className="size-4 text-success" />
                AI Interview Copilot
              </div>
              <div className="badge badge-lg badge-outline">
                <CheckIcon className="size-4 text-success" />
                Multi-Language Editor
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-wrap gap-4">
              <button
                onClick={() => setShowRoleModal(true)}
                className="btn btn-primary btn-lg"
              >
                Start an Interview
                <ArrowRightIcon className="size-5" />
              </button>

              <button className="btn btn-outline btn-lg">
                <VideoIcon className="size-5" />
                Watch Demo
              </button>
            </div>

            {/* STATS */}
            <div className="stats stats-vertical lg:stats-horizontal bg-base-100 shadow-lg">
              <div className="stat">
                <div className="stat-value text-primary">500+</div>
                <div className="stat-title">Interviewers</div>
              </div>
              <div className="stat">
                <div className="stat-value text-secondary">10K+</div>
                <div className="stat-title">Sessions Run</div>
              </div>
              <div className="stat">
                <div className="stat-value text-accent">99.9%</div>
                <div className="stat-title">Uptime</div>
              </div>
            </div>
          </div>

          {/* RIGHT IMAGE */}
          <img
            src="/hero.png"
            alt="HInt Interview Platform"
            className="w-full h-auto rounded-3xl shadow-2xl border-4 border-base-100 hover:scale-105 transition-transform duration-500"
          />
        </div>
      </div>

      {/* FEATURES SECTION */}
      <div className="max-w-7xl mx-auto px-4 py-20">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold mb-4">
            Everything an Interviewer <span className="text-primary font-mono">Needs</span>
          </h2>
          <p className="text-lg text-base-content/70 max-w-2xl mx-auto">
            Purpose-built tools to help you assess candidates faster, fairer, and more effectively
          </p>
        </div>

        {/* FEATURES GRID */}
        <div className="grid md:grid-cols-3 gap-8">
          <div className="card bg-base-100 shadow-xl">
            <div className="card-body items-center text-center">
              <div className="size-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
                <ClipboardListIcon className="size-8 text-primary" />
              </div>
              <h3 className="card-title">Problem Library</h3>
              <p className="text-base-content/70">
                Choose from curated coding problems or generate custom ones from any URL using AI
              </p>
            </div>
          </div>

          <div className="card bg-base-100 shadow-xl">
            <div className="card-body items-center text-center">
              <div className="size-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
                <BrainCircuitIcon className="size-8 text-primary" />
              </div>
              <h3 className="card-title">AI Interview Copilot</h3>
              <p className="text-base-content/70">
                Get real-time suggestions, hints to give candidates, and an AI-generated evaluation report
              </p>
            </div>
          </div>

          <div className="card bg-base-100 shadow-xl">
            <div className="card-body items-center text-center">
              <div className="size-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
                <Code2Icon className="size-8 text-primary" />
              </div>
              <h3 className="card-title">Live Code Editor</h3>
              <p className="text-base-content/70">
                Watch candidates code in real-time with a shared editor that supports JavaScript, Python, Java, and C++
              </p>
            </div>
          </div>

          <div className="card bg-base-100 shadow-xl">
            <div className="card-body items-center text-center">
              <div className="size-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
                <VideoIcon className="size-8 text-primary" />
              </div>
              <h3 className="card-title">HD Video Call</h3>
              <p className="text-base-content/70">
                Crystal clear video and audio so you can focus on the candidate, not the tech
              </p>
            </div>
          </div>

          <div className="card bg-base-100 shadow-xl">
            <div className="card-body items-center text-center">
              <div className="size-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
                <ShieldCheckIcon className="size-8 text-primary" />
              </div>
              <h3 className="card-title">Anti-Cheat Controls</h3>
              <p className="text-base-content/70">
                Full-screen enforcement, tab-switch detection, and copy-paste restrictions for fair assessments
              </p>
            </div>
          </div>

          <div className="card bg-base-100 shadow-xl">
            <div className="card-body items-center text-center">
              <div className="size-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
                <ZapIcon className="size-8 text-primary" />
              </div>
              <h3 className="card-title">Instant Sessions</h3>
              <p className="text-base-content/70">
                Create and share a session link in seconds — no setup needed for your candidate
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Role selection modal */}
      <RoleSelectionModal
        isOpen={showRoleModal}
        onClose={() => setShowRoleModal(false)}
      />
    </div>
  );
}

export default HomePage;

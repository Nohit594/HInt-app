import { useMyInterviewSessions } from "../hooks/useSessions";
import Navbar from "../components/Navbar";
import {
    Code2Icon,
    ClockIcon,
    TrophyIcon,
    UserIcon,
    LinkIcon,
    Loader,
    BriefcaseIcon,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useNavigate } from "react-router-dom";

const ratingColor = (r) => {
    if (!r) return "badge-ghost";
    if (r >= 8) return "badge-success";
    if (r >= 5) return "badge-warning";
    return "badge-error";
};

function IntervieweeDashboardPage() {
    const navigate = useNavigate();
    const { data, isLoading } = useMyInterviewSessions();

    // Sort so active sessions are always at the top
    const sessions = (data?.sessions || []).sort((a, b) => {
        if (a.status === "active" && b.status !== "active") return -1;
        if (b.status === "active" && a.status !== "active") return 1;
        return new Date(b.createdAt) - new Date(a.createdAt);
    });

    return (
        <div className="min-h-screen bg-base-300">
            <Navbar />

            {/* Header */}
            <div className="relative overflow-hidden">
                <div className="max-w-7xl mx-auto px-6 py-16">
                    <div className="flex items-center justify-between flex-wrap gap-4">
                        <div>
                            <h1 className="text-5xl font-black bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent leading-normal py-2 -my-2">
                                My Interviews
                            </h1>
                            <p className="text-xl text-base-content/60 mt-1">
                                Track your performance and scores from past sessions
                            </p>
                        </div>

                        {/* Join hint banner */}
                        <div className="alert bg-primary/10 border border-primary/30 max-w-sm">
                            <LinkIcon className="w-5 h-5 text-primary shrink-0" />
                            <div>
                                <p className="text-sm font-semibold text-primary">
                                    Ready to join?
                                </p>
                                <p className="text-xs text-base-content/60">
                                    Ask your interviewer to share the session link with you.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-6 pb-16">
                {/* Stats strip */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
                    <div className="card bg-base-100 border border-primary/20">
                        <div className="card-body p-5">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-primary/10 rounded-xl">
                                    <TrophyIcon className="w-5 h-5 text-primary" />
                                </div>
                                <div>
                                    <div className="text-2xl font-black">{sessions.length}</div>
                                    <div className="text-xs text-base-content/60">
                                        Sessions Done
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="card bg-base-100 border border-secondary/20">
                        <div className="card-body p-5">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-secondary/10 rounded-xl">
                                    <TrophyIcon className="w-5 h-5 text-secondary" />
                                </div>
                                <div>
                                    <div className="text-2xl font-black">
                                        {sessions.filter((s) => s.intervieweeRating).length > 0
                                            ? (
                                                sessions
                                                    .filter((s) => s.intervieweeRating)
                                                    .reduce((acc, s) => acc + s.intervieweeRating, 0) /
                                                sessions.filter((s) => s.intervieweeRating).length
                                            ).toFixed(1)
                                            : "—"}
                                    </div>
                                    <div className="text-xs text-base-content/60">Avg Score</div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="card bg-base-100 border border-accent/20 col-span-2 sm:col-span-1">
                        <div className="card-body p-5">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-accent/10 rounded-xl">
                                    <TrophyIcon className="w-5 h-5 text-accent" />
                                </div>
                                <div>
                                    <div className="text-2xl font-black">
                                        {sessions.length > 0
                                            ? Math.max(
                                                ...sessions
                                                    .filter((s) => s.intervieweeRating)
                                                    .map((s) => s.intervieweeRating),
                                                0
                                            ) || "—"
                                            : "—"}
                                    </div>
                                    <div className="text-xs text-base-content/60">Best Score</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sessions grid */}
                <div className="card bg-base-100 border-2 border-accent/20 hover:border-accent/30">
                    <div className="card-body">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 bg-gradient-to-br from-accent to-secondary rounded-xl">
                                <ClockIcon className="w-5 h-5 text-white" />
                            </div>
                            <h2 className="text-2xl font-black">Past Interview Sessions</h2>
                        </div>

                        {isLoading ? (
                            <div className="flex items-center justify-center py-20">
                                <Loader className="w-10 h-10 animate-spin text-primary" />
                            </div>
                        ) : sessions.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {sessions.map((session) => (
                                    <div
                                        key={session._id}
                                        className={`card bg-base-200 border transition-all duration-200 hover:shadow-lg relative overflow-hidden ${session.status === "active"
                                                ? "border-success hover:border-success/60 shadow-success/10"
                                                : "border-base-300 hover:border-primary/30"
                                            }`}
                                    >
                                        {/* Active Session Indicator Ribbon */}
                                        {session.status === "active" && (
                                            <div className="absolute top-0 right-0 bg-success text-success-content text-[10px] font-bold px-3 py-1 rounded-bl-lg tracking-wider uppercase shadow-sm">
                                                Active Now
                                            </div>
                                        )}

                                        <div className="card-body p-5">
                                            {/* Top: icon + problem/type */}
                                            <div className="flex items-start gap-3 mb-4">
                                                <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-gradient-to-br from-primary to-secondary shrink-0">
                                                    {session.type === "technical" ? (
                                                        <Code2Icon className="w-6 h-6 text-white" />
                                                    ) : (
                                                        <BriefcaseIcon className="w-6 h-6 text-white" />
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h3 className="font-bold text-base mb-1 truncate">
                                                        {session.type === "technical"
                                                            ? session.problem
                                                            : `${session.jobRole} Interview`}
                                                    </h3>
                                                    {session.type === "technical" ? (
                                                        <span
                                                            className={`badge badge-sm ${session.difficulty === "easy"
                                                                ? "badge-success"
                                                                : session.difficulty === "medium"
                                                                    ? "badge-warning"
                                                                    : "badge-error"
                                                                }`}
                                                        >
                                                            {session.difficulty}
                                                        </span>
                                                    ) : (
                                                        <span className="badge badge-sm badge-info">
                                                            {session.level} · {session.topics}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Meta */}
                                            <div className="space-y-2 text-sm opacity-70 mb-4">
                                                <div className="flex items-center gap-2">
                                                    <ClockIcon className="w-4 h-4" />
                                                    <span>
                                                        {formatDistanceToNow(new Date(session.createdAt), {
                                                            addSuffix: true,
                                                        })}
                                                    </span>
                                                </div>
                                                {session.host && (
                                                    <div className="flex items-center gap-2">
                                                        <UserIcon className="w-4 h-4" />
                                                        <span>
                                                            Interviewer:{" "}
                                                            <span className="font-medium text-base-content">
                                                                {session.host.name}
                                                            </span>
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Footer Area: Rating or Action */}
                                            {session.status === "active" ? (
                                                <div className="pt-4 border-t border-base-300 mt-2">
                                                    <button
                                                        onClick={() => navigate(`/session/${session._id}`)}
                                                        className="btn btn-success btn-sm w-full gap-2 shadow-sm animate-pulse-slow"
                                                    >
                                                        <LinkIcon className="w-4 h-4" />
                                                        Rejoin Interview
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="flex items-center justify-between pt-3 border-t border-base-300">
                                                    <span className="text-xs font-semibold opacity-60 uppercase">
                                                        Score
                                                    </span>
                                                    {session.intervieweeRating ? (
                                                        <div className="flex items-center gap-2">
                                                            <span
                                                                className={`badge badge-lg font-black ${ratingColor(
                                                                    session.intervieweeRating
                                                                )}`}
                                                            >
                                                                {session.intervieweeRating}/10
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-base-content/40 italic">
                                                            Not rated yet
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-16">
                                <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-accent/20 to-secondary/20 rounded-3xl flex items-center justify-center">
                                    <TrophyIcon className="w-10 h-10 text-accent/50" />
                                </div>
                                <p className="text-lg font-semibold opacity-70 mb-1">
                                    No interviews yet
                                </p>
                                <p className="text-sm opacity-50">
                                    Ask an interviewer to share a session link to get started!
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default IntervieweeDashboardPage;

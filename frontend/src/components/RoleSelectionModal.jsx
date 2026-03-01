import { useState } from "react";
import { useSignIn, useClerk } from "@clerk/clerk-react";
import {
    BriefcaseIcon,
    CodeIcon,
    ArrowRightIcon,
    XIcon,
    LightbulbIcon,
} from "lucide-react";

function RoleSelectionModal({ isOpen, onClose }) {
    const [selected, setSelected] = useState(null);
    const { openSignIn } = useClerk();

    if (!isOpen) return null;

    const handleContinue = () => {
        if (!selected) return;
        // persist choice in localStorage; App.jsx syncs it to DB after sign-in
        localStorage.setItem("pendingRole", selected);
        onClose();
        // open Clerk sign-in overlay
        openSignIn({});
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Modal card */}
            <div className="relative w-full max-w-lg bg-base-100 rounded-3xl shadow-2xl border border-primary/20 overflow-hidden animate-[fadeInUp_0.3s_ease]">
                {/* Gradient top bar */}
                <div className="h-1.5 bg-gradient-to-r from-primary via-secondary to-accent" />

                <div className="p-8">
                    {/* Close button */}
                    <button
                        onClick={onClose}
                        className="absolute top-5 right-5 btn btn-ghost btn-circle btn-sm"
                    >
                        <XIcon className="w-4 h-4" />
                    </button>

                    {/* Logo + heading */}
                    <div className="flex flex-col items-center mb-8">
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center mb-3">
                            <LightbulbIcon
                                className="w-7 h-7 text-yellow-300 drop-shadow-[0_0_8px_rgba(253,224,71,0.8)]"
                                fill="currentColor"
                            />
                        </div>
                        <h2 className="text-2xl font-black">Join HInt as…</h2>
                        <p className="text-base-content/60 text-sm mt-1 text-center">
                            Choose your role to get a personalized experience
                        </p>
                    </div>

                    {/* Role cards */}
                    <div className="grid grid-cols-2 gap-4 mb-6">
                        {/* Interviewer */}
                        <button
                            onClick={() => setSelected("interviewer")}
                            className={`group relative flex flex-col items-center text-center gap-3 p-6 rounded-2xl border-2 transition-all duration-200 ${selected === "interviewer"
                                    ? "border-primary bg-primary/10 shadow-lg shadow-primary/20 scale-[1.02]"
                                    : "border-base-300 bg-base-200 hover:border-primary/50 hover:bg-primary/5"
                                }`}
                        >
                            {selected === "interviewer" && (
                                <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                                    <svg
                                        className="w-3 h-3 text-white"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth={3}
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M5 13l4 4L19 7"
                                        />
                                    </svg>
                                </div>
                            )}
                            <div
                                className={`w-14 h-14 rounded-xl flex items-center justify-center transition-colors ${selected === "interviewer"
                                        ? "bg-gradient-to-br from-primary to-secondary"
                                        : "bg-base-300 group-hover:bg-primary/20"
                                    }`}
                            >
                                <BriefcaseIcon
                                    className={`w-7 h-7 ${selected === "interviewer"
                                            ? "text-white"
                                            : "text-base-content/60"
                                        }`}
                                />
                            </div>
                            <div>
                                <p className="font-black text-base">Interviewer</p>
                                <p className="text-xs text-base-content/50 mt-0.5 leading-relaxed">
                                    Create sessions, generate problems & rate candidates
                                </p>
                            </div>
                        </button>

                        {/* Interviewee */}
                        <button
                            onClick={() => setSelected("interviewee")}
                            className={`group relative flex flex-col items-center text-center gap-3 p-6 rounded-2xl border-2 transition-all duration-200 ${selected === "interviewee"
                                    ? "border-secondary bg-secondary/10 shadow-lg shadow-secondary/20 scale-[1.02]"
                                    : "border-base-300 bg-base-200 hover:border-secondary/50 hover:bg-secondary/5"
                                }`}
                        >
                            {selected === "interviewee" && (
                                <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-secondary flex items-center justify-center">
                                    <svg
                                        className="w-3 h-3 text-white"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth={3}
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M5 13l4 4L19 7"
                                        />
                                    </svg>
                                </div>
                            )}
                            <div
                                className={`w-14 h-14 rounded-xl flex items-center justify-center transition-colors ${selected === "interviewee"
                                        ? "bg-gradient-to-br from-secondary to-accent"
                                        : "bg-base-300 group-hover:bg-secondary/20"
                                    }`}
                            >
                                <CodeIcon
                                    className={`w-7 h-7 ${selected === "interviewee"
                                            ? "text-white"
                                            : "text-base-content/60"
                                        }`}
                                />
                            </div>
                            <div>
                                <p className="font-black text-base">Interviewee</p>
                                <p className="text-xs text-base-content/50 mt-0.5 leading-relaxed">
                                    Join interview sessions via a link & track your scores
                                </p>
                            </div>
                        </button>
                    </div>

                    {/* Note */}
                    <p className="text-center text-xs text-base-content/40 mb-5">
                        You can switch roles at any time from your profile menu
                    </p>

                    {/* CTA */}
                    <button
                        onClick={handleContinue}
                        disabled={!selected}
                        className="btn btn-primary w-full rounded-xl btn-lg"
                    >
                        Continue
                        <ArrowRightIcon className="w-5 h-5" />
                    </button>
                </div>
            </div>

            <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px) scale(0.96); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
        </div>
    );
}

export default RoleSelectionModal;

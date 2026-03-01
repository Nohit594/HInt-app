import { useState } from "react";
import { StarIcon, XIcon, TrophyIcon } from "lucide-react";
import { useRateSession } from "../hooks/useSessions";
import { useNavigate } from "react-router";

function RatingModal({ isOpen, sessionId, candidateName, onClose }) {
    const [selectedRating, setSelectedRating] = useState(0);
    const [hovered, setHovered] = useState(0);
    const navigate = useNavigate();
    const rateSessionMutation = useRateSession();

    if (!isOpen) return null;

    const handleSubmit = () => {
        if (!selectedRating) return;
        rateSessionMutation.mutate(
            { id: sessionId, rating: selectedRating },
            {
                onSuccess: () => {
                    navigate("/dashboard");
                },
            }
        );
    };

    const displayRating = hovered || selectedRating;

    const ratingLabels = {
        1: "Very Poor",
        2: "Poor",
        3: "Below Average",
        4: "Average",
        5: "Satisfactory",
        6: "Good",
        7: "Very Good",
        8: "Excellent",
        9: "Outstanding",
        10: "Exceptional! 🎉",
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="relative w-full max-w-md bg-base-100 rounded-3xl shadow-2xl border border-primary/20 overflow-hidden animate-[fadeInUp_0.3s_ease]">
                {/* Header gradient bar */}
                <div className="h-1.5 bg-gradient-to-r from-primary via-secondary to-accent" />

                <div className="p-8">
                    {/* Icon */}
                    <div className="flex justify-center mb-4">
                        <div className="w-16 h-16 bg-gradient-to-br from-primary/20 to-secondary/20 rounded-2xl flex items-center justify-center">
                            <TrophyIcon className="w-8 h-8 text-primary" />
                        </div>
                    </div>

                    {/* Title */}
                    <h2 className="text-2xl font-black text-center mb-1">
                        Rate the Candidate
                    </h2>
                    <p className="text-center text-base-content/60 text-sm mb-8">
                        How did{" "}
                        <span className="font-semibold text-base-content">
                            {candidateName || "the candidate"}
                        </span>{" "}
                        perform?
                    </p>

                    {/* Star Rating */}
                    <div className="flex justify-center gap-2 mb-3">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((star) => (
                            <button
                                key={star}
                                onClick={() => setSelectedRating(star)}
                                onMouseEnter={() => setHovered(star)}
                                onMouseLeave={() => setHovered(0)}
                                className="transition-transform hover:scale-125 duration-150"
                            >
                                <StarIcon
                                    className={`w-7 h-7 transition-colors duration-150 ${star <= displayRating
                                            ? "text-yellow-400 fill-yellow-400"
                                            : "text-base-content/20"
                                        }`}
                                />
                            </button>
                        ))}
                    </div>

                    {/* Rating label */}
                    <div className="text-center mb-8 h-6">
                        {displayRating > 0 && (
                            <span className="text-lg font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                                {displayRating}/10 — {ratingLabels[displayRating]}
                            </span>
                        )}
                    </div>

                    {/* Buttons */}
                    <div className="flex gap-3">
                        <button
                            onClick={onClose}
                            className="btn btn-ghost flex-1 rounded-xl"
                            disabled={rateSessionMutation.isPending}
                        >
                            <XIcon className="w-4 h-4" />
                            Skip
                        </button>
                        <button
                            onClick={handleSubmit}
                            disabled={!selectedRating || rateSessionMutation.isPending}
                            className="btn btn-primary flex-1 rounded-xl"
                        >
                            {rateSessionMutation.isPending ? (
                                <span className="loading loading-spinner loading-sm" />
                            ) : (
                                <>
                                    <StarIcon className="w-4 h-4 fill-current" />
                                    Submit Rating
                                </>
                            )}
                        </button>
                    </div>

                    <p className="text-center text-xs text-base-content/40 mt-4">
                        The candidate will see this score on their dashboard
                    </p>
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

export default RatingModal;

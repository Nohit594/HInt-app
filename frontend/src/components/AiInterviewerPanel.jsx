import { useState, useEffect, useRef } from "react";
import { MicIcon, SendIcon, CheckCircleIcon } from "lucide-react";
import { useSendAiMessage } from "../hooks/useSessions";

function AiInterviewerPanel({ session, isHost, channel }) {
    const [history, setHistory] = useState([]);
    const [transcript, setTranscript] = useState("");
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [selectedVoice, setSelectedVoice] = useState("female");

    // Host Custom Input State
    const [hostInput, setHostInput] = useState("");

    const sendAiMutation = useSendAiMessage();
    const messagesEndRef = useRef(null);

    const autoScroll = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        autoScroll();
    }, [history]);

    // Listen for events from Interviewee's hidden component
    useEffect(() => {
        if (!channel) return;

        const handleCandidateAnswer = (event) => {
            if (event.userId !== session?.host?.clerkId) {
                // We received the text spoken by the candidate remotely
                setHistory(prev => [...prev, { role: "user", text: `Candidate: ${event.text}` }]);
            }
        };

        channel.on("candidate_answer", handleCandidateAnswer);

        return () => {
            channel.off("candidate_answer", handleCandidateAnswer);
        };
    }, [channel, session?.host?.clerkId]); // Removed history dependency

    const triggerRemoteSpeak = (text) => {
        setIsSpeaking(true);
        if (channel) {
            channel.sendEvent({
                type: "ai_speak",
                text: text,
                voice: selectedVoice,
            });
        }

        // Mock speaking duration for UI animation (assume ~150 words per min = 2.5 words per sec = 400ms per word)
        const wordCount = text.split(" ").length;
        const estimatedMs = Math.max(wordCount * 400, 2000);

        setTimeout(() => {
            setIsSpeaking(false);
            if (channel) channel.sendEvent({ type: "ai_evaluate_end" });
        }, estimatedMs);
    };

    const handleHostCustomSubmit = () => {
        if (!hostInput.trim()) return;

        const userMessage = hostInput;
        const newHistory = [...history, { role: "user", text: userMessage }];
        setHistory(newHistory);
        setHostInput("");
        setIsSpeaking(false);

        sendAiMutation.mutate(
            { id: session._id, data: { message: userMessage, history: history } },
            {
                onSuccess: (data) => {
                    setHistory((prev) => [...prev, { role: "model", text: data.nextQuestion }]);
                    // Voice is played only when the interviewer clicks the Mic button
                },
            }
        );
    };

    return (
        <div className="flex w-full h-full gap-4 overflow-hidden min-h-0">
            {/* Central Interview Panel */}
            <div className="flex-1 flex flex-col bg-base-200 rounded-2xl shadow-xl overflow-hidden min-h-0 relative">
                {/* Header */}
                <div className="bg-base-300 p-4 flex items-center justify-between z-10 shrink-0">
                    <div>
                        <h2 className="text-xl font-bold">AI Interviewer Dashboard (Host Only)</h2>
                        <p className="text-sm opacity-70">
                            {session.level} {session.jobRole}
                        </p>
                    </div>
                </div>


                {/* Chat History & Input Area */}
                <div className="bg-base-100 flex-1 border-t border-base-300 flex flex-col relative z-10 overflow-hidden min-h-0">
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-base-100 min-h-0">
                        {history.map((msg, idx) => (
                            <div key={idx} className={`chat ${msg.role === 'user' ? 'chat-end' : 'chat-start'}`}>
                                <div className={`chat-bubble max-w-[85%] whitespace-pre-wrap text-[15px] leading-relaxed shadow-sm ${msg.role === 'user' ? 'chat-bubble-secondary' : 'chat-bubble-primary'}`}>
                                    {msg.text}
                                </div>
                                {msg.role === 'model' && (
                                    <div className="chat-footer mt-2">
                                        <button
                                            onClick={() => triggerRemoteSpeak(msg.text)}
                                            className="btn btn-xs btn-outline btn-primary gap-1"
                                            disabled={isSpeaking}
                                        >
                                            <MicIcon className="w-3 h-3" />
                                            Speak Question
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}
                        <div ref={messagesEndRef} />
                    </div>

                    <div className="p-4 border-t border-base-300 bg-base-200/30 flex flex-col gap-3">
                        <div className="flex justify-between items-center text-sm font-bold text-primary px-1">
                            <span>Host Controls: Send Custom Question to Interviewee</span>
                            <div className="flex items-center gap-2 bg-base-100 p-1 px-2 rounded-full border border-base-300">
                                <span className="text-xs text-base-content/70 font-normal">Voice:</span>
                                <select
                                    className="select select-ghost select-xs text-xs font-semibold focus:outline-none"
                                    value={selectedVoice}
                                    onChange={(e) => setSelectedVoice(e.target.value)}
                                >
                                    <option value="female">Female</option>
                                    <option value="male">Male</option>
                                </select>
                            </div>
                        </div>
                        <div className="flex items-end gap-3">
                            <textarea
                                className="textarea textarea-bordered flex-1 resize-y min-h-[60px] max-h-[200px] p-3 text-[14px] shadow-inner focus:border-secondary focus:ring-1 focus:ring-secondary"
                                placeholder="Type a specific question or prompt. The AI voice will speak it to the candidate..."
                                value={hostInput}
                                onChange={(e) => setHostInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        handleHostCustomSubmit();
                                    }
                                }}
                            />
                            <button
                                onClick={handleHostCustomSubmit}
                                className="btn btn-circle btn-lg btn-secondary shadow-md shadow-secondary/20"
                                disabled={!hostInput.trim() || isSpeaking}
                                title="Send Question via AI Voice"
                            >
                                <SendIcon className="size-6" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default AiInterviewerPanel;

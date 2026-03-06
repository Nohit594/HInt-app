import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

function IntervieweeAgentSync({ channel, user, onAiSpeak }) {
    const recognitionRef = useRef(null);
    const synthesisRef = useRef(window.speechSynthesis);
    const [isTranscribing, setIsTranscribing] = useState(false);

    // Initialize Speech Recognition for the Interviewee
    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            const recognition = new SpeechRecognition();
            recognition.continuous = true;
            recognition.interimResults = false; // Only send final results
            recognition.lang = "en-US";

            recognition.onresult = (event) => {
                let finalTranscript = "";
                for (let i = event.resultIndex; i < event.results.length; i++) {
                    if (event.results[i].isFinal) {
                        finalTranscript += event.results[i][0].transcript;
                    }
                }

                if (finalTranscript.trim() && channel) {
                    // Send the finalized transcribed sentence to the Host
                    channel.sendEvent({
                        type: "candidate_answer",
                        text: finalTranscript.trim(),
                        userId: user?.id,
                    });
                }
            };

            recognition.onerror = (event) => {
                // If it fails (e.g., no-speech), we just quietly restart it later
                setIsTranscribing(false);
            };

            recognition.onend = () => {
                // Keep it continuously running until unmounted, but avoid rapid restart loops
                setIsTranscribing(false);
                setTimeout(() => {
                    if (recognitionRef.current) {
                        try {
                            recognitionRef.current.start();
                            setIsTranscribing(true);
                        } catch (e) {
                            // Ignored (already started in another event loop)
                        }
                    }
                }, 1000);
            };

            recognitionRef.current = recognition;

            // Start listening immediately
            try {
                recognition.start();
                setIsTranscribing(true);
            } catch (e) {
                console.error("Failed to start speech recognition initially", e);
            }
        }

        return () => {
            if (recognitionRef.current) {
                recognitionRef.current.stop();
                recognitionRef.current = null;
            }
            if (synthesisRef.current) {
                synthesisRef.current.cancel();
            }
        };
    }, [channel, user?.id]);

    // Listen for AI speech requests from the Host
    useEffect(() => {
        if (!channel) return;

        const handleAiSpeak = (event) => {
            if (event.user?.id !== user?.id && event.text) {
                // Pass text up to SessionPage for subtitles
                if (onAiSpeak) {
                    onAiSpeak(event.text);
                }
                // Pause recognition while AI speaks to avoid feedback loop transcribing AI voice
                if (recognitionRef.current && isTranscribing) {
                    recognitionRef.current.abort();
                    setIsTranscribing(false);
                }

                if (synthesisRef.current) {
                    synthesisRef.current.cancel(); // Stop any current speaking
                    const utterance = new SpeechSynthesisUtterance(event.text);

                    const voices = synthesisRef.current.getVoices();

                    let selectedVoiceObj = null;
                    const voicePref = event.voice || "female";

                    if (voicePref === "female") {
                        // Try to find a standard female Google voice
                        selectedVoiceObj = voices.find(v => v.name.includes("Google") && v.name.includes("Female") && v.lang.includes("en")) ||
                            voices.find(v => v.name.includes("Google US English")) ||
                            voices.find(v => v.name.includes("Google UK English Female")) ||
                            voices.find(v => v.name.includes("Female") && v.lang.includes("en")) ||
                            voices.find(v => v.name.includes("Zira")); // Windows fallback

                    } else if (voicePref === "male") {
                        // Try to find a standard male voice
                        selectedVoiceObj = voices.find(v => v.name.includes("Google") && v.name.includes("Male") && v.lang.includes("en")) ||
                            voices.find(v => v.name.includes("Google UK English Male")) ||
                            voices.find(v => v.name.includes("Male") && v.lang.includes("en")) ||
                            voices.find(v => v.name.includes("David")); // Windows fallback
                    }

                    // Fallback to any english voice if specific gender not found
                    if (!selectedVoiceObj) {
                        selectedVoiceObj = voices.find(v => v.lang.includes("en"));
                    }

                    if (selectedVoiceObj) utterance.voice = selectedVoiceObj;

                    utterance.onend = () => {
                        // Restart recognition after speaking finishes
                        if (recognitionRef.current) {
                            try {
                                recognitionRef.current.start();
                                setIsTranscribing(true);
                            } catch (e) {
                                // Ignore already started error
                            }
                        }
                    };

                    synthesisRef.current.speak(utterance);
                }
            }
        };

        const handleAiEvaluateEnd = (event) => {
            if (event.user?.id !== user?.id) {
                // The interview ended or advanced
                toast.success("AI feedback captured.");
            }
        };

        channel.on("ai_speak", handleAiSpeak);
        channel.on("ai_evaluate_end", handleAiEvaluateEnd);

        return () => {
            channel.off("ai_speak", handleAiSpeak);
            channel.off("ai_evaluate_end", handleAiEvaluateEnd);
        };
    }, [channel, user?.id, isTranscribing]);

    // Return absolutely nothing visible
    return null;
}

export default IntervieweeAgentSync;

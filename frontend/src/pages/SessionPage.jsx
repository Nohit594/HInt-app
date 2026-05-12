import { useUser } from "@clerk/clerk-react";
import { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router";
import { useEndSession, useJoinSession, useSessionById, useDeleteSession } from "../hooks/useSessions";
import { useCurrentUser, useUpdateUserRole } from "../hooks/useUser";
import RatingModal from "../components/RatingModal";
import { PROBLEMS } from "../data/problems";
import { executeCode } from "../lib/piston";
import axiosInstance from "../lib/axios";
import Navbar from "../components/Navbar";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { getDifficultyBadgeClass } from "../lib/utils";
import { Loader2Icon, LogOutIcon, PhoneOffIcon, Trash2Icon, ShieldAlertIcon, Maximize2Icon, Share2Icon, CheckIcon } from "lucide-react";
import CodeEditorPanel from "../components/CodeEditorPanel";
import OutputPanel from "../components/OutputPanel";

import AiInterviewerPanel from "../components/AiInterviewerPanel";
import IntervieweeAgentSync from "../components/IntervieweeAgentSync";
import useStreamClient from "../hooks/useStreamClient";
import { StreamCall, StreamVideo } from "@stream-io/video-react-sdk";
import VideoCallUI from "../components/VideoCallUI";

import toast from "react-hot-toast";
import confetti from "canvas-confetti";

function SessionPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useUser();
  const [output, setOutput] = useState(null);
  const [isRunning, setIsRunning] = useState(false);

  // Anti-cheat state (candidate only)
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showCopyWarning, setShowCopyWarning] = useState(false);
  const [currentAiQuestion, setCurrentAiQuestion] = useState("");

  // Anti-cheat state (host tracking)
  const [candidateFullscreen, setCandidateFullscreen] = useState(true);
  const [candidateTabSwitches, setCandidateTabSwitches] = useState(0);

  const { data: sessionData, isLoading: loadingSession, refetch } = useSessionById(id);

  const joinSessionMutation = useJoinSession();
  const endSessionMutation = useEndSession();
  const deleteSessionMutation = useDeleteSession();
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const { data: currentUserData } = useCurrentUser();
  const updateRoleMutation = useUpdateUserRole();
  const myRole = currentUserData?.user?.role;

  const session = sessionData?.session;
  const isHost = session?.host?.clerkId === user?.id;
  const isParticipant = session?.participant?.clerkId === user?.id;

  const { call, channel, chatClient, isInitializingCall, streamClient } = useStreamClient(
    session,
    loadingSession,
    isHost,
    isParticipant
  );

  const [dynamicProblemData, setDynamicProblemData] = useState(null);

  // Fetch the problem from the session endpoint — works for both host and interviewee
  useEffect(() => {
    if (!session?.problem || !id) return;
    const fetchSessionProblem = async () => {
      try {
        const res = await axiosInstance.get(`/sessions/${id}/problem`);
        if (res.data.success && res.data.problem) {
          setDynamicProblemData(res.data.problem);
        }
      } catch (err) {
        console.error("Error fetching session problem:", err);
      }
    };
    fetchSessionProblem();
  }, [session?.problem, id]);

  // find the problem data based on session problem title or id (static problems as fallback)
  const problemData = dynamicProblemData ||
    (session?.problem
      ? Object.values(PROBLEMS).find((p) => p.title === session.problem || p.id === session.problem)
      : null);

  // localStorage key for this session
  const storageKey = `hint_session_${id}`;

  const [selectedLanguage, setSelectedLanguage] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return JSON.parse(saved).language || "java";
    } catch (_) { }
    return "java";
  });

  const [code, setCode] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return JSON.parse(saved).code || "";
    } catch (_) { }
    return "";
  });

  // Real-time tracking to prevent infinite loops when receiving events
  const isRemoteUpdate = useRef(false);

  // Listen for incoming code sync events
  useEffect(() => {
    if (!channel) return;

    const handleCodeSync = (event) => {
      if (event.user?.id !== user?.id) {
        isRemoteUpdate.current = true;
        setCode(event.code);
        setSelectedLanguage(event.language);
      }
    };

    const handleExecutionSync = (event) => {
      if (event.user?.id !== user?.id) {
        setOutput(event.result);
        if (event.passed) {
          triggerConfetti();
          toast.success("The other participant passed the tests!");
        } else {
          toast("Participant ran the code.", { icon: "👀" });
        }
      }
    };

    channel.on("code_sync", handleCodeSync);
    channel.on("test_execution_sync", handleExecutionSync);
    return () => {
      channel.off("code_sync", handleCodeSync);
      channel.off("test_execution_sync", handleExecutionSync);
    };
  }, [channel, user?.id]);

  // Listen for incoming confetti events
  useEffect(() => {
    if (!channel) return;

    const handleConfetti = (event) => {
      if (event.user?.id !== user?.id) {
        triggerConfetti();
        toast.success("The other participant passed the tests!");
      }
    };

    const handleAntiCheat = (event) => {
      if (isHost && event.user?.id !== user?.id) {
        if (event.violation === "fullscreen_exit") {
          setCandidateFullscreen(false);
          toast.error(`⚠️ Anti-Cheat Alert: Candidate exited fullscreen mode!`, { duration: 5000 });
        } else if (event.violation === "fullscreen_enter") {
          setCandidateFullscreen(true);
          toast.success(`Candidate returned to fullscreen mode.`);
        } else if (event.violation === "tab_switch") {
          setCandidateTabSwitches((prev) => prev + 1);
          toast.error(`⚠️ Anti-Cheat Alert: Candidate switched tabs!`, { duration: 5000 });
        }
      }
    };

    const handleSyncState = (event) => {
      if (isHost && event.user?.id !== user?.id) {
        setCandidateFullscreen(event.isFullscreen);
        setCandidateTabSwitches(event.tabSwitchCount);
      }
    };

    channel.on("confetti", handleConfetti);
    channel.on("anticheat_violation", handleAntiCheat);
    channel.on("sync_anticheat_state", handleSyncState);

    return () => {
      channel.off("confetti", handleConfetti);
      channel.off("anticheat_violation", handleAntiCheat);
      channel.off("sync_anticheat_state", handleSyncState);
    };
  }, [channel, user?.id, isHost]);

  // Candidate heartbeat to sync state to host
  useEffect(() => {
    if (!channel || !isParticipant) return;

    const intervalId = setInterval(() => {
      channel.sendEvent({
        type: "sync_anticheat_state",
        isFullscreen: !!document.fullscreenElement,
        tabSwitchCount: tabSwitchCount,
      });
    }, 3000);

    return () => clearInterval(intervalId);
  }, [channel, isParticipant, tabSwitchCount]);

  // Persist code + language to localStorage on every change
  useEffect(() => {
    if (!id) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ code, language: selectedLanguage }));
    } catch (_) { }
  }, [code, selectedLanguage, id, storageKey]);

  // Broadcast local changes
  useEffect(() => {
    if (!channel || !code) return;

    // If the change came from someone else, reset flag and do not broadcast
    if (isRemoteUpdate.current) {
      isRemoteUpdate.current = false;
      return;
    }

    // Debounce to avoid spamming events on every keystroke
    const timeoutId = setTimeout(() => {
      channel.sendEvent({
        type: "code_sync",
        code,
        language: selectedLanguage,
      });
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [code, selectedLanguage, channel]);

  const [hasAttemptedJoin, setHasAttemptedJoin] = useState(false);

  // auto-join session if user is not already a participant and not the host
  useEffect(() => {
    if (!session || !user || loadingSession || hasAttemptedJoin) return;
    if (isHost) return;
    if (myRole === undefined) return;

    // Already a participant — nothing more to do
    if (isParticipant) return;

    // Don't auto-join if they are an interviewer (the UI block below will handle them)
    if (myRole === "interviewer") return;

    setHasAttemptedJoin(true);
    joinSessionMutation.mutate(id, {
      onSuccess: refetch,
      onError: (err) => {
        const status = err?.response?.status;
        if (status === 409) {
          // Session already full — refetch to check if we're already the participant
          refetch();
        } else if (status !== 403) {
          // 403 is handled by the UI block below
          toast.error("Could not join session.");
          navigate("/dashboard");
        }
      }
    });
  }, [session, user, loadingSession, isHost, isParticipant, id, joinSessionMutation, refetch, hasAttemptedJoin, navigate, myRole]);

  // redirect the "participant" when session ends
  useEffect(() => {
    if (!session || loadingSession) return;

    if (session.status === "completed") {
      // Clear persisted code when session ends
      try { localStorage.removeItem(storageKey); } catch (_) { }
      if (isParticipant) navigate("/interviewee-dashboard");
      else navigate("/dashboard");
    }
  }, [session, loadingSession, navigate, isParticipant]);

  // update code when problem loads — only if nothing was saved in localStorage
  useEffect(() => {
    if (problemData && !code) {
      setCode(problemData.starterCode?.[selectedLanguage] || "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [problemData]);

  // ─── ANTI-CHEAT: Fullscreen enforcement (candidate only) ───────────────────
  useEffect(() => {
    if (!isParticipant || loadingSession) return;

    const requestFs = () => {
      const el = document.documentElement;
      if (el.requestFullscreen) el.requestFullscreen();
    };

    const handleFsChange = () => {
      const inFs = !!document.fullscreenElement;
      setIsFullscreen(inFs);
      if (!inFs) {
        toast("⚠️ Fullscreen exited! Please return to fullscreen.", {
          icon: "🛡️",
          duration: 5000,
        });

        // Broadcast to host
        if (channel) {
          channel.sendEvent({
            type: "anticheat_violation",
            violation: "fullscreen_exit",
          });
        }
      } else {
        // Broadcast to host that candidate re-entered fullscreen
        if (channel) {
          channel.sendEvent({
            type: "anticheat_violation",
            violation: "fullscreen_enter",
          });
        }
      }
    };

    requestFs();
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, [isParticipant, loadingSession, channel]);

  // ─── ANTI-CHEAT: Tab-switch detection (candidate only) ─────────────────────
  useEffect(() => {
    if (!isParticipant) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setTabSwitchCount((prev) => prev + 1);

        toast.error(`⚠️ Tab switch detected!`, {
          duration: 5000,
        });

        // Broadcast to host
        if (channel) {
          channel.sendEvent({
            type: "anticheat_violation",
            violation: "tab_switch",
          });
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [isParticipant, channel]);

  // ─── ANTI-CHEAT: Disable copy/paste on the page for candidates ─────────────
  useEffect(() => {
    if (!isParticipant) return;

    const handleCopyPaste = (e) => {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      setShowCopyWarning(true);
      setTimeout(() => setShowCopyWarning(false), 3000);
    };

    document.addEventListener("copy", handleCopyPaste, true);
    document.addEventListener("paste", handleCopyPaste, true);
    document.addEventListener("cut", handleCopyPaste, true);
    return () => {
      document.removeEventListener("copy", handleCopyPaste, true);
      document.removeEventListener("paste", handleCopyPaste, true);
      document.removeEventListener("cut", handleCopyPaste, true);
    };
  }, [isParticipant]);

  const handleLanguageChange = (e) => {
    const newLang = e.target.value;
    setSelectedLanguage(newLang);
    // use problem-specific starter code
    const starterCode = problemData?.starterCode?.[newLang] || "";
    setCode(starterCode);
    setOutput(null);
  };

  const triggerConfetti = () => {
    confetti({
      particleCount: 80,
      spread: 250,
      origin: { x: 0.2, y: 0.6 },
    });

    confetti({
      particleCount: 80,
      spread: 250,
      origin: { x: 0.8, y: 0.6 },
    });
  };

  const normalizeOutput = (output) => {
    return output
      .trim()
      .split("\n")
      .map((line) =>
        line
          .trim()
          .replace(/\[\s+/g, "[")
          .replace(/\s+\]/g, "]")
          .replace(/\s*,\s*/g, ",")
      )
      .filter((line) => line.length > 0)
      .join("\n");
  };

  const checkIfTestsPassed = (actualOutput, expectedOutput) => {
    const normalizedActual = normalizeOutput(actualOutput);
    const normalizedExpected = normalizeOutput(expectedOutput);
    return normalizedActual == normalizedExpected;
  };

  const handleRunCode = async () => {
    setIsRunning(true);
    setOutput(null);

    const result = await executeCode(selectedLanguage, code);
    setOutput(result);
    setIsRunning(false);

    if (result.success && problemData) {
      const expectedOutput = problemData.expectedOutput[selectedLanguage];
      const testsPassed = checkIfTestsPassed(result.output, expectedOutput);

      if (testsPassed) {
        triggerConfetti();
        toast.success("All tests passed! Great job!");

        // Broadcast success to the other participant
        if (channel) {
          channel.sendEvent({
            type: "test_execution_sync",
            result: result,
            passed: true
          });
        }
      } else {
        toast.error("Tests failed. Check your output!");

        // Broadcast test failure to the other participant
        if (channel) {
          channel.sendEvent({
            type: "test_execution_sync",
            result: result,
            passed: false
          });
        }
      }
    } else if (!result.success) {
      toast.error("Code execution failed!");

      // Broadcast execution error
      if (channel) {
        channel.sendEvent({
          type: "test_execution_sync",
          result: result,
          passed: false
        });
      }
    }
  };

  const handleEndSession = () => {
    // Show rating modal — it will rate + end in one step
    setShowRatingModal(true);
  };

  const handleShareSession = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      setLinkCopied(true);
      toast.success("Session link copied to clipboard!");
      setTimeout(() => setLinkCopied(false), 2500);
    }).catch(() => {
      // Fallback for browsers without clipboard API
      const input = document.createElement("input");
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      toast.success("Session link copied!");
    });
  };

  const handleDeleteSession = async () => {
    if (confirm("Are you sure you want to completely delete this session? This action cannot be undone.")) {
      try {
        if (session.status === "active") {
          await endSessionMutation.mutateAsync(id);
        }
        await deleteSessionMutation.mutateAsync(id);
        navigate("/dashboard");
      } catch (error) {
        // error toasts already handled in hooks
        console.error("Failed to delete", error);
      }
    }
  };

  // ─── SYNCHRONOUS ROLE BLOCK ──────────────────────────────────────────
  // If the user is an interviewer but NOT the host, completely block rendering the session
  if (myRole === "interviewer" && !isHost) {
    return (
      <div className="h-screen bg-base-100 flex flex-col overflow-hidden">
        <Navbar />
        <div className="flex-1 flex items-center justify-center bg-base-200/50 p-4">
          <div className="bg-base-100 border border-base-300 rounded-2xl shadow-2xl p-8 max-w-sm w-full text-center animate-in fade-in zoom-in duration-300">
            <div className="w-14 h-14 rounded-full bg-warning/20 flex items-center justify-center mx-auto mb-4">
              <ShieldAlertIcon className="size-7 text-warning" />
            </div>
            <h2 className="text-xl font-bold text-base-content mb-2">Interviewer Role Detected</h2>
            <p className="text-base-content/70 text-sm mb-6">
              Two interviewers are not allowed in one session.<br />
              Switch to <span className="font-semibold text-secondary">Interviewee</span> to join this session.
            </p>
            <div className="flex flex-col gap-3">
              <button
                className="btn btn-secondary w-full"
                disabled={updateRoleMutation.isPending || joinSessionMutation.isPending}
                onClick={() => {
                  updateRoleMutation.mutate("interviewee", {
                    onSuccess: () => {
                      // The component will re-render with myRole="interviewee"
                      // and the auto-join effect will pick it up automatically.
                      setHasAttemptedJoin(false);
                      // Force a full reload to clear any stale state
                      window.location.reload();
                    },
                  });
                }}
              >
                {(updateRoleMutation.isPending || joinSessionMutation.isPending) ? (
                  <Loader2Icon className="size-4 animate-spin" />
                ) : null}
                Switch to Interviewee &amp; Join
              </button>
              <button
                className="btn btn-ghost btn-sm text-base-content/50"
                onClick={() => navigate("/dashboard")}
              >
                Cancel — Go to Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-base-100 flex flex-col overflow-hidden">
      <Navbar />

      {/* ─── ANTI-CHEAT WARNING BANNERS ───────────────────────────────────── */}
      {isParticipant && (
        <>
          {/* Fullscreen exited banner */}
          {!isFullscreen && !loadingSession && (
            <div className="bg-error/90 text-error-content px-4 py-2 flex items-center justify-between gap-4 text-sm font-medium z-50">
              <div className="flex items-center gap-2">
                <ShieldAlertIcon className="size-4 shrink-0" />
                <span>Anti-cheat: Fullscreen is required during this interview.</span>
              </div>
              <button
                className="btn btn-xs btn-error-content border border-error-content/40 gap-1"
                onClick={() => document.documentElement.requestFullscreen?.()}
              >
                <Maximize2Icon className="size-3" />
                Re-enter Fullscreen
              </button>
            </div>
          )}

          {/* Tab switch count banner */}
          {tabSwitchCount > 0 && (
            <div className="bg-warning/90 text-warning-content px-4 py-1.5 flex items-center gap-2 text-sm font-medium z-50">
              <ShieldAlertIcon className="size-4 shrink-0" />
              <span>Tab switch violations: <strong>{tabSwitchCount}</strong>. This is being recorded.</span>
            </div>
          )}

          {/* Copy-paste warning */}
          {showCopyWarning && (
            <div className="bg-error text-error-content px-4 py-1.5 flex items-center gap-2 text-sm font-medium z-50 animate-pulse">
              <ShieldAlertIcon className="size-4 shrink-0" />
              <span>Copy/paste is disabled during this interview.</span>
            </div>
          )}
        </>
      )}

      {isHost && (
        <>
          {/* Host view: Fullscreen exited banner */}
          {!candidateFullscreen && !loadingSession && (
            <div className="bg-error/90 text-error-content px-4 py-2 flex items-center justify-between gap-4 text-sm font-medium z-50">
              <div className="flex items-center gap-2">
                <ShieldAlertIcon className="size-4 shrink-0" />
                <span>Anti-cheat: Candidate is currently outside of fullscreen mode.</span>
              </div>
            </div>
          )}

          {/* Host view: Tab switch count banner */}
          {candidateTabSwitches > 0 && (
            <div className="bg-warning/90 text-warning-content px-4 py-1.5 flex items-center gap-2 text-sm font-medium z-50">
              <ShieldAlertIcon className="size-4 shrink-0" />
              <span>Candidate tab switch violations: <strong>{candidateTabSwitches}</strong></span>
            </div>
          )}
        </>
      )}

      <div className="flex-1 min-h-0 overflow-hidden">
        <PanelGroup direction="horizontal" key={session?.type || "loading"} className="h-full">
          {/* LEFT PANEL - CODE EDITOR / MANAGERIAL AI */}
          <Panel defaultSize={session?.type === "managerial" ? 75 : 50} minSize={30}>
            {session?.type === "managerial" ? (
              <div className="h-full w-full p-4 flex flex-col items-center justify-center overflow-hidden bg-base-100 min-h-0">
                {isHost ? (
                  <AiInterviewerPanel session={session} isHost={isHost} channel={channel} />
                ) : (
                  <div className="text-center p-8 bg-base-200 rounded-2xl shadow-xl max-w-lg w-full border border-base-300 transform scale-95 origin-center">
                    <div className="w-20 h-20 mx-auto bg-primary/20 rounded-full flex items-center justify-center mb-6 animate-pulse">
                      <div className="w-14 h-14 bg-primary rounded-full flex items-center justify-center">
                        <span className="text-2xl">🎙️</span>
                      </div>
                    </div>
                    <h2 className="text-2xl font-bold mb-3 text-base-content">Interview in Progress</h2>
                    <p className="text-base-content/80 text-base leading-relaxed">
                      Please look at the camera and speak clearly when answering the interviewer's questions.
                    </p>
                    <IntervieweeAgentSync
                      channel={channel}
                      user={user}
                      onAiSpeak={(text) => {
                        setCurrentAiQuestion(text);
                        // Hide subtitle after 15 seconds or when a new one arrives
                        setTimeout(() => setCurrentAiQuestion(""), 15000);
                      }}
                    />

                    {/* AI Subtitle UI for Candidate inline in the panel */}
                    {currentAiQuestion && (
                      <div className="mt-8 bg-base-300/80 backdrop-blur-md rounded-xl p-4 shadow-lg border border-primary/20 animate-fade-in-up text-left">
                        <h4 className="text-primary font-bold text-xs tracking-wider uppercase mb-1 flex items-center gap-2">
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                          </span>
                          AI Asked:
                        </h4>
                        <p className="text-sm leading-relaxed text-base-content font-medium italic">"{currentAiQuestion}"</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <PanelGroup direction="vertical">
                {/* PROBLEM DSC PANEL */}
                <Panel defaultSize={50} minSize={20}>
                  <div className="h-full overflow-y-auto bg-base-200">
                    {/* HEADER SECTION */}
                    <div className="p-6 pr-8 bg-base-100 border-b border-base-300">
                      <div className="flex items-start justify-between gap-3 mb-3 flex-wrap">
                        <div>
                          <h1 className="text-3xl font-bold text-base-content">
                            {session?.problem || "Loading..."}
                          </h1>
                          {problemData?.category && (
                            <p className="text-base-content/60 mt-1">{problemData.category}</p>
                          )}
                          <p className="text-base-content/60 mt-2">
                            Host: {session?.host?.name || "Loading..."} •{" "}
                            {session?.participant ? 2 : 1}/2 participants
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          {/* Share button — host only */}
                          {isHost && session?.status === "active" && (
                            <button
                              onClick={handleShareSession}
                              className={`btn btn-sm gap-2 transition-all duration-200 ${linkCopied
                                ? "btn-success"
                                : "btn-outline btn-primary"
                                }`}
                            >
                              {linkCopied ? (
                                <CheckIcon className="w-4 h-4" />
                              ) : (
                                <Share2Icon className="w-4 h-4" />
                              )}
                              {linkCopied ? "Copied!" : "Share Link"}
                            </button>
                          )}
                          {/* Leave button — interviewee only */}
                          {isParticipant && session?.status === "active" && (
                            <button
                              onClick={() => navigate("/interviewee-dashboard")}
                              className="btn btn-sm btn-outline btn-error gap-2"
                            >
                              <LogOutIcon className="w-4 h-4" />
                              Leave Session
                            </button>
                          )}
                          {isHost && session?.status === "active" && (
                            <button
                              onClick={handleEndSession}
                              disabled={endSessionMutation.isPending}
                              className="btn btn-warning btn-sm gap-2"
                            >
                              {endSessionMutation.isPending ? (
                                <Loader2Icon className="w-4 h-4 animate-spin" />
                              ) : (
                                <LogOutIcon className="w-4 h-4" />
                              )}
                              End Session
                            </button>
                          )}
                          {session?.status === "completed" && (
                            <span className="badge badge-ghost badge-lg">Completed</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="p-6 space-y-6">
                      {/* problem desc */}
                      {problemData?.description && (
                        <div className="bg-base-100 rounded-xl shadow-sm p-5 border border-base-300">
                          <h2 className="text-xl font-bold mb-4 text-base-content">Description</h2>
                          <div className="space-y-3 text-base leading-relaxed">
                            <p className="text-base-content/90">{problemData.description.text}</p>
                            {problemData.description.notes?.map((note, idx) => (
                              <p key={idx} className="text-base-content/90">
                                {note}
                              </p>
                            ))}
                          </div>
                        </div>
                      )}



                      {/* examples section */}
                      {problemData?.examples && problemData.examples.length > 0 && (
                        <div className="bg-base-100 rounded-xl shadow-sm p-5 border border-base-300">
                          <h2 className="text-xl font-bold mb-4 text-base-content">Examples</h2>

                          <div className="space-y-4">
                            {problemData.examples.map((example, idx) => (
                              <div key={idx}>
                                <div className="flex items-center gap-2 mb-2">
                                  <span className="badge badge-sm">{idx + 1}</span>
                                  <p className="font-semibold text-base-content">Example {idx + 1}</p>
                                </div>
                                <div className="bg-base-200 rounded-lg p-4 font-mono text-sm space-y-1.5">
                                  <div className="flex gap-2">
                                    <span className="text-primary font-bold min-w-[70px]">
                                      Input:
                                    </span>
                                    <span>{example.input}</span>
                                  </div>
                                  <div className="flex gap-2">
                                    <span className="text-secondary font-bold min-w-[70px]">
                                      Output:
                                    </span>
                                    <span>{example.output}</span>
                                  </div>
                                  {example.explanation && (
                                    <div className="pt-2 border-t border-base-300 mt-2">
                                      <span className="text-base-content/60 font-sans text-xs">
                                        <span className="font-semibold">Explanation:</span>{" "}
                                        {example.explanation}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Constraints */}
                      {problemData?.constraints && problemData.constraints.length > 0 && (
                        <div className="bg-base-100 rounded-xl shadow-sm p-5 border border-base-300">
                          <h2 className="text-xl font-bold mb-4 text-base-content">Constraints</h2>
                          <ul className="space-y-2 text-base-content/90">
                            {problemData.constraints.map((constraint, idx) => (
                              <li key={idx} className="flex gap-2">
                                <span className="text-primary">•</span>
                                <code className="text-sm">{constraint}</code>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </Panel>

                <PanelResizeHandle className="h-2 bg-base-300 hover:bg-primary transition-colors cursor-row-resize" />

                <Panel defaultSize={50} minSize={20}>
                  <PanelGroup direction="vertical">
                    <Panel defaultSize={70} minSize={30}>
                      <CodeEditorPanel
                        selectedLanguage={selectedLanguage}
                        code={code}
                        isRunning={isRunning}
                        onLanguageChange={handleLanguageChange}
                        onCodeChange={(value) => setCode(value)}
                        onRunCode={handleRunCode}
                      />
                    </Panel>

                    <PanelResizeHandle className="h-2 bg-base-300 hover:bg-primary transition-colors cursor-row-resize" />

                    <Panel defaultSize={30} minSize={15}>
                      <OutputPanel output={output} />
                    </Panel>
                  </PanelGroup>
                </Panel>
              </PanelGroup>
            )}
          </Panel>

          <PanelResizeHandle className="w-2 bg-base-300 hover:bg-primary transition-colors cursor-col-resize" />

          {/* RIGHT PANEL - VIDEO CALLS & CHAT */}
          <Panel defaultSize={session?.type === "managerial" ? 25 : 50} minSize={session?.type === "managerial" ? 20 : 30}>
            <div className="h-full bg-base-200 p-4 overflow-auto">
              {isInitializingCall ? (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center">
                    <Loader2Icon className="w-12 h-12 mx-auto animate-spin text-primary mb-4" />
                    <p className="text-lg">Connecting to video call...</p>
                  </div>
                </div>
              ) : !streamClient || !call ? (
                <div className="h-full flex items-center justify-center">
                  <div className="card bg-base-100 shadow-xl max-w-md">
                    <div className="card-body items-center text-center">
                      <div className="w-24 h-24 bg-error/10 rounded-full flex items-center justify-center mb-4">
                        <PhoneOffIcon className="w-12 h-12 text-error" />
                      </div>
                      <h2 className="card-title text-2xl">Connection Failed</h2>
                      <p className="text-base-content/70">Unable to connect to the video call</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-full">
                  <StreamVideo client={streamClient}>
                    <StreamCall call={call}>
                      <VideoCallUI chatClient={chatClient} channel={channel} />
                    </StreamCall>
                  </StreamVideo>
                </div>
              )}
            </div>
          </Panel>
        </PanelGroup>
      </div>

      {/* Rating Modal — opened by host clicking End Session */}
      <RatingModal
        isOpen={showRatingModal}
        sessionId={id}
        candidateName={session?.participant?.name}
        onClose={() => {
          setShowRatingModal(false);
          // If they skip rating, end session the traditional way
          if (confirm("Skip rating and end session anyway?")) {
            endSessionMutation.mutate(id, { onSuccess: () => navigate("/dashboard") });
          }
        }}
      />
    </div>
  );
}

export default SessionPage;

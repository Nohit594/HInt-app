import { Code2Icon, LoaderIcon, PlusIcon, UserCircleIcon, BriefcaseIcon } from "lucide-react";
import { PROBLEMS } from "../data/problems";
import { useState, useEffect, useMemo } from "react";

function CreateSessionModal({
  isOpen,
  onClose,
  roomConfig,
  setRoomConfig,
  onCreateRoom,
  isCreating,
}) {
  const [dynamicProblems, setDynamicProblems] = useState({});

  useEffect(() => {
    if (!isOpen) return;

    const fetchDynamicProblems = async () => {
      try {
        const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
        const res = await fetch(`${API_URL}/problems`);
        const data = await res.json();
        if (data.success && data.problems) {
          setDynamicProblems(data.problems);
        }
      } catch (err) {
        console.error("Error fetching dynamic problems:", err);
      }
    };
    fetchDynamicProblems();
  }, [isOpen]);

  const combinedProblems = useMemo(() => ({ ...PROBLEMS, ...dynamicProblems }), [dynamicProblems]);
  const problems = Object.values(combinedProblems);

  if (!isOpen) return null;

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-2xl">
        <h3 className="font-bold text-2xl mb-6">Create New Session</h3>

        <div className="space-y-6">
          {/* INTERVIEW TYPE TOGGLE */}
          <div className="flex gap-2 bg-base-200 p-1 rounded-xl">
            <button
              onClick={() => setRoomConfig({ ...roomConfig, type: "technical" })}
              className={`flex flex-1 items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-semibold text-sm transition-all duration-200 ${roomConfig.type === "technical"
                  ? "bg-primary text-primary-content shadow"
                  : "text-base-content/60 hover:text-base-content"
                }`}
            >
              <Code2Icon className="w-4 h-4" />
              Technical Interview
            </button>
            <button
              onClick={() => setRoomConfig({ ...roomConfig, type: "managerial" })}
              className={`flex flex-1 items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-semibold text-sm transition-all duration-200 ${roomConfig.type === "managerial"
                  ? "bg-primary text-primary-content shadow"
                  : "text-base-content/60 hover:text-base-content"
                }`}
            >
              <BriefcaseIcon className="w-4 h-4" />
              Managerial Interview
            </button>
          </div>

          {roomConfig.type === "technical" ? (
            /* TECHNICAL FLOW */
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="label">
                  <span className="label-text font-semibold">Select Problem</span>
                  <span className="label-text-alt text-error">*</span>
                </label>

                <select
                  className="select select-bordered w-full"
                  value={roomConfig.problem}
                  onChange={(e) => {
                    const selectedProblem = problems.find((p) => p.title === e.target.value);
                    setRoomConfig({
                      ...roomConfig,
                      difficulty: selectedProblem.difficulty,
                      problem: e.target.value,
                    });
                  }}
                >
                  <option value="" disabled>Choose a coding problem...</option>
                  {problems.map((problem) => (
                    <option key={problem.id} value={problem.title}>
                      {problem.title} ({problem.difficulty})
                    </option>
                  ))}
                </select>
              </div>

              {roomConfig.problem && (
                <div className="alert alert-success mt-4">
                  <Code2Icon className="size-5" />
                  <div>
                    <p className="font-semibold">Room Summary:</p>
                    <p>Problem: <span className="font-medium">{roomConfig.problem}</span></p>
                    <p>Max Participants: <span className="font-medium">2 (1-on-1 session)</span></p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* MANAGERIAL FLOW */
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="label">
                    <span className="label-text font-semibold">Job Role</span>
                    <span className="label-text-alt text-error">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Product Manager"
                    className="input input-bordered w-full"
                    value={roomConfig.jobRole}
                    onChange={(e) => setRoomConfig({ ...roomConfig, jobRole: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="label">
                    <span className="label-text font-semibold">Level</span>
                  </label>
                  <select
                    className="select select-bordered w-full"
                    value={roomConfig.level}
                    onChange={(e) => setRoomConfig({ ...roomConfig, level: e.target.value })}
                  >
                    <option value="Junior">Junior</option>
                    <option value="Mid">Mid-Level</option>
                    <option value="Senior">Senior</option>
                    <option value="Lead/Staff">Lead / Staff</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="label">
                  <span className="label-text font-semibold">Focus Topics</span>
                  <span className="label-text-alt text-error">*</span>
                </label>
                <textarea
                  className="textarea textarea-bordered w-full h-24"
                  placeholder="e.g. Leadership, Sprint Planning, Conflict Resolution..."
                  value={roomConfig.topics}
                  onChange={(e) => setRoomConfig({ ...roomConfig, topics: e.target.value })}
                ></textarea>
              </div>

              {roomConfig.jobRole && roomConfig.topics && (
                <div className="alert alert-success mt-4">
                  <UserCircleIcon className="size-5" />
                  <div>
                    <p className="font-semibold">Room Summary:</p>
                    <p>Managerial AI Session for <span className="font-medium">{roomConfig.level} {roomConfig.jobRole}</span></p>
                    <p>Max Participants: <span className="font-medium">2 (1 Host + 1 Interviewee)</span></p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="modal-action">
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>

          <button
            className="btn btn-primary gap-2"
            onClick={onCreateRoom}
            disabled={
              isCreating ||
              (roomConfig.type === "technical" && !roomConfig.problem) ||
              (roomConfig.type === "managerial" && (!roomConfig.jobRole || !roomConfig.topics))
            }
          >
            {isCreating ? <LoaderIcon className="size-5 animate-spin" /> : <PlusIcon className="size-5" />}
            {isCreating ? "Creating..." : "Create"}
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose}></div>
    </div>
  );
}
export default CreateSessionModal;

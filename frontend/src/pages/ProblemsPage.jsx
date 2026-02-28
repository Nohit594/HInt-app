import { useState, useEffect } from "react";
import { Link } from "react-router";
import Navbar from "../components/Navbar";

import { PROBLEMS } from "../data/problems";
import { ChevronRightIcon, Code2Icon, PlusIcon, Loader2Icon, TrashIcon } from "lucide-react";
import { getDifficultyBadgeClass } from "../lib/utils";
import toast from "react-hot-toast";

function ProblemsPage() {
  const [dynamicProblems, setDynamicProblems] = useState({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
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
  }, []);

  // Merge static dictionary and dynamic DB dictionary, then convert to array
  const problems = Object.values({ ...PROBLEMS, ...dynamicProblems });

  const handleDeleteProblem = async (id, e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!window.confirm("Are you sure you want to delete this added problem?")) return;

    try {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
      const res = await fetch(`${API_URL}/problems/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to delete problem");

      toast.success("Problem deleted successfully");
      setTimeout(() => window.location.reload(), 1000);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const easyProblemsCount = problems.filter((p) => p.difficulty === "Easy").length;
  const mediumProblemsCount = problems.filter((p) => p.difficulty === "Medium").length;
  const hardProblemsCount = problems.filter((p) => p.difficulty === "Hard").length;

  return (
    <div className="min-h-screen bg-base-200">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* HEADER */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2">Practice Problems</h1>
            <p className="text-base-content/70">
              Sharpen your coding skills with these curated problems
            </p>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => setIsModalOpen(true)}
          >
            <PlusIcon className="size-5" />
            Add Problem via URL
          </button>
        </div>

        {/* PROBLEMS LIST */}
        <div className="space-y-4">
          {problems.map((problem) => (
            <Link
              key={problem.id}
              to={`/problem/${problem.id}`}
              className="card bg-base-100 hover:scale-[1.01] transition-transform"
            >
              <div className="card-body">
                <div className="flex items-center justify-between gap-4">
                  {/* LEFT SIDE */}
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="size-12 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Code2Icon className="size-6 text-primary" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h2 className="text-xl font-bold">{problem.title}</h2>
                          <span className={`badge ${getDifficultyBadgeClass(problem.difficulty)}`}>
                            {problem.difficulty}
                          </span>
                        </div>
                        <p className="text-sm text-base-content/60"> {problem.category}</p>
                      </div>
                    </div>
                    <p className="text-base-content/80 mb-3">{problem.description.text}</p>
                  </div>
                  {/* RIGHT SIDE */}
                  <div className="flex items-center gap-4">
                    {problem.isAddedByUser && (
                      <button
                        className="btn btn-sm btn-ghost text-error hover:bg-error/20"
                        onClick={(e) => handleDeleteProblem(problem.id, e)}
                        title="Delete added problem"
                      >
                        <TrashIcon className="size-5" />
                      </button>
                    )}
                    <div className="flex items-center gap-2 text-primary">
                      <span className="font-medium">Solve</span>
                      <ChevronRightIcon className="size-5" />
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* STATS FOOTER */}
        <div className="mt-12 card bg-base-100 shadow-lg">
          <div className="card-body">
            <div className="stats stats-vertical lg:stats-horizontal">
              <div className="stat">
                <div className="stat-title">Total Problems</div>
                <div className="stat-value text-primary">{problems.length}</div>
              </div>

              <div className="stat">
                <div className="stat-title">Easy</div>
                <div className="stat-value text-success">{easyProblemsCount}</div>
              </div>
              <div className="stat">
                <div className="stat-title">Medium</div>
                <div className="stat-value text-warning">{mediumProblemsCount}</div>
              </div>
              <div className="stat">
                <div className="stat-title">Hard</div>
                <div className="stat-value text-error">{hardProblemsCount}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ADD PROBLEM MODAL */}
      {isModalOpen && (
        <div className="modal modal-open">
          <div className="modal-box relative">
            <button
              className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2"
              onClick={() => setIsModalOpen(false)}
            >
              ✕
            </button>
            <h3 className="font-bold text-lg mb-4">Add Auto-Generated Problem</h3>
            <p className="py-4 text-sm text-base-content/70">
              Paste the URL of a coding problem (e.g. from LeetCode or GeeksForGeeks). Our AI will
              try to extract it and add it to the platform.
            </p>
            <input
              type="text"
              placeholder="https://leetcode.com/problems/..."
              className="input input-bordered w-full mb-4"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={isLoading}
            />
            <div className="modal-action">
              <button
                className="btn btn-primary w-full"
                onClick={async () => {
                  if (!url) return toast.error("Please enter a URL");
                  setIsLoading(true);
                  try {
                    // Call the backend endpoint
                    const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
                    const response = await fetch(`${API_URL}/problems/generate`, {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                      },
                      body: JSON.stringify({ url }),
                    });

                    const data = await response.json();

                    if (!response.ok) {
                      throw new Error(data.error || "Failed to generate problem");
                    }

                    toast.success(`Successfully added problem: ${data.problem.title}`);
                    setIsModalOpen(false);
                    setUrl("");

                    // Reload page to reflect new problem from problems.js
                    setTimeout(() => window.location.reload(), 1500);
                  } catch (error) {
                    console.error("Error generating problem:", error);
                    toast.error(error.message);
                  } finally {
                    setIsLoading(false);
                  }
                }}
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2Icon className="size-5 animate-spin" />
                    Generating...
                  </>
                ) : (
                  "Add Problem"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default ProblemsPage;

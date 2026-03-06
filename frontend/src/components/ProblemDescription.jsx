import { getDifficultyBadgeClass } from "../lib/utils";

function ProblemDescription({ problem, currentProblemId, onProblemChange, allProblems }) {
  const difficultyColor =
    problem.difficulty?.toLowerCase() === "easy"
      ? "text-green-400"
      : problem.difficulty?.toLowerCase() === "medium"
        ? "text-yellow-400"
        : "text-red-400";

  return (
    <div className="h-full flex flex-col bg-base-100 overflow-hidden">
      {/* Problem Selector Bar */}
      <div className="shrink-0 px-4 pt-3 pb-2 border-b border-base-300 bg-base-200 flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-base-content whitespace-nowrap">Problems</span>
        <select
          className="select select-sm flex-1 max-w-xs text-xs"
          value={currentProblemId}
          onChange={(e) => onProblemChange(e.target.value)}
        >
          {allProblems.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title} – {p.difficulty}
            </option>
          ))}
        </select>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6 text-sm leading-relaxed">

        {/* Title + Difficulty */}
        <div>
          <h1 className="text-xl font-semibold text-base-content mb-2">{problem.title}</h1>
          <span className={`text-xs font-semibold ${difficultyColor}`}>
            {problem.difficulty}
          </span>
          {problem.category && (
            <span className="ml-3 text-xs text-base-content/40">{problem.category}</span>
          )}
        </div>

        {/* Description */}
        <div className="text-base-content/90 space-y-3">
          <p className="whitespace-pre-wrap">
            {problem.description.text.replace(/\s+(?=\d+\.\s)/g, '\n\n')}
          </p>
          {problem.description.notes && problem.description.notes.length > 0 && (
            <ul className="list-disc pl-5 space-y-1.5 text-base-content/80">
              {problem.description.notes.map((note, idx) => (
                <li key={idx} className="whitespace-pre-wrap">{note}</li>
              ))}
            </ul>
          )}
        </div>

        {/* Examples */}
        <div className="space-y-4">
          {problem.examples.map((example, idx) => (
            <div key={idx}>
              <p className="font-semibold text-base-content mb-2">Example {idx + 1}:</p>
              <div className="bg-base-200 rounded-lg p-4 font-mono text-[13px] space-y-1 border border-base-300">
                <div>
                  <span className="font-bold text-base-content/70">Input: </span>
                  <span className="text-base-content">{example.input}</span>
                </div>
                <div>
                  <span className="font-bold text-base-content/70">Output: </span>
                  <span className="text-base-content">{example.output}</span>
                </div>
                {example.explanation && (
                  <div className="pt-2 border-t border-base-300 mt-2 font-sans text-[12px] text-base-content/60">
                    <span className="font-semibold text-base-content/70">Explanation: </span>
                    {example.explanation}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Constraints */}
        {problem.constraints && problem.constraints.length > 0 && (
          <div>
            <p className="font-semibold text-base-content mb-2">Constraints:</p>
            <ul className="space-y-1.5 text-base-content/80">
              {problem.constraints.map((constraint, idx) => (
                <li key={idx} className="flex gap-2 items-start">
                  <span className="text-primary mt-0.5 shrink-0">•</span>
                  <code className="text-[13px] font-mono">{constraint}</code>
                </li>
              ))}
            </ul>
          </div>
        )}

      </div>
    </div>
  );
}

export default ProblemDescription;

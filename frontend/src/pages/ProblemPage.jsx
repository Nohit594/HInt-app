import { useEffect, useState, useMemo } from "react";
import { useNavigate, useParams } from "react-router";
import { PROBLEMS } from "../data/problems";
import Navbar from "../components/Navbar";
import axiosInstance from "../lib/axios";

import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import ProblemDescription from "../components/ProblemDescription";
import OutputPanel from "../components/OutputPanel";
import CodeEditorPanel from "../components/CodeEditorPanel";
import { executeCode } from "../lib/piston";

import toast from "react-hot-toast";
import confetti from "canvas-confetti";
import { Loader2Icon } from "lucide-react";

function ProblemPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [dynamicProblems, setDynamicProblems] = useState({});
  const [isLoading, setIsLoading] = useState(true);

  const [currentProblemId, setCurrentProblemId] = useState("two-sum");
  const [selectedLanguage, setSelectedLanguage] = useState("java");
  const [code, setCode] = useState("");
  const [output, setOutput] = useState(null);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    const fetchDynamicProblems = async () => {
      try {
        const { data } = await axiosInstance.get("/problems");
        if (data.success && data.problems) {
          setDynamicProblems(data.problems);
        }
      } catch (err) {
        console.error("Error fetching dynamic problems:", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchDynamicProblems();
  }, []);

  const combinedProblems = useMemo(() => ({ ...PROBLEMS, ...dynamicProblems }), [dynamicProblems]);
  const currentProblem = combinedProblems[currentProblemId];

  // Resolve starterCode for a given language — handles case mismatch (java vs Java)
  const getStarterCode = (problem, lang) => {
    if (!problem?.starterCode) return "";
    // Exact match first
    if (problem.starterCode[lang] !== undefined) return problem.starterCode[lang];
    // Case-insensitive fallback
    const key = Object.keys(problem.starterCode).find(
      (k) => k.toLowerCase() === lang.toLowerCase()
    );
    if (key) return problem.starterCode[key];
    // Last resort: first available language
    return Object.values(problem.starterCode)[0] || "";
  };

  // update problem when URL param or problems change
  useEffect(() => {
    if (id && combinedProblems[id]) {
      setCurrentProblemId(id);
      setCode(getStarterCode(combinedProblems[id], selectedLanguage));
      setOutput(null);
    }
  }, [id, selectedLanguage, combinedProblems]);

  const handleLanguageChange = (e) => {
    const newLang = e.target.value;
    setSelectedLanguage(newLang);
    if (currentProblem) {
      setCode(getStarterCode(currentProblem, newLang));
    }
    setOutput(null);
  };

  const handleProblemChange = (newProblemId) => navigate(`/problem/${newProblemId}`);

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
    // normalize output for comparison (trim whitespace, handle different spacing)
    return output
      .trim()
      .split("\n")
      .map((line) =>
        line
          .trim()
          // remove spaces after [ and before ]
          .replace(/\[\s+/g, "[")
          .replace(/\s+\]/g, "]")
          // normalize spaces around commas to single space after comma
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

    // check if code executed successfully and matches expected output

    if (result.success) {
      const expectedOutput = currentProblem.expectedOutput[selectedLanguage];
      const testsPassed = checkIfTestsPassed(result.output, expectedOutput);

      if (testsPassed) {
        triggerConfetti();
        toast.success("All tests passed! Great job!");
      } else {
        toast.error("Tests failed. Check your output!");
      }
    } else {
      toast.error("Code execution failed!");
    }
  };

  if (isLoading || !currentProblem) {
    return (
      <div className="min-h-screen bg-base-200 flex flex-col items-center justify-center">
        <Loader2Icon className="size-12 animate-spin text-primary" />
        <p className="mt-4 text-base-content/70">Loading problem data...</p>
      </div>
    );
  }

  return (
    <div className="h-screen bg-base-100 flex flex-col">
      <Navbar />

      <div className="flex-1 overflow-hidden">
        <PanelGroup direction="horizontal">
          {/* left panel- problem desc */}
          <Panel defaultSize={40} minSize={30}>
            <ProblemDescription
              problem={currentProblem}
              currentProblemId={currentProblemId}
              onProblemChange={handleProblemChange}
              allProblems={Object.values(combinedProblems)}
            />
          </Panel>

          <PanelResizeHandle className="w-2 bg-base-300 hover:bg-primary transition-colors cursor-col-resize" />

          {/* right panel- code editor & output */}
          <Panel defaultSize={60} minSize={30}>
            <PanelGroup direction="vertical">
              {/* Top panel - Code editor */}
              <Panel defaultSize={70} minSize={30}>
                <CodeEditorPanel
                  selectedLanguage={selectedLanguage}
                  code={code}
                  isRunning={isRunning}
                  onLanguageChange={handleLanguageChange}
                  onCodeChange={setCode}
                  onRunCode={handleRunCode}
                />
              </Panel>

              <PanelResizeHandle className="h-2 bg-base-300 hover:bg-primary transition-colors cursor-row-resize" />

              {/* Bottom panel - Output Panel*/}

              <Panel defaultSize={30} minSize={30}>
                <OutputPanel output={output} />
              </Panel>
            </PanelGroup>
          </Panel>
        </PanelGroup>
      </div>
    </div>
  );
}

export default ProblemPage;

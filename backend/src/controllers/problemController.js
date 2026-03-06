import { OpenRouter } from "@openrouter/sdk";
import Problem from "../models/Problem.js";

export const generateProblem = async (req, res) => {
  try {
    const { url } = req.body;
    const userId = req.user._id;

    if (!url) {
      return res.status(400).json({ error: "URL is required" });
    }

    // ── Step 1: Check DB first — exact URL match, then slug fallback ─────
    // Normalise the URL for consistent matching (strip trailing slash, lowercase)
    const normalizedUrl = url.trim().replace(/\/+$/, "").toLowerCase();

    // Extract slug from URL path: /problems/valid-parentheses/...
    const urlSlugMatch = url.match(/\/problems\/([^/?#]+)/i);
    const urlSlug = urlSlugMatch ? urlSlugMatch[1].toLowerCase() : null;

    const existing = await Problem.findOne({
      isAddedByUser: true,
      $or: [
        // 1️⃣ Exact URL match (most reliable — added when problem was first generated)
        { sourceUrl: normalizedUrl },
        // 2️⃣ Slug match — catches older records that pre-date sourceUrl
        ...(urlSlug
          ? [
            { id: urlSlug },
            { id: { $regex: `^${urlSlug}`, $options: "i" } },
          ]
          : []),
      ],
    });

    if (existing) {
      // Problem already in DB — just grant this user access, skip AI entirely
      const updated = await Problem.findOneAndUpdate(
        { _id: existing._id },
        { $addToSet: { ownedBy: userId } },
        { new: true }
      );
      console.log(`✅ Cache hit: '${existing.id}' — granted access to ${userId} (no AI call)`);
      return res.status(200).json({ success: true, problem: updated, cached: true });
    }

    // ── Step 2: Not in DB — call AI to generate it ────────────────────────
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "OPENROUTER_API_KEY is not configured in .env" });
    }

    const openrouter = new OpenRouter({ apiKey });

    const prompt = `
You are an expert at extracting programming problems from coding platforms.
I am providing the URL to a coding problem page: ${url}

Your task is to extract the problem details and format them EXACTLY as a JSON object, matching the structure below. Use your vast knowledge of these coding platforms to fill in the exact details for this URL. If you can fetch the URL, do so. Otherwise rely on your training data for the problem at that URL.
DO NOT wrap the response in markdown blocks like \`\`\`json. Return ONLY valid, parseable JSON.

Ensure that:
1. "id" is uniquely identifiable and kebab-case.
2. "difficulty" is one of "Easy", "Medium", "Hard".
3. "examples" MUST have AT LEAST 3 examples. If the original problem only has 1 or 2, you MUST generate additional examples yourself. Before adding any example (whether from the original or self-generated), MENTALLY EXECUTE the correct algorithm on the given input and confirm the output matches what you will put in the "output" field. Do NOT include an example unless you have verified it is correct.
4. "starterCode" must be BOILERPLATE SKELETON code only for javascript, python, java, and cpp. DO NOT implement the solution logic. The solution function body must contain ONLY a placeholder comment (e.g. "// Write your solution here") and a dummy return value (return null / return 0 / return {} / pass). Use the correct function signature matching the problem.
5. Critical for Java and C++: Provide the correct class/function structure with all required imports/includes. Include a main() function that calls the solve function with example inputs and prints the result. The solution function body must be EMPTY (placeholder comment + dummy return only — NO actual algorithm).
6. Critical for Java: Use a single \`class Main\` with a \`public static void main(String[] args)\` method. Do NOT use \`class Solution\`.
7. Critical for C++: Always include \`using namespace std;\` after the includes.
8. "expectedOutput" must correspond to the first example's expected output ONLY (since the code runner only checks one test case). Verify this value by mentally executing the correct algorithm.
9. The self-generated examples must be realistic, non-trivial, and have correct expected outputs that you have verified by mentally running the algorithm.

JSON Structure:
{
  "id": "kebab-case-problem-title",
  "title": "Problem Title",
  "difficulty": "Easy",
  "category": "Array • String", 
  "description": {
    "text": "The main problem statement paragraph.",
    "notes": [
      "Any additional rules or notes."
    ]
  },
  "examples": [
    {
      "input": "...",
      "output": "...",
      "explanation": "..."
    },
    {
      "input": "...",
      "output": "...",
      "explanation": "..."
    },
    {
      "input": "...",
      "output": "...",
      "explanation": "Self-generated example. Verified by tracing algorithm."
    }
  ],
  "constraints": [
    "Constraint 1"
  ],
  "starterCode": {
    "javascript": "function solve(param) {\\n  // Write your solution here\\n  \\n}\\n\\n// Test cases\\nconsole.log(solve(...));",
    "python": "def solve(param):\\n    # Write your solution here\\n    pass\\n\\n# Test cases\\nprint(solve(...))",
    "java": "import java.util.*;\\n\\nclass Main {\\n    public static ReturnType solve(ParamType param) {\\n        // Write your solution here\\n        return null;\\n    }\\n\\n    public static void main(String[] args) {\\n        System.out.println(solve(...));\\n    }\\n}",
    "cpp": "#include <bits/stdc++.h>\\n\\nusing namespace std;\\n\\nclass Solution {\\npublic:\\n    ReturnType solve(ParamType param) {\\n        // Write your solution here\\n        return {};\\n    }\\n};\\n\\nint main() {\\n    Solution sol;\\n    cout << sol.solve(...) << endl;\\n    return 0;\\n}"
  },
  "expectedOutput": {
    "javascript": "output for example 1",
    "python": "output for example 1",
    "java": "output for example 1",
    "cpp": "output for example 1"
  }
}
`;

    // Fallback model list — tried in order if previous one is rate-limited (429)
    const MODELS = [
      "stepfun/step-3.5-flash:free",
      "google/gemma-3-27b-it:free",
      "meta-llama/llama-4-scout:free",
      "microsoft/phi-4-reasoning-plus:free",
      "deepseek/deepseek-r1-zero:free",
    ];

    let stream = null;
    let lastError = null;

    for (const model of MODELS) {
      try {
        console.log(`Trying model: ${model}`);
        stream = await openrouter.chat.send({
          chatGenerationParams: {
            model,
            messages: [{ role: "user", content: prompt }],
            stream: true,
          },
        });
        break; // success — stop trying
      } catch (err) {
        const status = err?.rawResponse?.status || err?.status;
        if (status === 429) {
          console.warn(`Model ${model} rate-limited, trying next...`);
          lastError = err;
          continue;
        }
        throw err; // non-rate-limit error — bubble up
      }
    }

    if (!stream) {
      throw lastError || new Error("All AI models are currently rate-limited. Please try again in a moment.");
    }

    let responseText = "";
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        responseText += content;
      }
    }

    let jsonStr = responseText.trim();
    if (jsonStr.startsWith("\`\`\`json")) {
      jsonStr = jsonStr.replace(/^\`\`\`json\n?/, "").replace(/\n?\`\`\`$/, "");
    } else if (jsonStr.startsWith("\`\`\`")) {
      jsonStr = jsonStr.replace(/^\`\`\`\n?/, "").replace(/\n?\`\`\`$/, "");
    }

    const problemData = JSON.parse(jsonStr);

    if (!problemData.id || !problemData.title) {
      throw new Error("Invalid format returned by AI.");
    }

    problemData.isAddedByUser = true;
    // Store the normalized source URL so future requests for the same URL
    // get an instant cache-hit without calling the AI again
    problemData.sourceUrl = normalizedUrl;

    // Use the original AI-generated id (no user suffix)
    const problemId = problemData.id;

    // Separate ownedBy from the insert payload — MongoDB cannot apply
    // $setOnInsert and $addToSet to the same field in one operation.
    const { ownedBy: _ignored, ...insertPayload } = problemData;

    const savedProblem = await Problem.findOneAndUpdate(
      { id: problemId },
      {
        // On INSERT: write all problem fields (ownedBy excluded)
        $setOnInsert: insertPayload,
        // Always: add this user (no-op if already present)
        $addToSet: { ownedBy: userId },
      },
      { new: true, upsert: true }
    );

    res.status(200).json({ success: true, problem: savedProblem });
  } catch (error) {
    console.error("Error generating problem:", error);
    res.status(500).json({ error: error.message || "Failed to generate problem" });
  }
};

export const getProblems = async (req, res) => {
  try {
    const userId = req.user._id;

    // Return public demo problems OR problems this user owns
    const dynamicProblems = await Problem.find({
      $or: [
        { isAddedByUser: false },
        { isAddedByUser: true, ownedBy: userId },
      ],
    });

    const problemMap = {};
    dynamicProblems.forEach((p) => {
      problemMap[p.id] = p;
    });

    res.status(200).json({ success: true, problems: problemMap });
  } catch (error) {
    console.error("Error fetching problems:", error);
    res.status(500).json({ error: "Failed to fetch problems from database" });
  }
};

export const deleteProblem = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    if (!id) {
      return res.status(400).json({ error: "Problem ID is required" });
    }

    // Remove this user from ownedBy
    const problem = await Problem.findOneAndUpdate(
      { id, isAddedByUser: true, ownedBy: userId },
      { $pull: { ownedBy: userId } },
      { new: true }
    );

    if (!problem) {
      return res.status(404).json({ error: "Problem not found or you don't have permission." });
    }

    // If no one owns it anymore, hard-delete the document
    if (problem.ownedBy.length === 0) {
      await Problem.deleteOne({ id });
    }

    res.status(200).json({ success: true, message: "Problem removed successfully" });
  } catch (error) {
    console.error("Error deleting problem:", error);
    res.status(500).json({ error: error.message || "Failed to delete problem" });
  }
};

import { OpenRouter } from "@openrouter/sdk";
import Problem from "../models/Problem.js";

export const generateProblem = async (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: "URL is required" });
    }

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
3. "examples" has at least 1 example.
4. "starterCode" must be BOILERPLATE SKELETON code only for javascript, python, java, and cpp. DO NOT implement the solution logic. The solution function body must contain ONLY a placeholder comment (e.g. "// Write your solution here") and a dummy return value (return null / return 0 / return {} / pass). Use the correct function signature matching the problem.
5. Critical for Java and C++: Provide the correct class/function structure with all required imports/includes. Include a main() function that calls the solve function with example inputs and prints the result. The solution function body must be EMPTY (placeholder comment + dummy return only — NO actual algorithm).
6. Critical for Java: Use a single \`class Main\` with a \`public static void main(String[] args)\` method. Do NOT use \`class Solution\`.
7. Critical for C++: Always include \`using namespace std;\` after the includes.
8. "expectedOutput" should contain the correct expected output for the example test cases, one per line.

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
    "javascript": "output for example 1\\noutput for example 2",
    "python": "output for example 1\\noutput for example 2",
    "java": "output for example 1\\noutput for example 2",
    "cpp": "output for example 1\\noutput for example 2"
  }
}
`;

    const stream = await openrouter.chat.send({
      chatGenerationParams: {
        model: "stepfun/step-3.5-flash:free",
        messages: [
          {
            role: "user",
            content: prompt
          }
        ],
        stream: true
      }
    });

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

    // Save to MongoDB instead of local files
    const newProblem = await Problem.findOneAndUpdate(
      { id: problemData.id },
      problemData,
      { new: true, upsert: true }
    );

    res.status(200).json({ success: true, problem: newProblem });
  } catch (error) {
    console.error("Error generating problem:", error);
    res.status(500).json({ error: error.message || "Failed to generate problem" });
  }
};

export const getProblems = async (req, res) => {
  try {
    const dynamicProblems = await Problem.find({});
    // We send an object map of id -> problem to easily merge with frontend static map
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
    if (!id) {
      return res.status(400).json({ error: "Problem ID is required" });
    }

    const deleted = await Problem.findOneAndDelete({ id, isAddedByUser: true });

    if (!deleted) {
      return res.status(404).json({ error: "Problem not found or cannot be deleted." });
    }

    res.status(200).json({ success: true, message: "Problem deleted successfully" });
  } catch (error) {
    console.error("Error deleting problem:", error);
    res.status(500).json({ error: error.message || "Failed to delete problem" });
  }
};

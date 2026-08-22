import { OpenRouter } from "@openrouter/sdk";
import Problem from "../models/Problem.js";

export const generateProblem = async (req, res) => {
  try {
    const { url } = req.body;
    const userId = req.user._id;

    if (!url) {
      return res.status(400).json({
        error: "URL is required",
      });
    }

    // ─────────────────────────────────────────────────────────────
    // STEP 1: Check DB first
    // Exact URL match → Slug fallback
    // ─────────────────────────────────────────────────────────────

    // Normalize URL for consistent matching
    const normalizedUrl = url
      .trim()
      .replace(/\/+$/, "")
      .toLowerCase();

    // Extract slug from URL
    // Example:
    // https://leetcode.com/problems/valid-parentheses/
    // → valid-parentheses
    const urlSlugMatch = url.match(/\/problems\/([^/?#]+)/i);

    const urlSlug = urlSlugMatch
      ? urlSlugMatch[1].toLowerCase()
      : null;

    const existing = await Problem.findOne({
      isAddedByUser: true,

      $or: [
        // 1. Exact URL match
        {
          sourceUrl: normalizedUrl,
        },

        // 2. Slug match
        ...(urlSlug
          ? [
              {
                id: urlSlug,
              },
              {
                id: {
                  $regex: `^${urlSlug}`,
                  $options: "i",
                },
              },
            ]
          : []),
      ],
    });

    if (existing) {
      // Problem already exists.
      // Just grant this user access.
      const updated = await Problem.findOneAndUpdate(
        {
          _id: existing._id,
        },
        {
          $addToSet: {
            ownedBy: userId,
          },
        },
        {
          new: true,
        }
      );

      console.log(
        `✅ Cache hit: '${existing.id}' — granted access to ${userId} (no AI call)`
      );

      return res.status(200).json({
        success: true,
        problem: updated,
        cached: true,
      });
    }

    // ─────────────────────────────────────────────────────────────
    // STEP 2: Problem doesn't exist → Call OpenRouter
    // ─────────────────────────────────────────────────────────────

    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "OPENROUTER_API_KEY is not configured in .env",
      });
    }

    const openrouter = new OpenRouter({
      apiKey,
    });

    // ─────────────────────────────────────────────────────────────
    // PROMPT
    // ─────────────────────────────────────────────────────────────

    const prompt = `
You are an expert at extracting programming problems from coding platforms.

I am providing the URL to a coding problem page:

${url}

Your task is to extract the problem details and format them EXACTLY as a JSON object matching the structure below.

Use your knowledge of these coding platforms to fill in the exact details for this URL.

If you can fetch or understand the URL, use the actual problem information.
Otherwise, rely on your knowledge of the problem.

IMPORTANT:
Return ONLY valid JSON.
DO NOT wrap the response in markdown.
DO NOT use \`\`\`json.
DO NOT add explanations outside the JSON object.

Ensure that:

1. "id" is uniquely identifiable and kebab-case.

2. "difficulty" must be exactly one of:
   - "Easy"
   - "Medium"
   - "Hard"

3. "examples" MUST contain AT LEAST 3 examples.

4. If the original problem has only 1 or 2 examples, generate additional realistic examples.

5. Before adding ANY example, mentally execute the correct algorithm and verify that the output is correct.

6. Every example must have:
   - input
   - output
   - explanation

7. "starterCode" must contain BOILERPLATE SKELETON code only.

8. Supported languages:
   - javascript
   - python
   - java
   - cpp

9. DO NOT implement the actual solution in starterCode.

10. The solution function body must contain only:
    - a placeholder comment
    - a dummy return value

11. For Java and C++ include all necessary imports/includes.

12. Java must use:

class Main

with:

public static void main(String[] args)

DO NOT use class Solution in Java.

13. C++ must contain:

using namespace std;

14. C++ should contain a Solution class and a main function that tests the solve function.

15. "expectedOutput" must correspond ONLY to the first example.

16. Verify the expectedOutput by mentally executing the correct algorithm.

17. The generated examples must be realistic and non-trivial.

18. Preserve the original problem's constraints and requirements as accurately as possible.

19. Do not invent a completely different problem.

20. The JSON must be valid and parseable by JSON.parse().

JSON STRUCTURE:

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
      "explanation": "..."
    }
  ],

  "constraints": [
    "Constraint 1"
  ],

  "starterCode": {

    "javascript": "function solve(param) {
  // Write your solution here
  return null;
}

// Test cases
console.log(solve(...));",

    "python": "def solve(param):
    # Write your solution here
    return None

# Test cases
print(solve(...))",

    "java": "import java.util.*;

class Main {

    public static ReturnType solve(ParamType param) {
        // Write your solution here
        return null;
    }

    public static void main(String[] args) {
        System.out.println(solve(...));
    }
}",

    "cpp": "#include <bits/stdc++.h>

using namespace std;

class Solution {
public:
    ReturnType solve(ParamType param) {
        // Write your solution here
        return {};
    }
};

int main() {
    Solution sol;
    cout << sol.solve(...) << endl;
    return 0;
}"
  },

  "expectedOutput": {
    "javascript": "output for example 1",
    "python": "output for example 1",
    "java": "output for example 1",
    "cpp": "output for example 1"
  }
}
`;

    // ─────────────────────────────────────────────────────────────
    // CURRENT OPENROUTER MODEL FALLBACK LIST
    // ─────────────────────────────────────────────────────────────

    const MODELS = [
      "nvidia/nemotron-3-ultra-550b-a55b:free",
      "poolside/laguna-s-2.1:free",
      "z-ai/glm-5.2:free",
      "nvidia/nemotron-3.5-lightning:free",
      "cohere/north-mini-code:free",
    ];

    // ─────────────────────────────────────────────────────────────
    // TRY MODELS ONE BY ONE
    // ─────────────────────────────────────────────────────────────

    let stream = null;
    let lastError = null;
    let selectedModel = null;

    for (const model of MODELS) {
      try {
        console.log(`🤖 Trying OpenRouter model: ${model}`);

        stream = await openrouter.chat.send({
          chatGenerationParams: {
            model,

            messages: [
              {
                role: "user",
                content: prompt,
              },
            ],

            stream: true,
          },
        });

        selectedModel = model;

        console.log(`✅ Model selected: ${model}`);

        break;
      } catch (err) {
        const status =
          err?.rawResponse?.status ||
          err?.status ||
          err?.response?.status;

        console.warn(
          `⚠️ Model failed: ${model} | Status: ${status}`
        );

        // Rate limited → try next model
        if (status === 429) {
          console.warn(
            `⏭️ Model ${model} is rate-limited. Trying next model...`
          );

          lastError = err;
          continue;
        }

        // Model unavailable/not found → try next model
        if (status === 404) {
          console.warn(
            `⏭️ Model ${model} is unavailable. Trying next model...`
          );

          lastError = err;
          continue;
        }

        // Server error → try next model
        if (status >= 500) {
          console.warn(
            `⏭️ Model ${model} returned server error. Trying next model...`
          );

          lastError = err;
          continue;
        }

        // Other error → stop
        throw err;
      }
    }

    // ─────────────────────────────────────────────────────────────
    // NO MODEL AVAILABLE
    // ─────────────────────────────────────────────────────────────

    if (!stream) {
      throw (
        lastError ||
        new Error(
          "All configured AI models are currently unavailable. Please try again later."
        )
      );
    }

    // ─────────────────────────────────────────────────────────────
    // READ STREAM RESPONSE
    // ─────────────────────────────────────────────────────────────

    let responseText = "";

    for await (const chunk of stream) {
      const content = chunk.choices?.[0]?.delta?.content;

      if (content) {
        responseText += content;
      }
    }

    console.log(
      `📥 AI response received from ${selectedModel}`
    );

    // ─────────────────────────────────────────────────────────────
    // CLEAN RESPONSE
    // ─────────────────────────────────────────────────────────────

    let jsonStr = responseText.trim();

    // Remove markdown JSON block if model ignores instructions
    if (jsonStr.startsWith("```json")) {
      jsonStr = jsonStr
        .replace(/^```json\s*/, "")
        .replace(/\s*```$/, "");
    } else if (jsonStr.startsWith("```")) {
      jsonStr = jsonStr
        .replace(/^```\s*/, "")
        .replace(/\s*```$/, "");
    }

    jsonStr = jsonStr.trim();

    // ─────────────────────────────────────────────────────────────
    // PARSE JSON
    // ─────────────────────────────────────────────────────────────

    let problemData;

    try {
      problemData = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error("❌ Failed to parse AI response:");
      console.error(responseText);

      throw new Error(
        `AI returned invalid JSON: ${parseError.message}`
      );
    }

    // ─────────────────────────────────────────────────────────────
    // BASIC VALIDATION
    // ─────────────────────────────────────────────────────────────

    if (!problemData.id || !problemData.title) {
      throw new Error(
        "Invalid format returned by AI: missing id or title."
      );
    }

    if (
      !["Easy", "Medium", "Hard"].includes(
        problemData.difficulty
      )
    ) {
      throw new Error(
        "Invalid difficulty returned by AI."
      );
    }

    if (
      !Array.isArray(problemData.examples) ||
      problemData.examples.length < 3
    ) {
      throw new Error(
        "AI must return at least 3 examples."
      );
    }

    // ─────────────────────────────────────────────────────────────
    // VALIDATE STARTER CODE
    // ─────────────────────────────────────────────────────────────

    if (
      !problemData.starterCode ||
      !problemData.starterCode.javascript ||
      !problemData.starterCode.python ||
      !problemData.starterCode.java ||
      !problemData.starterCode.cpp
    ) {
      throw new Error(
        "AI response is missing starterCode for one or more languages."
      );
    }

    // ─────────────────────────────────────────────────────────────
    // VALIDATE EXPECTED OUTPUT
    // ─────────────────────────────────────────────────────────────

    if (
      !problemData.expectedOutput ||
      problemData.expectedOutput.javascript === undefined ||
      problemData.expectedOutput.python === undefined ||
      problemData.expectedOutput.java === undefined ||
      problemData.expectedOutput.cpp === undefined
    ) {
      throw new Error(
        "AI response is missing expectedOutput."
      );
    }

    // ─────────────────────────────────────────────────────────────
    // PREPARE DATABASE DATA
    // ─────────────────────────────────────────────────────────────

    problemData.isAddedByUser = true;

    // Store normalized source URL
    // This allows future requests to hit the DB cache.
    problemData.sourceUrl = normalizedUrl;

    // Use AI-generated problem ID
    const problemId = problemData.id;

    // Remove ownedBy if AI somehow generated it
    // because we manage ownedBy ourselves.
    const {
      ownedBy: _ignored,
      ...insertPayload
    } = problemData;

    // ─────────────────────────────────────────────────────────────
    // SAVE TO DATABASE
    // ─────────────────────────────────────────────────────────────

    const savedProblem =
      await Problem.findOneAndUpdate(
        {
          id: problemId,
        },

        {
          // Insert problem only if it doesn't exist
          $setOnInsert: insertPayload,

          // Add current user
          $addToSet: {
            ownedBy: userId,
          },
        },

        {
          new: true,
          upsert: true,
        }
      );

    // ─────────────────────────────────────────────────────────────
    // SUCCESS
    // ─────────────────────────────────────────────────────────────

    return res.status(200).json({
      success: true,
      problem: savedProblem,
      cached: false,
      model: selectedModel,
    });
  } catch (error) {
    console.error(
      "❌ Error generating problem:",
      error
    );

    return res.status(500).json({
      error:
        error.message ||
        "Failed to generate problem",
    });
  }
};


// ═══════════════════════════════════════════════════════════════
// GET PROBLEMS
// ═══════════════════════════════════════════════════════════════

export const getProblems = async (req, res) => {
  try {
    const userId = req.user._id;

    // Return:
    // 1. Public/demo problems
    // 2. Problems owned by this user

    const dynamicProblems = await Problem.find({
      $or: [
        {
          isAddedByUser: false,
        },
        {
          isAddedByUser: true,
          ownedBy: userId,
        },
      ],
    });

    const problemMap = {};

    dynamicProblems.forEach((problem) => {
      problemMap[problem.id] = problem;
    });

    return res.status(200).json({
      success: true,
      problems: problemMap,
    });
  } catch (error) {
    console.error(
      "❌ Error fetching problems:",
      error
    );

    return res.status(500).json({
      error:
        "Failed to fetch problems from database",
    });
  }
};


// ═══════════════════════════════════════════════════════════════
// DELETE PROBLEM
// ═══════════════════════════════════════════════════════════════

export const deleteProblem = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    if (!id) {
      return res.status(400).json({
        error: "Problem ID is required",
      });
    }

    // Remove this user from ownedBy
    const problem =
      await Problem.findOneAndUpdate(
        {
          id,
          isAddedByUser: true,
          ownedBy: userId,
        },

        {
          $pull: {
            ownedBy: userId,
          },
        },

        {
          new: true,
        }
      );

    if (!problem) {
      return res.status(404).json({
        error:
          "Problem not found or you don't have permission.",
      });
    }

    // If nobody owns the problem anymore,
    // permanently delete it.
    if (
      !problem.ownedBy ||
      problem.ownedBy.length === 0
    ) {
      await Problem.deleteOne({
        id,
      });

      console.log(
        `🗑️ Problem permanently deleted: ${id}`
      );
    }

    return res.status(200).json({
      success: true,
      message: "Problem removed successfully",
    });
  } catch (error) {
    console.error(
      "❌ Error deleting problem:",
      error
    );

    return res.status(500).json({
      error:
        error.message ||
        "Failed to delete problem",
    });
  }
};

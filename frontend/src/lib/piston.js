// Service for code execution via OneCompiler RapidAPI
const ONECOMPILER_API = "https://onecompiler-apis.p.rapidapi.com/api/v1/run";

// Map our frontend language strings to OneCompiler's language identifiers
const LANGUAGE_CONFIG = {
  javascript: { language: "nodejs" },
  python: { language: "python" },
  java: { language: "java" },
  cpp: { language: "cpp" },
};

/**
 * @param {string} language - programming language
 * @param {string} code - source code to executed
 * @returns {Promise<{success:boolean, output?:string, error?: string}>}
 */
export async function executeCode(language, code) {
  try {
    const config = LANGUAGE_CONFIG[language];

    if (!config) {
      return {
        success: false,
        error: `Unsupported language: ${language}`,
      };
    }

    const apiKey = import.meta.env.VITE_RAPIDAPI_KEY;
    if (!apiKey) {
      return {
        success: false,
        error: "Missing VITE_RAPIDAPI_KEY in frontend/.env",
      };
    }

    const response = await fetch(ONECOMPILER_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-RapidAPI-Key": apiKey,
        "X-RapidAPI-Host": "onecompiler-apis.p.rapidapi.com",
      },
      body: JSON.stringify({
        language: config.language,
        stdin: "",
        files: [
          {
            name: language === "java" ? "Main.java" : `main.${getFileExtension(language)}`,
            content: code,
          },
        ],
      }),
    });

    if (!response.ok) {
      // rapidapi returns nicely informative error responses often
      const errorText = await response.text();
      return {
        success: false,
        error: `HTTP error! status: ${response.status}\nDetails: ${errorText}`,
      };
    }

    const data = await response.json();

    // OneCompiler returns stdout, stderr, exception, and executionTime
    const output = data.stdout || "";
    const stderr = data.stderr || "";
    const exception = data.exception || "";

    if (stderr || exception) {
      return {
        success: false,
        output: output,
        error: exception ? exception : stderr,
      };
    }

    return {
      success: true,
      output: output || "No output",
    };
  } catch (error) {
    return {
      success: false,
      error: `Failed to execute code: ${error.message}`,
    };
  }
}

function getFileExtension(language) {
  const extensions = {
    javascript: "js",
    python: "py",
    java: "java",
    cpp: "cpp"
  };

  return extensions[language] || "txt";
}

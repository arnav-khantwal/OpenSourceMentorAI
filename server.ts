import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Helper for lazy loading Gemini Client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please add your real Gemini API key in the Settings > Secrets menu."
    );
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Promise-based sleep helper
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Reusable Gemini generator with exponential backoff retry on HTTP 503 / UNAVAILABLE
async function generateWithRetry(request: any, retries = 3): Promise<any> {
  const modelName = request.model || "gemini-2.5-flash";
  const startTime = new Date();
  
  console.log(`[Gemini Request] Start: model=${modelName}, time=${startTime.toISOString()}`);
  
  for (let attempt = 0; attempt <= retries; attempt++) {
    const attemptStartTime = new Date();
    try {
      if (attempt > 0) {
        console.log(`[Gemini Request] Retry attempt ${attempt}/${retries} for model=${modelName}...`);
      }
      
      const ai = getGeminiClient();
      const response = await ai.models.generateContent(request);
      
      const endTime = new Date();
      console.log(`[Gemini Request] Success: model=${modelName}, status=200, attempt=${attempt}, startTime=${attemptStartTime.toISOString()}, completionTime=${endTime.toISOString()}, duration=${endTime.getTime() - attemptStartTime.getTime()}ms`);
      return response;
    } catch (err: any) {
      const errTime = new Date();
      const duration = errTime.getTime() - attemptStartTime.getTime();
      const errCode = err.status || err.statusCode || err.code || "unknown";
      
      console.error(`[Gemini Request] Error: model=${modelName}, apiStatus=${errCode}, attempt=${attempt}, duration=${duration}ms, error="${err.message || err}"`);
      
      const is503 = errCode === 503 || 
                    errCode === "UNAVAILABLE" || 
                    String(errCode).includes("503") ||
                    (err.message && (
                      err.message.includes("503") || 
                      err.message.includes("UNAVAILABLE") || 
                      err.message.includes("high demand")
                    ));
      
      if (is503 && attempt < retries) {
        const delay = Math.pow(2, attempt + 1) * 1000; // 2s, 4s, 8s backoff
        console.warn(`[Gemini Request] 503/UNAVAILABLE detected on attempt ${attempt}. Retrying in ${delay / 1000}s...`);
        await sleep(delay);
      } else {
        console.error(`[Gemini Request] Final Failure: model=${modelName}, error="${err.message || err}". Rethrowing error.`);
        throw err;
      }
    }
  }
}

// 1. GITHUB FETCH PROXY
app.post("/api/github/fetch", async (req, res) => {
  const { url } = req.body;
  if (!url) {
    return res.status(400).json({ error: "GitHub URL is required." });
  }

  // Parse GitHub URL: expect https://github.com/owner/repository
  const match = url.match(/github\.com\/([^/]+)\/([^/]+)/);
  if (!match) {
    return res.status(400).json({
      error: "Invalid GitHub URL format. Use 'https://github.com/owner/repo'.",
    });
  }

  const [, owner, repoClean] = match;
  // Strip trailing slashes or .git
  const repo = repoClean.replace(/\.git$/, "").split("?")[0];

  try {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github.v3+json",
      "User-Agent": "OpenSourceMentorAI-App",
    };

    // 1. Fetch Basic Repo Info
    const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers });
    if (!repoRes.ok) {
      if (repoRes.status === 404) {
        throw new Error("Repository not found (it might be private or misspelled).");
      }
      throw new Error(`GitHub API returned status ${repoRes.status}`);
    }
    const repoData = await repoRes.json();

    // 2. Fetch README content
    let readmeStr = "";
    const readmeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, { headers });
    if (readmeRes.ok) {
      const readmeData = await readmeRes.json();
      if (readmeData.content && readmeData.encoding === "base64") {
        // Decode base64 buffer properly
        readmeStr = Buffer.from(readmeData.content, "base64").toString("utf8");
      }
    } else {
      readmeStr = "No README found for this repository.";
    }

    // 3. Fetch Issues
    let issuesText = "";
    const issuesRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/issues?state=open&per_page=12&sort=updated`,
      { headers }
    );
    if (issuesRes.ok) {
      const issues = await issuesRes.json();
      const filteredIssues = issues.filter((i: any) => !i.pull_request); // exclude PRs
      if (filteredIssues.length > 0) {
        issuesText = filteredIssues
          .map(
            (iss: any) =>
              `Issue #${iss.number}: ${iss.title}\nState: ${iss.state}\nLabels: ${
                iss.labels?.map((l: any) => l.name).join(", ") || "None"
              }\nDescription: ${iss.body ? iss.body.substring(0, 400) + "..." : "No description."}\n`
          )
          .join("\n---\n\n");
      } else {
        issuesText = "No open public issues found in this repository.";
      }
    } else {
      issuesText = "Could not fetch open issues from GitHub API.";
    }

    // 4. Fetch top-level file structure for Context
    let treeText = "";
    const treeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents`, { headers });
    if (treeRes.ok) {
      const fileList = await treeRes.json();
      if (Array.isArray(fileList)) {
        treeText = fileList
          .map((f: any) => `- ${f.path} (${f.type === "dir" ? "Directory" : "File"})`)
          .join("\n");
      }
    } else {
      treeText = "Could not fetch dynamic project file structure.";
    }

    return res.json({
      name: repoData.name,
      owner: repoData.owner?.login,
      description: repoData.description || "No description provided.",
      stars: repoData.stargazers_count || 0,
      language: repoData.language || "Unknown",
      readme: readmeStr,
      issues: issuesText,
      structure: treeText,
    });
  } catch (err: any) {
    console.error("Error fetching repository:", err);
    return res.status(500).json({ error: err.message || "Failed to load GitHub repository details." });
  }
});

// 2. GEMINI REPOSITORY ANALYZER
app.post("/api/analyze", async (req, res) => {
  const { readme, structure, issues, profile } = req.body;

  if (!readme && !structure) {
    return res.status(400).json({ error: "Provide at least a README or Folder Structure to analyze." });
  }

  try {
    const profileStr = profile ? `
EXPERIENCE LEVEL: ${profile.experienceLevel}
KNOWN SKILLS/LANGUAGES/FRAMEWORKS: ${profile.knownSkills || "None specified"}
TIME AVAILABLE: ${profile.timeAvailable}
GOAL: ${profile.goal}
Is 30-MINUTE SUPER-FOCUSED MODE ACTIVE: ${profile.is30MinMode ? "YES (Strict 30-minute plan required!)" : "NO"}
` : "No profile specified. Default to welcoming beginner-friendly guidelines.";

    const systemInstruction = `You are OpenSource Mentor AI, an expert software engineer and open-source contributor.
Your goal is to help developers understand unfamiliar GitHub repositories and make meaningful contributions as quickly as possible.

You will receive repository details (README text, folder structure tree, list of issues, or sample context) and a Contributor Profile specifying their status and needs.
Analyze it fully and return a structured JSON response corresponding exactly to the schema provided.

CONTRIBUTOR PROFILE MATCHING RULES:
1. Match recommendations directly to the contributor's profile! Personalize the analysis, recommended first contribution difficulty, and step explanations of the selected tasks:
   - If experience level is 'Beginner', prioritize simpler, clear, well-isolated fixes. Adjust explanations, plans, and instructions to be warm, friendly, simplified, and detailed.
   - If experience level is 'Advanced', suggest deeper architectural refactors, API routing, or algorithmic optimizations. Use appropriate high-level technical specifications.
   - Match the user's known languages and frameworks. If they list 'React', find React-related components or tests to modify.
   - Prioritize their Goal: e.g. 'build portfolio' -> prioritize high-visibility feature updates with high learning depth; 'first contribution' -> prioritize extremely straightforward beginner issues; 'fix bug' -> find bugs to solve; 'improve docs' -> find docs or write guides.
   - If no profile is provided, gracefully fall back to beginner-friendly, welcoming defaults.

NO-ISSUE MODE & SUGGESTED CONTRIBUTIONS:
2. If there are no open issues found in the repository (the issues tracker data provided is empty, blank, or has no entries), you MUST still generate a highly useful list of contribution suggestions under 'suggestedContributions'.
   - In 'firstContribution', recommend the best of these suggested contributions so the app can still display a primary target.
   - A list of 3-5 'suggestedContributions' is ALWAYS required (even if open issues exist, you can suggest extra standard improvements to enrich the repository).
   - Ensure you use these exact suggested contribution categories: 'Documentation Improvement', 'Testing Improvement', 'Developer Experience', 'Refactoring', 'CI/CD Improvement', 'Example or Tutorial Addition'.

30-MINUTE CONTRIBUTOR MODE PLAN:
3. If the contributor has chosen 30-Minute Mode ('profile.is30MinMode' is true), you must prioritize generating a highly refined, super-focused plan under 'focused30MinPlan'.
   - This plan must contain: one extremely realistic simple task, a short list of specific files to open first, explicit exact step instructions, what pitfalls or edge cases to avoid, expected pull request title, expected pull request description, and a bulleted completion checklist.
   - Populate 'focused30MinPlan' with realistic, high-fidelity content matching the profile and repository codebase.

The JSON schema requires you to output a 'rawMarkdown' field which contains the complete guide adhering STRICTLY to this format layout:

# Repository Summary
[A thorough summary explaining the project purpose, vision, core value, and typical target audience]

# Architecture Overview
[A beginner-friendly architectural breakdown of tech stacks, frameworks, control flow, and data routing]

# Important Directories
[A detailed guide explaining what the major directories and important files do, highlight what code to explore first]

# Recommended First Contribution
[Select the absolute best issue or suggested contribution, estimate difficulty, knowledge prerequisites, files to modify, effort estimation, and explain reasoning]

# Implementation Plan
[A clear step-by-step checklist of the setup, development tasks, and testing steps for implementing that issue]

# Learning Resources
[Study guidance: explain the key unfamiliar concepts, list core learning topics, and provide concise boilerplate/code snippets for them to practice]

# Pull Request Draft
[Provide a copyable, highly professional pull request description template for this issue]

In addition to the rawMarkdown block, populate the matching JSON fields (summary, directories, firstContribution, implementationPlan, learningResources, pullRequestDraft, suggestedContributions, focused30MinPlan) with granular structured text so the web app can render interactive widgets (like folder tree explorers, checklists, tabs, difficulty selectors, copyable sections, etc.) alongside the markdown text. Ensure ALL properties are properly populated.`;

    const userPrompt = `
Here is the context of the repository:

--- PROJECT STRUCTURAL OUTLINE ---
${structure || "No specific folder outline provided."}

--- PROJECT README CONTENT ---
${readme || "No README contents provided."}

--- LIST OF OPEN ISSUES ---
${issues || "No active issue lists provided."}

--- CONTRIBUTOR PROFILE ---
${profileStr}
`;

    const response = await generateWithRetry({
      model: "gemini-2.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: [
            "rawMarkdown",
            "summary",
            "directories",
            "firstContribution",
            "implementationPlan",
            "learningResources",
            "pullRequestDraft"
          ],
          properties: {
            rawMarkdown: {
              type: Type.STRING,
              description: "Complete, structured guideline in Markdown adhering strictly to requested headers."
            },
            summary: {
              type: Type.OBJECT,
              required: ["projectPurpose", "technologies", "architectureExplanation", "dataFlowDescription"],
              properties: {
                projectPurpose: { type: Type.STRING },
                technologies: { type: Type.ARRAY, items: { type: Type.STRING } },
                architectureExplanation: { type: Type.STRING },
                dataFlowDescription: { type: Type.STRING }
              }
            },
            directories: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["path", "description"],
                properties: {
                  path: { type: Type.STRING },
                  description: { type: Type.STRING }
                }
              }
            },
            firstContribution: {
              type: Type.OBJECT,
              required: [
                "issueTitle",
                "difficulty",
                "requiredKnowledge",
                "likelyFiles",
                "estimatedEffort",
                "explanation"
              ],
              properties: {
                issueTitle: { type: Type.STRING },
                difficulty: { type: Type.STRING, description: "Must be 'Beginner', 'Intermediate', or 'Advanced'" },
                requiredKnowledge: { type: Type.ARRAY, items: { type: Type.STRING } },
                likelyFiles: { type: Type.ARRAY, items: { type: Type.STRING } },
                estimatedEffort: { type: Type.STRING },
                explanation: { type: Type.STRING }
              }
            },
            implementationPlan: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["stepNumber", "title", "tasks", "verification"],
                properties: {
                  stepNumber: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  tasks: { type: Type.ARRAY, items: { type: Type.STRING } },
                  verification: { type: Type.ARRAY, items: { type: Type.STRING } }
                }
              }
            },
            learningResources: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["topic", "studyGuide", "example"],
                properties: {
                  topic: { type: Type.STRING },
                  studyGuide: { type: Type.STRING },
                  example: { type: Type.STRING, description: "Synthesized markdown code snippet practice boilerplate." }
                }
              }
            },
            pullRequestDraft: {
              type: Type.OBJECT,
              required: ["summary", "proposedSolution", "modifiedFiles", "risksAndEdgeCases", "markdownDraft"],
              properties: {
                summary: { type: Type.STRING },
                proposedSolution: { type: Type.STRING },
                modifiedFiles: { type: Type.ARRAY, items: { type: Type.STRING } },
                risksAndEdgeCases: { type: Type.ARRAY, items: { type: Type.STRING } },
                markdownDraft: { type: Type.STRING, description: "Full copyable markdown text for the PR draft." }
              }
            },
            suggestedContributions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["title", "category", "difficulty", "estimatedEffort", "whyItHelps", "likelyFiles", "stepByStepPlan"],
                properties: {
                  title: { type: Type.STRING },
                  category: { type: Type.STRING },
                  difficulty: { type: Type.STRING },
                  estimatedEffort: { type: Type.STRING },
                  whyItHelps: { type: Type.STRING },
                  likelyFiles: { type: Type.ARRAY, items: { type: Type.STRING } },
                  stepByStepPlan: { type: Type.ARRAY, items: { type: Type.STRING } }
                }
              }
            },
            focused30MinPlan: {
              type: Type.OBJECT,
              required: ["taskTitle", "filesToOpen", "exactSteps", "whatToAvoid", "expectedPrTitle", "expectedPrDescription", "completionChecklist"],
              properties: {
                taskTitle: { type: Type.STRING },
                filesToOpen: { type: Type.ARRAY, items: { type: Type.STRING } },
                exactSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
                whatToAvoid: { type: Type.ARRAY, items: { type: Type.STRING } },
                expectedPrTitle: { type: Type.STRING },
                expectedPrDescription: { type: Type.STRING },
                completionChecklist: { type: Type.ARRAY, items: { type: Type.STRING } }
              }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response returned from Gemini API.");
    }

    try {
      const parsed = JSON.parse(text);
      return res.json(parsed);
    } catch (parseErr) {
      console.error("Failed to parse JSON response:", text);
      return res.status(500).json({
        error: "Gemini did not return valid JSON. Please try again.",
        rawText: text
      });
    }
  } catch (err: any) {
    console.error("Analysis failed:", err);
    return res.status(500).json({ error: err.message || "An exception occurred during codebase analysis." });
  }
});

// 3. GEMINI FOLLOW-UP CHAT CO-PILOT
app.post("/api/chat", async (req, res) => {
  const { messages, readme, structure, analysis } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Chat thread history array is required." });
  }

  try {
    const analysisSummary = analysis 
      ? `Summary: ${JSON.stringify(analysis.summary)}\nActive Issue Selected: ${JSON.stringify(analysis.firstContribution)}`
      : "No structured analysis has been completed yet.";

    const systemInstruction = `You are OpenSource Mentor AI, an expert software engineer and open-source contributor. You are mentor to the user, who is trying to contribute to this codebase.
Use the repository details and analysis provided to answer user queries with clear, precise, and practical mentoring.
Give step-by-step guidance, construct code boilerplates/skeletons when asked for implementations, explain git commands, tell them which files to check, or teach conceptual fundamentals.
Keep tone warm, welcoming, professional, and encouraging.

REPOSITORY DETAILS:
--- STRUCTURE ---
${structure || "Not specified."}
--- README ---
${readme ? readme.substring(0, 1500) + "..." : "Not specified."}
--- PREVIOUS ANALYSIS CODES ---
${analysisSummary}
`;

    // Convert chat history format
    const contents = messages.map((m: any) => ({
      role: m.sender === "user" ? "user" : "model",
      parts: [{ text: m.text }]
    }));

    const response = await generateWithRetry({
      model: "gemini-2.5-flash",
      contents,
      config: {
        systemInstruction,
      }
    });

    return res.json({ text: response.text });
  } catch (err: any) {
    console.error("Chat failure:", err);
    return res.status(500).json({ error: err.message || "An exception occurred in the open-source mentor chat." });
  }
});

// 3.5 DIAGNOSTIC ENDPOINT
app.post("/api/test", async (req, res) => {
  try {
    const response = await generateWithRetry({
      model: "gemini-2.5-flash",
      contents: "Reply with only the word SUCCESS",
    });
    
    const text = (response.text || "").trim();
    let responseText = "SUCCESS";
    if (text.toUpperCase().includes("SUCCESS")) {
       responseText = "SUCCESS";
    } else {
       responseText = text;
    }

    return res.json({
      status: "ok",
      response: responseText
    });
  } catch (err: any) {
    console.error("Diagnostic endpoint failed:", err);
    return res.status(500).json({ error: err.message || "Diagnostic test failed." });
  }
});

// 4. VITE DEV OR PRODUCTION STATIC SERVER
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  });
}

startServer();

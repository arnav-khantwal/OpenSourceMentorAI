import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

// ─── Phase 1: Microsoft Foundry imports ───────────────────────────────────────
// Package: @azure/ai-projects (npm install @azure/ai-projects@2.0.0)
// Package: @azure/identity   (npm install @azure/identity)
// Both verified against official Microsoft Foundry documentation June 2026.
import { AIProjectClient } from "@azure/ai-projects";
import { DefaultAzureCredential } from "@azure/identity";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// ─── Existing: Gemini client (UNCHANGED) ─────────────────────────────────────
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

// ─── Phase 1: Microsoft Foundry client (lazy singleton) ──────────────────────
// Constructed once on first use. If env vars are missing the error surfaces at
// request time with a clear message, not at startup.
let foundryClient: AIProjectClient | null = null;

function getFoundryClient(): AIProjectClient {
  const endpoint = process.env.AZURE_AI_PROJECT_ENDPOINT;
  if (!endpoint || endpoint.trim() === "") {
    throw new Error(
      "AZURE_AI_PROJECT_ENDPOINT is not set. " +
        "Find it in: Foundry portal → your project → Overview → 'Project endpoint'. " +
        "Format: https://<resource>.services.ai.azure.com/api/projects/<project>"
    );
  }
  if (!foundryClient) {
    console.log(
      `[Foundry] Initialising AIProjectClient → ${endpoint}`
    );
    // DefaultAzureCredential resolves credentials in this order for local dev:
    // 1. Environment variables (AZURE_CLIENT_ID, AZURE_CLIENT_SECRET, AZURE_TENANT_ID)
    // 2. Azure CLI  ← simplest for local: run `az login` then `az account set --subscription <id>`
    // 3. Managed Identity (when deployed to Azure)
    foundryClient = new AIProjectClient(endpoint, new DefaultAzureCredential());
  }
  return foundryClient;
}

// ─── Existing: sleep helper (UNCHANGED) ──────────────────────────────────────
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// ─── Existing: Gemini retry wrapper (UNCHANGED) ───────────────────────────────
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

      const is503 =
        errCode === 503 ||
        errCode === "UNAVAILABLE" ||
        String(errCode).includes("503") ||
        (err.message &&
          (err.message.includes("503") ||
            err.message.includes("UNAVAILABLE") ||
            err.message.includes("high demand")));

      if (is503 && attempt < retries) {
        const delay = Math.pow(2, attempt + 1) * 1000;
        console.warn(`[Gemini Request] 503/UNAVAILABLE detected on attempt ${attempt}. Retrying in ${delay / 1000}s...`);
        await sleep(delay);
      } else {
        console.error(`[Gemini Request] Final Failure: model=${modelName}, error="${err.message || err}". Rethrowing error.`);
        throw err;
      }
    }
  }
}

// ─── Existing: 1. GITHUB FETCH PROXY (UNCHANGED) ─────────────────────────────
app.post("/api/github/fetch", async (req, res) => {
  const { url } = req.body;
  if (!url) {
    return res.status(400).json({ error: "GitHub URL is required." });
  }

  const match = url.match(/github\.com\/([^/]+)\/([^/]+)/);
  if (!match) {
    return res.status(400).json({
      error: "Invalid GitHub URL format. Use 'https://github.com/owner/repo'.",
    });
  }

  const [, owner, repoClean] = match;
  const repo = repoClean.replace(/\.git$/, "").split("?")[0];

  try {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github.v3+json",
      "User-Agent": "OpenSourceMentorAI-App",
    };

    const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers });
    if (!repoRes.ok) {
      if (repoRes.status === 404) {
        throw new Error("Repository not found (it might be private or misspelled).");
      }
      throw new Error(`GitHub API returned status ${repoRes.status}`);
    }
    const repoData = await repoRes.json();

    let readmeStr = "";
    const readmeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, { headers });
    if (readmeRes.ok) {
      const readmeData = await readmeRes.json();
      if (readmeData.content && readmeData.encoding === "base64") {
        readmeStr = Buffer.from(readmeData.content, "base64").toString("utf8");
      }
    } else {
      readmeStr = "No README found for this repository.";
    }

    let issuesText = "";
    const issuesRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/issues?state=open&per_page=12&sort=updated`,
      { headers }
    );
    if (issuesRes.ok) {
      const issues = await issuesRes.json();
      const filteredIssues = issues.filter((i: any) => !i.pull_request);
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

// ─── Existing: 2. GEMINI REPOSITORY ANALYZER (UNCHANGED) ─────────────────────
app.post("/api/analyze", async (req, res) => {
  const { readme, structure, issues } = req.body;

  if (!readme && !structure) {
    return res.status(400).json({ error: "Provide at least a README or Folder Structure to analyze." });
  }

  try {
    const systemInstruction = `You are OpenSource Mentor AI, an expert software engineer and open-source contributor.
Your goal is to help developers understand unfamiliar GitHub repositories and make meaningful contributions as quickly as possible.

You will receive repository details (README text, folder structure tree, list of issues, or sample context).
Analyze it fully and return a structured JSON response corresponding exactly to the schema provided.

The JSON schema requires you to output a 'rawMarkdown' field which contains the complete guide adhering STRICTLY to this format layout:

# Repository Summary
[A thorough summary explaining the project purpose, vision, core value, and typical target audience]

# Architecture Overview
[A beginner-friendly architectural breakdown of tech stacks, frameworks, control flow, and data routing]

# Important Directories
[A detailed guide explaining what the major directories and important files do, highlight what code to explore first]

# Recommended First Contribution
[Select the absolute best issue for a beginner/first contribution, estimate difficulty, knowledge prerequisites, files to modify, effort estimation, and explain reasoning]

# Implementation Plan
[A clear step-by-step checklist of the setup, development tasks, and testing steps for implementing that issue]

# Learning Resources
[Study guidance: explain the key unfamiliar concepts, list core learning topics, and provide concise boilerplate/code code snippets for them to practice]

# Pull Request Draft
[Provide a copyable, highly professional pull request description template for this issue]

In addition to the rawMarkdown block, populate the matching JSON fields (summary, directories, firstContribution, implementationPlan, learningResources, pullRequestDraft) with granular structured text so the web app can render interactive widgets (like folder tree explorers, checklists, tabs, difficulty selectors, copyable sections, etc.) alongside the markdown text.`;

    const userPrompt = `
Here is the context of the repository:

--- PROJECT STRUCTURAL OUTLINE ---
${structure || "No specific folder outline provided."}

--- PROJECT README CONTENT ---
${readme || "No README contents provided."}

--- LIST OF OPEN ISSUES ---
${issues || "No active issue lists provided."}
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
            "pullRequestDraft",
          ],
          properties: {
            rawMarkdown: {
              type: Type.STRING,
              description:
                "Complete, structured guideline in Markdown adhering strictly to requested headers.",
            },
            summary: {
              type: Type.OBJECT,
              required: ["projectPurpose", "technologies", "architectureExplanation", "dataFlowDescription"],
              properties: {
                projectPurpose: { type: Type.STRING },
                technologies: { type: Type.ARRAY, items: { type: Type.STRING } },
                architectureExplanation: { type: Type.STRING },
                dataFlowDescription: { type: Type.STRING },
              },
            },
            directories: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["path", "description"],
                properties: {
                  path: { type: Type.STRING },
                  description: { type: Type.STRING },
                },
              },
            },
            firstContribution: {
              type: Type.OBJECT,
              required: [
                "issueTitle",
                "difficulty",
                "requiredKnowledge",
                "likelyFiles",
                "estimatedEffort",
                "explanation",
              ],
              properties: {
                issueTitle: { type: Type.STRING },
                difficulty: { type: Type.STRING, description: "Must be 'Beginner', 'Intermediate', or 'Advanced'" },
                requiredKnowledge: { type: Type.ARRAY, items: { type: Type.STRING } },
                likelyFiles: { type: Type.ARRAY, items: { type: Type.STRING } },
                estimatedEffort: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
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
                  verification: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
              },
            },
            learningResources: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["topic", "studyGuide", "example"],
                properties: {
                  topic: { type: Type.STRING },
                  studyGuide: { type: Type.STRING },
                  example: {
                    type: Type.STRING,
                    description: "Synthesized markdown code snippet practice boilerplate.",
                  },
                },
              },
            },
            pullRequestDraft: {
              type: Type.OBJECT,
              required: ["summary", "proposedSolution", "modifiedFiles", "risksAndEdgeCases", "markdownDraft"],
              properties: {
                summary: { type: Type.STRING },
                proposedSolution: { type: Type.STRING },
                modifiedFiles: { type: Type.ARRAY, items: { type: Type.STRING } },
                risksAndEdgeCases: { type: Type.ARRAY, items: { type: Type.STRING } },
                markdownDraft: {
                  type: Type.STRING,
                  description: "Full copyable markdown text for the PR draft.",
                },
              },
            },
          },
        },
      },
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
        rawText: text,
      });
    }
  } catch (err: any) {
    console.error("Analysis failed:", err);
    return res.status(500).json({ error: err.message || "An exception occurred during codebase analysis." });
  }
});

// ─── Existing: 3. GEMINI FOLLOW-UP CHAT CO-PILOT (UNCHANGED) ─────────────────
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

    const contents = messages.map((m: any) => ({
      role: m.sender === "user" ? "user" : "model",
      parts: [{ text: m.text }],
    }));

    const response = await generateWithRetry({
      model: "gemini-2.5-flash",
      contents,
      config: {
        systemInstruction,
      },
    });

    return res.json({ text: response.text });
  } catch (err: any) {
    console.error("Chat failure:", err);
    return res.status(500).json({ error: err.message || "An exception occurred in the open-source mentor chat." });
  }
});

// ─── Existing: 3.5 GEMINI DIAGNOSTIC ENDPOINT (UNCHANGED) ────────────────────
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
      response: responseText,
    });
  } catch (err: any) {
    console.error("Diagnostic endpoint failed:", err);
    return res.status(500).json({ error: err.message || "Diagnostic test failed." });
  }
});

// ─── Phase 1: 4. MICROSOFT FOUNDRY CONNECTIVITY TEST ─────────────────────────
//
// Endpoint: POST /api/test-foundry
//
// Purpose : Prove end-to-end connectivity to Microsoft Foundry using the
//           officially supported @azure/ai-projects SDK (version 2.0.0).
//           Sends a single Responses API call and validates the reply.
//
// SDK refs:
//   AIProjectClient     → @azure/ai-projects
//   getOpenAIClient()   → returns an authenticated OpenAI client bound to the
//                         Foundry project; verified from official MS docs.
//   openai.responses.create() → OpenAI Responses protocol (the standard pattern
//                         for both plain inference and agent-backed responses).
//   response.output_text → top-level string accessor on the Responses object.
//
app.post("/api/test-foundry", async (req, res) => {
  const startTime = Date.now();

  console.log("[Foundry Test] POST /api/test-foundry received");

  // Validate the model deployment name before any network call
  const deploymentName = (process.env.AZURE_AI_MODEL_DEPLOYMENT_NAME ?? "").trim();
  if (!deploymentName) {
    console.error("[Foundry Test] AZURE_AI_MODEL_DEPLOYMENT_NAME is not set");
    return res.status(500).json({
      success: false,
      error:
        "AZURE_AI_MODEL_DEPLOYMENT_NAME is not set. " +
        "Find it in: Foundry portal → your project → Models + endpoints → Name column.",
    });
  }

  try {
    // Lazily initialise the Foundry project client (validates AZURE_AI_PROJECT_ENDPOINT)
    const project = getFoundryClient();

    // Get an OpenAI-compatible client authenticated against this Foundry project.
    // This is a synchronous call that returns a pre-configured openai.OpenAI instance.
    // Source: @azure/ai-projects 2.0.0 README + Microsoft Foundry quickstart docs.
    const openai = project.getOpenAIClient();

    console.log(
      `[Foundry Test] Calling openai.responses.create — model="${deploymentName}"`
    );

    // Single-turn inference via the OpenAI Responses protocol.
    // No agent, no conversation object, no tools — simplest possible call.
    const response = await openai.responses.create({
      model: deploymentName,
      input: "Reply with only the word SUCCESS",
    });

    const elapsed = Date.now() - startTime;

    // response.output_text is the top-level text accessor on the Responses object.
    // It is a string (possibly empty if the model returned no text content).
    const rawText: string = response.output_text ?? "";
    const normalised = rawText.trim().toUpperCase();

    console.log(
      `[Foundry Test] Response received in ${elapsed}ms — raw="${rawText}"`
    );

    if (normalised.includes("SUCCESS")) {
      // Exact match: connectivity fully confirmed
      return res.json({
        success: true,
        response: "SUCCESS",
        raw: rawText,
        model: deploymentName,
        latencyMs: elapsed,
      });
    }

    // The call succeeded but the model replied with unexpected text.
    // Connectivity is working — flag it as a warning rather than an error.
    console.warn(
      `[Foundry Test] Unexpected model reply: "${rawText}". ` +
        "Foundry connectivity is working; check model instructions or deployment."
    );
    return res.json({
      success: true,
      response: rawText,
      warning:
        "Foundry connectivity confirmed but model did not reply 'SUCCESS'. " +
        "Check the deployment name or try re-running the test.",
      model: deploymentName,
      latencyMs: elapsed,
    });
  } catch (err: any) {
    const elapsed = Date.now() - startTime;

    // Extract the most useful error message from Azure SDK error shapes
    const message: string =
      err?.message ??
      err?.error?.message ??
      "Unknown error contacting Microsoft Foundry";

    // Provide actionable hints for the two most common local-dev failures
    let hint = "";
    const msgLower = message.toLowerCase();
    if (
      msgLower.includes("credential") ||
      msgLower.includes("token") ||
      msgLower.includes("auth") ||
      msgLower.includes("401")
    ) {
      hint =
        " — run `az login` and ensure your subscription is active: `az account set --subscription <id>`";
    } else if (msgLower.includes("404") || msgLower.includes("not found")) {
      hint =
        " — verify AZURE_AI_PROJECT_ENDPOINT is the exact URL from Foundry portal → Overview, " +
        "and AZURE_AI_MODEL_DEPLOYMENT_NAME matches the Name column in Models + endpoints";
    } else if (msgLower.includes("403") || msgLower.includes("forbidden") || msgLower.includes("authorization")) {
      hint =
        " — your account may lack the 'Azure AI Developer' or 'Contributor' role on the Foundry resource. " +
        "Add it in: Azure portal → your Foundry resource → Access Control (IAM)";
    }

    console.error(`[Foundry Test] Failed after ${elapsed}ms:`, err);

    return res.status(500).json({
      success: false,
      error: message + hint,
      latencyMs: elapsed,
    });
  }
});

// ─── Existing: VITE DEV OR PRODUCTION STATIC SERVER (UNCHANGED) ───────────────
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
    console.log(`Server running on port ${PORT} in ${process.env.NODE_ENV || "development"} mode`);
  });
}

startServer();

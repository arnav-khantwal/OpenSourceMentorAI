import React, { useState } from "react";
import { Link2, Sparkles, Code, FileText, AlertCircle, Play, ChevronRight, Star, AlertTriangle, BookOpen } from "lucide-react";
import { PRESET_REPOS, RepoPreset } from "../data";

import { ContributorProfile } from "../types";

interface RepoFetcherProps {
  onAnalyze: (config: {
    readme: string;
    structure: string;
    issues: string;
    repoName?: string;
    repoOwner?: string;
    profile: ContributorProfile;
  }) => void;
  isAnalyzing: boolean;
}

type InputTab = "readme" | "structure" | "issues";

export default function RepoFetcher({ onAnalyze, isAnalyzing }: RepoFetcherProps) {
  const [githubUrl, setGithubUrl] = useState("");
  const [readme, setReadme] = useState("");
  const [structure, setStructure] = useState("");
  const [issues, setIssues] = useState("");
  const [repoName, setRepoName] = useState("");
  const [repoOwner, setRepoOwner] = useState("");

  const [experienceLevel, setExperienceLevel] = useState<"Beginner" | "Intermediate" | "Advanced">("Beginner");
  const [knownSkills, setKnownSkills] = useState("");
  const [timeAvailable, setTimeAvailable] = useState<"30 minutes" | "2 hours" | "weekend">("2 hours");
  const [goal, setGoal] = useState<"first contribution" | "learn codebase" | "fix bug" | "improve docs" | "build portfolio">("first contribution");
  const [is30MinMode, setIs30MinMode] = useState(false);

  const [activeTab, setActiveTab] = useState<InputTab>("readme");
  const [isLoadingGithub, setIsLoadingGithub] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Load preset template
  const handleLoadPreset = (preset: RepoPreset) => {
    setReadme(preset.readme);
    setStructure(preset.structure);
    setIssues(preset.issues);
    setRepoName(preset.name);
    setRepoOwner(preset.owner);
    setGithubUrl(`https://github.com/${preset.owner}/${preset.name}`);
    setFetchError(null);
  };

  // Call dynamic Github fetcher
  const handleFetchGithub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!githubUrl.trim()) return;

    setIsLoadingGithub(true);
    setFetchError(null);

    try {
      const response = await fetch("/api/github/fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: githubUrl })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to fetch repository metadata.");
      }

      setReadme(data.readme);
      setStructure(data.structure);
      setIssues(data.issues);
      setRepoName(data.name);
      setRepoOwner(data.owner);
      setFetchError(null);
    } catch (err: any) {
      console.error(err);
      setFetchError(err.message || "Something went wrong fetching GitHub data. Do you have internet coverage?");
    } finally {
      setIsLoadingGithub(false);
    }
  };

  const handleStartAnalysis = () => {
    if (!readme.trim() && !structure.trim()) {
      setFetchError("Please load a GitHub repository, select a micro-demo template, or paste repository detail parameters manually.");
      return;
    }
    onAnalyze({
      readme,
      structure,
      issues,
      repoName: repoName || "custom-repo",
      repoOwner: repoOwner || "developer",
      profile: {
        experienceLevel,
        knownSkills,
        timeAvailable,
        goal,
        is30MinMode
      }
    });
  };

  return (
    <div className="space-y-8" id="repo-fetcher-suite">
      {/* Curated Sandboxes Section */}
      <section id="preset-sandboxes" className="font-sans">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-slate-900 font-sans font-bold text-base">Curated Contribution Presets</h2>
            <p className="text-slate-500 text-xs mt-0.5">Load pre-configured sandboxes instantly with real logs, files, and issues.</p>
          </div>
          <div className="hidden sm:inline-flex items-center space-x-1.5 text-xs text-slate-400 font-mono">
            <Sparkles className="h-3.5 w-3.5 text-blue-500 animate-pulse" />
            <span>Click to import context</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PRESET_REPOS.map((preset) => {
            const isSelected = repoName === preset.name && repoOwner === preset.owner;
            return (
              <div
                key={preset.id}
                onClick={() => handleLoadPreset(preset)}
                className={`p-4 bg-white border rounded-xl shadow-xs hover:shadow-md cursor-pointer transition-all flex flex-col justify-between group ${
                  isSelected
                    ? "border-blue-505 ring-2 ring-blue-500/10 bg-slate-50/30 border-blue-600"
                    : "border-slate-200 hover:border-slate-350 hover:bg-slate-50/40"
                }`}
                id={`preset-card-${preset.id}`}
              >
                <div>
                  <div className="flex justify-between items-start mb-2.5">
                    <span className={`font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border transition-colors ${
                      isSelected 
                        ? "bg-blue-50 text-blue-700 border-blue-200" 
                        : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}>
                      {preset.owner}/{preset.name}
                    </span>
                    <div className="flex items-center space-x-1 text-slate-400 text-xs">
                      <Star className="h-3.5 w-3.5 fill-yellow-400 stroke-yellow-500" />
                      <span className="font-medium text-slate-600">{preset.stars}</span>
                    </div>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                    {preset.name === "nanodom" ? "NanoDOM Engine" : preset.name === "secureshield-express" ? "SecureShield Middleware" : "TaskSpark Workdesk"}
                  </h3>
                  <p className="text-slate-550 text-xs mt-2 line-clamp-2 leading-relaxed">
                    {preset.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-mono text-slate-500">{preset.language}</span>
                  <span className="text-blue-600 font-bold group-hover:translate-x-0.5 transition-transform inline-flex items-center font-sans text-xs">
                    Load Preset <ChevronRight className="h-3.5 w-3.5 inline-block ml-0.5 text-blue-500" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* GitHub URL URL Form */}
      <section id="github-url-importer" className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <h3 className="text-sm font-bold text-blue-900 mb-1.5 flex items-center space-x-2">
          <Link2 className="h-4 w-4 text-blue-600" />
          <span>Connect Dynamic GitHub Repository</span>
        </h3>
        <p className="text-slate-550 text-xs mb-4">
          Connect any public repository! We will securely fetch its README and issues to build an onboarding guide.
        </p>

        <form onSubmit={handleFetchGithub} className="flex gap-2.5">
          <input
            type="text"
            placeholder="e.g. https://github.com/facebook/react (Public Repos Only)"
            value={githubUrl}
            onChange={(e) => setGithubUrl(e.target.value)}
            disabled={isLoadingGithub || isAnalyzing}
            className="flex-1 px-3.5 py-2 border border-slate-300 rounded-lg text-sm bg-white placeholder-slate-400 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-shadow disabled:opacity-60"
            id="url-input-box"
          />
          <button
            type="submit"
            disabled={isLoadingGithub || isAnalyzing || !githubUrl.trim()}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider px-5 py-2.5 rounded transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center space-x-1.5 shadow-sm"
            id="fetch-repo-btn"
          >
            {isLoadingGithub ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Fetching...</span>
              </>
            ) : (
              <span>Load Repository</span>
            )}
          </button>
        </form>

        {fetchError && (
          <div className="mt-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs px-3.5 py-2.5 rounded-lg flex items-start space-x-2" id="fetch-error-badge">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="font-sans leading-relaxed">
              <span className="font-semibold block mb-0.5">Import Notice</span>
              {fetchError}
            </div>
          </div>
        )}
      </section>

      {/* Manual Input Workspace */}
      <section id="manual-workspace-section" className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        {/* Navigation Head */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800 flex items-center space-x-2">
              <Code className="h-4.5 w-4.5 text-blue-600" />
              <span>Workspace Parameters Editor</span>
            </h3>
            <p className="text-slate-500 text-[11px] mt-0.5">
              Refine or copy-paste repository fields manually below before triggering the AI Mentor.
            </p>
          </div>

          {/* Active Preset Banner */}
          {repoName && (
            <div className="inline-flex items-center space-x-1.5 self-start bg-blue-50 px-3 py-1 rounded-full text-blue-800 text-xs font-mono font-bold border border-blue-250">
              <BookOpen className="h-3 w-3 text-blue-500" />
              <span>Loaded: {repoOwner && `${repoOwner}/`}{repoName}</span>
            </div>
          )}
        </div>

        {/* Workspace Panels */}
        <div className="border-b border-slate-200 bg-slate-50/50 px-6 flex space-x-3.5 pt-2">
          <button
            onClick={() => setActiveTab("readme")}
            className={`pb-2.5 text-xs font-bold cursor-pointer relative border-b-2 transition-all ${
              activeTab === "readme" ? "border-blue-600 text-blue-700" : "border-transparent text-slate-400 hover:text-slate-650"
            }`}
            id="tab-readme-btn"
          >
            <div className="inline-flex items-center space-x-1.5">
              <FileText className="h-3.5 w-3.5" />
              <span>README.md ({readme ? `${readme.length} chars` : "empty"})</span>
            </div>
          </button>

          <button
            onClick={() => setActiveTab("structure")}
            className={`pb-2.5 text-xs font-bold cursor-pointer relative border-b-2 transition-all ${
              activeTab === "structure" ? "border-blue-600 text-blue-700" : "border-transparent text-slate-400 hover:text-slate-650"
            }`}
            id="tab-structure-btn"
          >
            <div className="inline-flex items-center space-x-1.5">
              <Code className="h-3.5 w-3.5" />
              <span>File Outline ({structure ? `${structure.split("\n").length} rows` : "empty"})</span>
            </div>
          </button>

          <button
            onClick={() => setActiveTab("issues")}
            className={`pb-2.5 text-xs font-bold cursor-pointer relative border-b-2 transition-all ${
              activeTab === "issues" ? "border-blue-600 text-blue-700" : "border-transparent text-slate-400 hover:text-slate-650"
            }`}
            id="tab-issues-btn"
          >
            <div className="inline-flex items-center space-x-1.5">
              <AlertCircle className="h-3.5 w-3.5" />
              <span>Open Issues ({issues ? `${issues.split("\n\n").length} logs` : "empty"})</span>
            </div>
          </button>
        </div>

        {/* Text Area Workspace */}
        <div className="p-6">
          {activeTab === "readme" && (
            <div className="space-y-2">
              <label className="text-slate-500 font-sans text-xs flex justify-between">
                <span>Core Project Context Markdown:</span>
                <span className="text-[10px]">Markdown tags supported</span>
              </label>
              <textarea
                placeholder="# Repository Purpose..."
                value={readme}
                onChange={(e) => setReadme(e.target.value)}
                className="w-full text-slate-800 font-mono text-xs p-4 border border-slate-200 rounded-lg h-72 bg-slate-50/10 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-y leading-relaxed"
                id="textarea-readme"
              />
            </div>
          )}

          {activeTab === "structure" && (
            <div className="space-y-2">
              <label className="text-slate-500 font-sans text-xs flex justify-between">
                <span>Folders Outline & Major Files Tree:</span>
                <span className="text-[10px]">Indented formatting helpful</span>
              </label>
              <textarea
                placeholder="- src/&#10;  - index.ts (main program)&#10;  - components/"
                value={structure}
                onChange={(e) => setStructure(e.target.value)}
                className="w-full text-slate-800 font-mono text-xs p-4 border border-slate-200 rounded-lg h-72 bg-slate-50/10 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-y leading-relaxed"
                id="textarea-structure"
              />
            </div>
          )}

          {activeTab === "issues" && (
            <div className="space-y-2">
              <label className="text-slate-500 font-sans text-xs flex justify-between">
                <span>Issue Tracker Details:</span>
                <span className="text-[10px]">List outstanding issues or features</span>
              </label>
              <textarea
                placeholder="Issue #100: Add dark mode toggle button...&#10;Description: Users want a dark mode in workspace."
                value={issues}
                onChange={(e) => setIssues(e.target.value)}
                className="w-full text-slate-800 font-mono text-xs p-4 border border-slate-200 rounded-lg h-72 bg-slate-50/10 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-y leading-relaxed"
                id="textarea-issues"
              />
            </div>
          )}
        </div>
      </section>

      {/* Contributor Profile Form */}
      <section id="contributor-profile-card" className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs font-sans">
        <h3 className="text-sm font-bold text-blue-900 mb-1.5 flex items-center space-x-2">
          <Sparkles className="h-4.5 w-4.5 text-blue-600" />
          <span>My Contributor Profile</span>
        </h3>
        <p className="text-slate-550 text-xs mb-4">
          Personalize the AI-generated recommended contributions and guidance plans based on your background and available time.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Experience level */}
          <div className="space-y-1.5">
            <label className="text-slate-700 text-xs font-bold block">Experience Level</label>
            <div className="flex gap-2">
              {(["Beginner", "Intermediate", "Advanced"] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setExperienceLevel(level)}
                  className={`flex-1 px-3 py-2 text-xs font-medium rounded-lg border transition-all cursor-pointer ${
                    experienceLevel === level
                      ? "bg-blue-50 text-blue-750 border-blue-500 font-bold"
                      : "bg-white text-slate-650 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          {/* Known languages/frameworks */}
          <div className="space-y-1.5">
            <label className="text-slate-700 text-xs font-bold block" htmlFor="skills-input">
              Known Languages / Frameworks
            </label>
            <input
              type="text"
              id="skills-input"
              placeholder="e.g. TypeScript, React, Python, Go"
              value={knownSkills}
              onChange={(e) => setKnownSkills(e.target.value)}
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white text-slate-800"
            />
          </div>

          {/* Goal selection */}
          <div className="space-y-1.5">
            <label className="text-slate-700 text-xs font-bold block" htmlFor="goal-select">
              Contribution Goal
            </label>
            <select
              id="goal-select"
              value={goal}
              onChange={(e: any) => setGoal(e.target.value)}
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-xs bg-white text-slate-850 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="first contribution">First Contribution</option>
              <option value="learn codebase">Learn the Codebase</option>
              <option value="fix bug">Fix a Bug</option>
              <option value="improve docs">Improve Documentation</option>
              <option value="build portfolio">Build Portfolio</option>
            </select>
          </div>

          {/* Time Available & 30 Min Toggle */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-slate-700 text-xs font-bold block">Time Available</label>
              
              {/* 30 Minutes Contributor Mode toggle */}
              <button
                type="button"
                onClick={() => {
                  const val = !is30MinMode;
                  setIs30MinMode(val);
                  if (val) {
                    setTimeAvailable("30 minutes");
                  } else {
                    setTimeAvailable("2 hours");
                  }
                }}
                className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider transition-all border shrink-0 flex items-center gap-1 cursor-pointer ${
                  is30MinMode
                    ? "bg-rose-50 text-rose-700 border-rose-350 bg-rose-105"
                    : "bg-slate-50 text-slate-550 border-slate-200 hover:bg-slate-100"
                }`}
                id="toggle-30-min-mode-btn"
              >
                <span className={`h-1.5 w-1.5 rounded-full inline-block ${is30MinMode ? 'bg-rose-500 animate-pulse' : 'bg-slate-400'}`}></span>
                <span>I only have 30 mins</span>
              </button>
            </div>

            <div className="flex gap-2">
              {(["30 minutes", "2 hours", "weekend"] as const).map((time) => {
                const disabled = is30MinMode && time !== "30 minutes";
                return (
                  <button
                    key={time}
                    type="button"
                    disabled={disabled}
                    onClick={() => setTimeAvailable(time)}
                    className={`flex-1 px-3 py-2 text-xs font-medium rounded-lg border transition-all cursor-pointer ${
                      timeAvailable === time
                        ? "bg-blue-50 text-blue-750 border-blue-500 font-bold"
                        : "bg-white text-slate-650 border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white disabled:cursor-not-allowed"
                    }`}
                  >
                    {time}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Primary Analyze Action Trigger */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-100/50 border border-slate-200 rounded-xl p-5 shadow-xs">
        <div className="flex items-start space-x-2.5">
          <AlertTriangle className="h-4.5 w-4.5 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <span className="block text-xs font-bold text-slate-800">Workspace Verification</span>
            <span className="block text-slate-500 text-[11px] leading-relaxed">
              Ensure you have imported code context. The Gemini 3.5 AI is optimized to synthesize onboarding plans instantly.
            </span>
          </div>
        </div>

        <button
          onClick={handleStartAnalysis}
          disabled={isAnalyzing || (!readme.trim() && !structure.trim())}
          className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider px-6 py-3 rounded shadow hover:shadow-md transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center space-x-2 shrink-0 select-none"
          id="main-analyze-ai-btn"
        >
          <Play className="h-3.5 w-3.5 fill-white text-white shrink-0" />
          <span>Analyze Repository with Gemini ⚡</span>
        </button>
      </div>
    </div>
  );
}

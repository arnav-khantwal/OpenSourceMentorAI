import React, { useState } from "react";
import { BookOpen, FolderTree, Compass, GraduationCap, FileCheck2, ClipboardList, CheckCircle2, ChevronRight, Copy, Check, Eye, HelpCircle, Code, Shield } from "lucide-react";
import Markdown from "react-markdown";
import { AnalysisResponse, SuggestedContribution } from "../types";

interface SuggestedContributionCardProps {
  contrib: SuggestedContribution;
  getDifficultyColor: (diff: string) => string;
}

function SuggestedContributionCard({ contrib, getDifficultyColor }: SuggestedContributionCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  return (
    <div className="bg-slate-50/40 hover:bg-slate-50 border border-slate-200 rounded-xl p-5 transition-shadow shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <span className="px-2 py-0.5 bg-blue-50 text-blue-800 text-[10px] font-bold rounded uppercase tracking-wide border border-blue-200">
            {contrib.category}
          </span>
          <div className="flex gap-1.5 items-center">
            <span className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${getDifficultyColor(contrib.difficulty)}`}>
              {contrib.difficulty}
            </span>
            <span className="bg-slate-100 text-slate-655 border border-slate-200 px-2 py-0.5 rounded text-[10px] font-mono">
              {contrib.estimatedEffort}
            </span>
          </div>
        </div>

        <h5 className="font-bold text-slate-900 font-sans mt-3 text-xs sm:text-sm">
          {contrib.title}
        </h5>
        <p className="text-slate-650 text-xs font-sans font-light leading-relaxed mt-2">
          <strong>Why it helps:</strong> {contrib.whyItHelps}
        </p>

        {/* Expandable Step-by-Step details */}
        <div className="mt-4 pt-3 border-t border-slate-200/60">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-blue-600 hover:text-blue-800 font-bold text-[11px] uppercase tracking-wider flex items-center gap-1 select-none cursor-pointer"
          >
            <span>{isExpanded ? "Hide Implementation" : "View Step-by-Step Plan"}</span>
            <ChevronRight className={`h-3 w-3 transform transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
          </button>

          {isExpanded && (
            <div className="mt-3 space-y-3 text-xs font-sans">
              <div className="space-y-1">
                <span className="font-mono text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Likely Files to Edit</span>
                <div className="flex flex-wrap gap-1">
                  {contrib.likelyFiles.map((f, fidx) => (
                    <span key={fidx} className="font-mono text-[9px] bg-slate-100 border border-slate-200 text-slate-800 px-1.5 py-0.5 rounded-sm">
                      {f}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <span className="font-mono text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Detailed Steps</span>
                <ol className="list-decimal pl-4 text-slate-700 space-y-1 font-light">
                  {contrib.stepByStepPlan.map((step, sidx) => (
                    <li key={sidx}>{step}</li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface DashboardProps {
  analysis: AnalysisResponse;
  repoName: string;
  repoOwner: string;
}

type DashboardTab = "summary" | "files" | "issue" | "plan" | "pr" | "raw";

export default function Dashboard({ analysis, repoName, repoOwner }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>("summary");
  const [copiedPr, setCopiedPr] = useState(false);
  const [copiedRaw, setCopiedRaw] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState<Record<number, boolean>>({});
  const [checkedTasks, setCheckedTasks] = useState<Record<string, boolean>>({});

  // Helper to copy PR Template to clipboard
  const handleCopyPr = () => {
    navigator.clipboard.writeText(analysis.pullRequestDraft.markdownDraft);
    setCopiedPr(true);
    setTimeout(() => setCopiedPr(false), 2000);
  };

  // Helper to copy Raw Markdown Report to clipboard
  const handleCopyRaw = () => {
    navigator.clipboard.writeText(analysis.rawMarkdown);
    setCopiedRaw(true);
    setTimeout(() => setCopiedRaw(false), 2000);
  };

  // Helper to copy specific learning boilerplate code
  const handleCopyCode = (index: number, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCodes((prev) => ({ ...prev, [index]: true }));
    setTimeout(() => {
      setCopiedCodes((prev) => ({ ...prev, [index]: false }));
    }, 2000);
  };

  // Helper for step timelines checklist
  const toggleTask = (key: string) => {
    setCheckedTasks((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case "Beginner":
        return "bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]";
      case "Intermediate":
        return "bg-[#FEF9C3] text-[#854D0E] border-[#FEF08A]";
      case "Advanced":
        return "bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]";
      default:
        return "bg-slate-100 text-slate-800 border-slate-200";
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs font-sans" id="analysis-dashboard">
      {/* Dashboard Subheader Details */}
      <div className="bg-gradient-to-r from-blue-900 to-slate-900 text-white p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b-2 border-blue-605 border-blue-600">
        <div>
          <span className="text-blue-300 font-mono text-[10px] font-bold uppercase tracking-wider block">
            Currently Exploring Repository Base
          </span>
          <h2 className="text-lg font-bold tracking-tight mt-0.5">
            {repoOwner}/{repoName}
          </h2>
          <p className="text-slate-100 text-xs mt-1.5 max-w-2xl font-sans font-light">
            Analysis complete! Click through the structured workspaces below or download the full OpenSource Mentor markdown file directly.
          </p>
        </div>

        <button
          onClick={handleCopyRaw}
          className="self-start sm:self-center font-sans font-semibold text-xs px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white group flex items-center space-x-1.5 rounded select-none transition-all cursor-pointer shadow-sm"
          id="export-md-report-btn"
        >
          {copiedRaw ? (
            <>
              <Check className="h-3.5 w-3.5 text-white" />
              <span className="text-white">Copied Core MD!</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-blue-200 group-hover:text-white" />
              <span>Copy Full MD Guide</span>
            </>
          )}
        </button>
      </div>

      {/* Primary Workspace Navigation Tabs */}
      <div className="border-b border-slate-200 bg-slate-50 flex overflow-x-auto scrollbar-thin scrollbar-thumb-slate-200" id="dashboard-navbar">
        <button
          onClick={() => setActiveTab("summary")}
          className={`flex items-center space-x-1.5 px-5 py-3.5 text-xs font-bold shrink-0 border-b-2 cursor-pointer transition-colors ${
            activeTab === "summary" ? "border-blue-600 text-blue-800 bg-white" : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50"
          }`}
          id="tab-view-summary"
        >
          <BookOpen className="h-4 w-4 text-blue-600" />
          <span>1. Summary & Architecture</span>
        </button>

        <button
          onClick={() => setActiveTab("files")}
          className={`flex items-center space-x-1.5 px-5 py-3.5 text-xs font-bold shrink-0 border-b-2 cursor-pointer transition-colors ${
            activeTab === "files" ? "border-blue-600 text-blue-800 bg-white" : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50"
          }`}
          id="tab-view-files"
        >
          <FolderTree className="h-4 w-4 text-blue-605 text-blue-600" />
          <span>2. Codebase Map</span>
        </button>

        <button
          onClick={() => setActiveTab("issue")}
          className={`flex items-center space-x-1.5 px-5 py-3.5 text-xs font-bold shrink-0 border-b-2 cursor-pointer transition-colors ${
            activeTab === "issue" ? "border-blue-600 text-blue-800 bg-white" : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50"
          }`}
          id="tab-view-issue"
        >
          <Compass className="h-4 w-4 text-blue-600" />
          <span>3. Recommended Issue</span>
        </button>

        <button
          onClick={() => setActiveTab("plan")}
          className={`flex items-center space-x-1.5 px-5 py-3.5 text-xs font-bold shrink-0 border-b-2 cursor-pointer transition-colors ${
            activeTab === "plan" ? "border-blue-600 text-blue-800 bg-white" : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50"
          }`}
          id="tab-view-plan"
        >
          <GraduationCap className="h-4 w-4 text-blue-600" />
          <span>4. Roadmaps & Sandboxes</span>
        </button>

        <button
          onClick={() => setActiveTab("pr")}
          className={`flex items-center space-x-1.5 px-5 py-3.5 text-xs font-bold shrink-0 border-b-2 cursor-pointer transition-colors ${
            activeTab === "pr" ? "border-blue-600 text-blue-800 bg-white" : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50"
          }`}
          id="tab-view-pr"
        >
          <FileCheck2 className="h-4 w-4 text-blue-600" />
          <span>5. PR Template</span>
        </button>

        <button
          onClick={() => setActiveTab("raw")}
          className={`flex items-center space-x-1.5 px-5 py-3.5 text-xs font-bold shrink-0 border-b-2 cursor-pointer transition-colors ${
            activeTab === "raw" ? "border-blue-600 text-blue-800 bg-white" : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50"
          }`}
          id="tab-view-raw"
        >
          <ClipboardList className="h-4 w-4 text-blue-600" />
          <span>6. Raw Markdown File</span>
        </button>
      </div>

      {/* Active Workspace Viewports */}
      <div className="p-6 sm:p-8 min-h-[460px]">
        {/* TAB 1: SUMMARY & ARCHITECTURE */}
        {activeTab === "summary" && (
          <div className="space-y-6" id="panel-summary-architecture">
            {/* Project Purpose Bento Header */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="md:col-span-3 space-y-5">
                <div>
                  <h3 className="text-xs font-mono font-bold text-blue-900 uppercase tracking-wide">
                    Repository Vision & Core Purpose
                  </h3>
                  <p className="text-slate-800 text-sm font-sans mt-2 leading-relaxed font-light">
                    {analysis.summary.projectPurpose}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <h3 className="text-xs font-mono font-bold text-blue-900 uppercase tracking-wide">
                    Architecture Strategy Explanation
                  </h3>
                  <p className="text-slate-800 text-sm font-sans mt-2 leading-relaxed font-light">
                    {analysis.summary.architectureExplanation}
                  </p>
                </div>
              </div>

              {/* Technologies Column */}
              <div className="bg-slate-50 rounded-lg p-5 border border-slate-200 md:col-span-1">
                <h4 className="text-xs font-mono font-bold text-slate-600 uppercase tracking-wide mb-3">
                  Involved Technologies
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.summary.technologies.map((tech, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 bg-white border border-slate-200 rounded font-mono text-[10px] text-slate-800 shadow-xs"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="mt-6 pt-4 border-t border-slate-200 space-y-2">
                  <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block">
                    Developer Onboarding
                  </span>
                  <div className="flex items-center space-x-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-green-500 inline-block animate-pulse"></span>
                    <span className="text-xs text-slate-700 font-medium">Beginner Friendly</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Data Flow Details */}
            <div className="bg-blue-50/10 rounded-lg p-5 border border-slate-200 mt-6">
              <h3 className="text-xs font-mono font-bold text-blue-900 uppercase tracking-wide mb-2 flex items-center space-x-1.5">
                <Code className="h-4 w-4 text-blue-600" />
                <span>Control Flow & Content Propagation</span>
              </h3>
              <p className="text-slate-700 text-xs font-sans leading-relaxed">
                {analysis.summary.dataFlowDescription}
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: CODEBASE MAP */}
        {activeTab === "files" && (
          <div className="space-y-6" id="panel-codebase-map">
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-1">Codebase Directory Blueprint</h3>
              <p className="text-slate-500 text-xs mb-4">
                These are the most critical directories and files for new contributors. Exploring these first will quickly clarify the logic layout.
              </p>
            </div>

            <div className="border border-slate-250 rounded-lg overflow-hidden divide-y divide-slate-100 shadow-xs">
              {analysis.directories.map((dir, idx) => (
                <div
                  key={idx}
                  className="p-4 hover:bg-slate-50/40 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center space-x-3.5 max-w-[80%]">
                    <span className="text-blue-500 font-mono text-xs font-bold shrink-0">
                      {(idx + 1).toString().padStart(2, "0")}.
                    </span>
                    <div>
                      <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 rounded px-2.5 py-1 border border-slate-200 truncate inline-block">
                        {dir.path}
                      </span>
                      <p className="text-slate-650 text-xs font-sans font-light mt-1.5 leading-relaxed">
                        {dir.description}
                      </p>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono text-blue-700 uppercase tracking-wider shrink-0 select-none bg-blue-50/50 rounded-full px-3 py-1 border border-blue-100 flex items-center space-x-1">
                    <Eye className="h-3 w-3 inline-block text-blue-600" />
                    <span>Explore first</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: RECOMMENDED ISSUE */}
        {activeTab === "issue" && (
          <div className="space-y-6" id="panel-recommended-issue">
            {/* 30-Minute Contributor Mode sprint segment */}
            {analysis.focused30MinPlan && (
              <div className="bg-gradient-to-r from-rose-50 to-orange-50 border border-rose-200 rounded-xl p-6 mb-6" id="thirty-min-focused-sprint">
                <span className="bg-rose-100 text-rose-800 text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border border-rose-300 inline-flex items-center gap-1.5 uppercase select-none">
                  <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse inline-block"></span>
                  <span>30-Min Sprint Mode Active</span>
                </span>
                <h4 className="text-sm font-bold text-slate-900 mt-2.5 font-sans flex items-center gap-2">
                  <Code className="h-4.5 w-4.5 text-rose-600" />
                  <span>{analysis.focused30MinPlan.taskTitle}</span>
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 text-xs font-sans">
                  <div className="bg-white/90 rounded-lg p-4 border border-rose-100 space-y-2">
                    <span className="font-mono font-bold text-rose-700 uppercase tracking-wider block">Files to Open First</span>
                    <div className="flex flex-wrap gap-1.5">
                      {analysis.focused30MinPlan.filesToOpen.map((file, idx) => (
                        <span key={idx} className="font-mono text-[10px] bg-slate-50 border border-slate-200 text-slate-800 px-2 py-0.5 rounded truncate font-semibold">
                          {file}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white/90 rounded-lg p-4 border border-rose-100 space-y-2">
                    <span className="font-mono font-bold text-rose-700 uppercase tracking-wider block">Pitfalls & What to Avoid</span>
                    <ul className="space-y-1 text-slate-750 font-light list-disc pl-4">
                      {analysis.focused30MinPlan.whatToAvoid.map((avoid, idx) => (
                        <li key={idx}>{avoid}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5 bg-white/70 rounded-lg p-4 border border-rose-100 text-xs text-slate-800">
                  <span className="font-mono font-bold text-rose-700 uppercase tracking-wider block">Exact Development Steps</span>
                  <ol className="list-decimal pl-4 space-y-1.5 font-light">
                    {analysis.focused30MinPlan.exactSteps.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ol>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 text-xs">
                  <div className="bg-white/50 rounded-lg p-4 border border-rose-100/30">
                    <span className="font-mono font-bold text-rose-700 uppercase tracking-wider block">Expected Pull Request Target</span>
                    <div className="font-mono bg-slate-900 text-blue-300 p-3 rounded mt-2 text-[10px] border border-slate-800">
                      <strong>Title:</strong> {analysis.focused30MinPlan.expectedPrTitle}
                    </div>
                  </div>

                  <div className="bg-white/50 rounded-lg p-4 border border-rose-100/30">
                    <span className="font-mono font-bold text-rose-700 uppercase tracking-wider block">Expected Pull Request Summary</span>
                    <p className="text-slate-700 mt-2 leading-relaxed font-light">{analysis.focused30MinPlan.expectedPrDescription}</p>
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-rose-200/50 space-y-2">
                  <span className="font-mono font-bold text-rose-700 uppercase tracking-wider block text-xs">Sprint Checklist</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                    {analysis.focused30MinPlan.completionChecklist.map((task, idx) => {
                      const key30 = `30min-${idx}`;
                      const checked = !!checkedTasks[key30];
                      return (
                        <label key={idx} className="flex items-center space-x-2 text-xs text-slate-700 hover:text-slate-900 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleTask(key30)}
                            className="rounded text-rose-600 focus:ring-rose-500 border-slate-300 h-4 w-4"
                          />
                          <span className={checked ? "line-through text-slate-450" : ""}>{task}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4 gap-4">
              <div>
                <span className="text-blue-600 font-mono text-[10px] font-bold uppercase tracking-wider block mb-1">
                  Absolute Best Onboarding Target
                </span>
                <h3 className="text-base font-bold text-slate-900 font-sans leading-snug">
                  {analysis.firstContribution.issueTitle}
                </h3>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
                <span className={`px-2.5 py-1 text-[11px] font-bold rounded-full border ${getDifficultyColor(analysis.firstContribution.difficulty)}`}>
                  {analysis.firstContribution.difficulty}
                </span>
                <span className="bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold">
                  Effort: {analysis.firstContribution.estimatedEffort}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {/* Detailed Explanation */}
              <div className="md:col-span-3 space-y-4">
                <h4 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wide">
                  Analysis & Feasibility Explanation
                </h4>
                <p className="text-slate-800 text-sm font-sans leading-relaxed font-light">
                  {analysis.firstContribution.explanation}
                </p>
              </div>

              {/* Specific requirements sidebar */}
              <div className="space-y-5 bg-slate-50 border border-slate-200 p-5 rounded-lg md:col-span-1">
                <div>
                  <h4 className="text-xs font-mono font-bold text-slate-600 uppercase tracking-wide mb-2.5">
                    Required Knowledge
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-655 text-slate-600">
                    {analysis.firstContribution.requiredKnowledge.map((know, idx) => (
                      <li key={idx} className="flex items-center space-x-1.5 font-sans font-light">
                        <ChevronRight className="h-3 w-3 text-blue-500 shrink-0" />
                        <span>{know}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-slate-205 border-slate-200">
                  <h4 className="text-xs font-mono font-bold text-slate-605 uppercase tracking-wide mb-2.5 flex items-center space-x-1 text-slate-600">
                    <Shield className="h-3.5 w-3.5 text-blue-600" />
                    <span>Files to Modify</span>
                  </h4>
                  <div className="flex flex-col gap-1.5">
                    {analysis.firstContribution.likelyFiles.map((file, idx) => (
                      <span
                        key={idx}
                        className="font-mono text-[10px] text-slate-800 bg-white border border-slate-200 font-semibold rounded px-2 py-1 truncate shadow-inner"
                      >
                        {file}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Suggested Contributions List Section */}
            {analysis.suggestedContributions && analysis.suggestedContributions.length > 0 && (
              <div className="space-y-5 pt-6 border-t border-slate-200" id="suggested-contributions-section">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 mb-1 flex items-center gap-1.5">
                    <Compass className="h-4.5 w-4.5 text-blue-650" />
                    <span>Suggested Contributions</span>
                  </h4>
                  <p className="text-slate-500 text-xs font-light">
                    If open issue tickets are resolved or sparse, these AI-synthesized custom tasks provide fantastic contributions.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {analysis.suggestedContributions.map((contrib, idx) => (
                    <SuggestedContributionCard
                      key={idx}
                      contrib={contrib}
                      getDifficultyColor={getDifficultyColor}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: STUDY ROADMAP & PRACTICE */}
        {activeTab === "plan" && (
          <div className="space-y-8" id="panel-study-plan">
            {/* Step Timeline Blueprint */}
            <section className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-1">Onboarding Implementation Steps</h3>
                <p className="text-slate-500 text-xs">
                  A structured timeline checklist from local playground setup to code verification. Tick off tasks as you execute.
                </p>
              </div>

              <div className="space-y-4">
                {analysis.implementationPlan.map((step) => (
                  <div
                    key={step.stepNumber}
                    className="border border-slate-200 rounded-lg p-5 flex gap-4 bg-slate-50/10"
                  >
                    <div className="h-8 w-8 bg-blue-600 text-white font-mono text-xs font-bold rounded flex items-center justify-center shrink-0 shadow-sm">
                      {step.stepNumber}
                    </div>
                    <div className="space-y-3 flex-1">
                      <h4 className="text-sm font-bold text-slate-950 font-sans mt-0.5">
                        {step.title}
                      </h4>
                      
                      {/* Sub-Checklist of Tasks */}
                      <div className="space-y-2">
                        <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block">
                          Tasks
                        </span>
                        <div className="space-y-2">
                          {step.tasks.map((task, tidx) => {
                            const taskKey = `${step.stepNumber}-task-${tidx}`;
                            const isChecked = !!checkedTasks[taskKey];
                            return (
                              <label
                                key={tidx}
                                className="flex items-start space-x-2.5 text-xs text-slate-700 hover:text-slate-900 cursor-pointer select-none font-sans font-light"
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleTask(taskKey)}
                                  className="mt-0.5 rounded text-blue-600 focus:ring-blue-500 border-slate-300 pointer-events-auto h-4 w-4"
                                />
                                <span className={isChecked ? "line-through text-slate-400 font-light" : "font-light"}>
                                  {task}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      {/* Verification steps details */}
                      <div className="pt-2 border-t border-slate-100">
                        <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block mb-1">
                          Verification Guidelines
                        </span>
                        <ul className="space-y-1 text-xs text-slate-600 font-sans font-light">
                          {step.verification.map((verify, vidx) => (
                            <li key={vidx} className="flex items-start space-x-1.5 font-light">
                              <CheckCircle2 className="h-3.5 w-3.5 text-green-600 shrink-0 mt-0.5" />
                              <span>{verify}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Practical Sandboxes */}
            <section className="space-y-4 pt-6 border-t border-slate-200">
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-1.5 flex items-center space-x-2">
                  <GraduationCap className="h-4.5 w-4.5 text-blue-600 inline-block" />
                  <span>Interactive Studies & Practice Modules</span>
                </h3>
                <p className="text-slate-500 text-xs">
                  Study the complex files. The AI Mentor generated standard, typed template boilerplates below to help you test structures locally.
                </p>
              </div>

              <div className="space-y-5">
                {analysis.learningResources.map((res, idx) => (
                  <div
                    key={idx}
                    className="border border-slate-205 border-slate-200 rounded-lg overflow-hidden bg-white shadow-xs"
                  >
                    <div className="bg-slate-50 px-5 py-3 border-b border-slate-200 flex justify-between items-center">
                      <span className="font-sans font-bold text-xs text-slate-900">
                        {res.topic}
                      </span>
                      <button
                        onClick={() => handleCopyCode(idx, res.example)}
                        className="text-[11px] font-mono font-bold text-blue-600 hover:text-blue-850 inline-flex items-center space-x-1 select-none border border-slate-200 px-2 py-1 rounded bg-white hover:bg-slate-50 cursor-pointer"
                      >
                        {copiedCodes[idx] ? (
                          <>
                            <Check className="h-3 w-3 text-green-600" />
                            <span className="text-green-600">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3 text-blue-500" />
                            <span>Copy Boilerplate</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="p-5 space-y-3">
                      <p className="text-slate-655 text-xs text-slate-605 font-sans leading-relaxed font-light">
                        {res.studyGuide}
                      </p>
                      
                      <div className="bg-slate-900 rounded-lg p-4 text-[11px] font-mono text-blue-300 overflow-x-auto border border-slate-850 leading-relaxed shadow-sm">
                        <pre>{res.example}</pre>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB 5: PR TEMPLATE */}
        {activeTab === "pr" && (
          <div className="space-y-6" id="panel-pr-draft">
            <div className="bg-blue-50/5 border border-slate-200 p-5 rounded-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="max-w-xl">
                <span className="bg-blue-50 text-blue-700 text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-blue-200">
                  PULL REQUEST HELPER
                </span>
                <h4 className="text-sm font-bold text-slate-900 mt-1.5 font-sans">
                  Ready-to-Use PR Template Draft
                </h4>
                <p className="text-slate-500 text-xs mt-1 leading-relaxed">
                  Submit this markdown template as your GitHub PR description once your tests pass! Simply copy and tweak necessary details.
                </p>
              </div>

              <button
                onClick={handleCopyPr}
                className="bg-blue-605 hover:bg-blue-705 bg-blue-600 hover:bg-blue-700 font-sans font-bold text-xs uppercase tracking-wider px-5 py-3 text-white flex items-center space-x-2 rounded select-none shadow transition-all shrink-0 cursor-pointer"
                id="copy-pr-template-btn"
              >
                {copiedPr ? (
                  <>
                    <Check className="h-4 w-4 text-white" />
                    <span>Copied Template!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-blue-100" />
                    <span>Copy PR Markups</span>
                  </>
                )}
              </button>
            </div>

            {/* PR Sections breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="md:col-span-3 space-y-4">
                <div>
                  <h4 className="text-xs font-mono font-bold text-blue-900 uppercase tracking-wide">
                    Proposed Code Changes Solution
                  </h4>
                  <p className="text-slate-800 text-sm font-sans mt-2 leading-relaxed font-light">
                    {analysis.pullRequestDraft.proposedSolution}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <h4 className="text-xs font-mono font-bold text-blue-900 uppercase tracking-wide">
                    Summary of Solved Issue
                  </h4>
                  <p className="text-slate-800 text-sm font-sans mt-2 leading-relaxed font-light">
                    {analysis.pullRequestDraft.summary}
                  </p>
                </div>
              </div>

              {/* Edge Case Sidebars */}
              <div className="bg-slate-50 border border-slate-200 p-5 rounded-lg space-y-4 md:col-span-1">
                <div>
                  <h4 className="text-xs font-mono font-bold text-slate-600 uppercase tracking-wide mb-2.5">
                    Identified Risks & Edge Cases
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-655 text-slate-600 font-sans font-light">
                    {analysis.pullRequestDraft.risksAndEdgeCases.map((risk, idx) => (
                      <li key={idx} className="flex items-start space-x-1.5">
                        <ChevronRight className="h-3.5 w-3.5 text-blue-500 shrink-0 mt-0.5" />
                        <span>{risk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-slate-205 border-slate-200">
                  <h4 className="text-xs font-mono font-bold text-slate-605 uppercase tracking-wide mb-2.5">
                    Scope of Alterations
                  </h4>
                  <div className="flex flex-col gap-1.5">
                    {analysis.pullRequestDraft.modifiedFiles.map((file, idx) => (
                      <span key={idx} className="font-mono text-[10px] bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded truncate font-semibold">
                        {file}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Markdown Code View */}
            <div className="space-y-2 pt-4 border-t border-slate-150">
              <label className="text-blue-900 font-sans text-xs font-bold uppercase tracking-wider">
                Complete PR Template Markdown Viewport
              </label>
              <div className="bg-slate-900 p-4 border border-slate-800 text-[11px] font-mono text-blue-300 rounded-lg max-h-72 overflow-y-auto leading-relaxed shadow-sm">
                <pre>{analysis.pullRequestDraft.markdownDraft}</pre>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: RAW MARKDOWN FILE */}
        {activeTab === "raw" && (
          <div className="space-y-4" id="panel-raw-markdown">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Original Compiled Markdown Document</h3>
                <p className="text-slate-500 text-xs mt-0.5">Formatted output matching every requested heading in the contribution prompt.</p>
              </div>
              <button
                onClick={handleCopyRaw}
                className="text-xs font-bold border border-slate-200 px-3 py-1.5 hover:bg-slate-50 rounded text-slate-705 inline-flex items-center space-x-1 select-none text-slate-700 cursor-pointer"
              >
                {copiedRaw ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-green-600" />
                    <span className="text-green-600">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-slate-400" />
                    <span>Copy Document</span>
                  </>
                )}
              </button>
            </div>

            {/* Renders beautiful customized parsed markdown */}
            <div className="prose prose-slate max-w-none text-slate-800 text-xs sm:text-sm font-sans leading-relaxed h-[500px] overflow-y-auto border border-slate-200/60 p-6 rounded-lg bg-slate-50/10 font-light prose-headings:font-semibold prose-headings:tracking-tight prose-code:font-mono prose-code:text-xs prose-code:bg-slate-100 prose-code:px-1 prose-code:py-0.5 prose-pre:bg-slate-900 prose-pre:text-blue-300 scrollbar-thin">
              <Markdown>{analysis.rawMarkdown}</Markdown>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

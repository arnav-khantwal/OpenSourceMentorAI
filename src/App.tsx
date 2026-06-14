import React, { useState, useEffect } from "react";
import Header from "./components/Header";
import RepoFetcher from "./components/RepoFetcher";
import Loader from "./components/Loader";
import Dashboard from "./components/Dashboard";
import MentorChat from "./components/MentorChat";
import HistorySidebar from "./components/HistorySidebar";
import { AnalysisResponse, SavedAnalysis, ChatMessage, ContributorProfile } from "./types";
import { AlertCircle, Terminal, HelpCircle, FileText, CheckCircle2, Bot } from "lucide-react";

export default function App() {
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [repoName, setRepoName] = useState("");
  const [repoOwner, setRepoOwner] = useState("");
  const [readme, setReadme] = useState("");
  const [structure, setStructure] = useState("");
  const [issues, setIssues] = useState("");

  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [savedAnalyses, setSavedAnalyses] = useState<SavedAnalysis[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isChatSending, setIsChatSending] = useState(false);

  // App-level notification banner error checks
  const [serverError, setServerError] = useState<string | null>(null);

  // Fault-tolerant error cards states
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [lastAnalysisConfig, setLastAnalysisConfig] = useState<{
    readme: string;
    structure: string;
    issues: string;
    repoName?: string;
    repoOwner?: string;
    profile?: ContributorProfile;
  } | null>(null);

  // Load history on initialization
  useEffect(() => {
    try {
      const cached = localStorage.getItem("opensource_mentor_history");
      if (cached) {
        setSavedAnalyses(JSON.parse(cached));
      }
    } catch (err) {
      console.error("Failed to restore analysis cache:", err);
    }
  }, []);

  // Save history updates
  const saveToHistory = (newAnalysis: AnalysisResponse, rawInputs: any) => {
    try {
      const newRecord: SavedAnalysis = {
        id: Math.random().toString(36).substr(2, 9),
        repoName: rawInputs.repoName,
        repoOwner: rawInputs.repoOwner,
        timestamp: new Date().toISOString(),
        data: newAnalysis,
        originalInputs: {
          repoUrl: rawInputs.repoUrl,
          readme: rawInputs.readme,
          structure: rawInputs.structure,
          issues: rawInputs.issues,
        },
      };

      const updated = [newRecord, ...savedAnalyses];
      setSavedAnalyses(updated);
      localStorage.setItem("opensource_mentor_history", JSON.stringify(updated));
    } catch (err) {
      console.error("Cache persistence error:", err);
    }
  };

  // Select item from history
  const handleSelectAnalysis = (saved: SavedAnalysis) => {
    setAnalysis(saved.data);
    setRepoName(saved.repoName);
    setRepoOwner(saved.repoOwner);
    setReadme(saved.originalInputs.readme || "");
    setStructure(saved.originalInputs.structure || "");
    setIssues(saved.originalInputs.issues || "");
    setIsHistoryOpen(false);
    setServerError(null);
    setAnalysisError(null);

    // Seed welcoming bot message for the loaded repo
    setChatMessages([
      {
        id: "welcome",
        sender: "ai",
        text: `Hi! I'm OpenSource Mentor AI. I've reloaded my context for ${saved.repoOwner}/${saved.repoName}. Ask me anything about files, logic, or how to test your coding improvements!`,
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  // Delete item from history
  const handleDeleteAnalysis = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = savedAnalyses.filter((item) => item.id !== id);
    setSavedAnalyses(updated);
    localStorage.setItem("opensource_mentor_history", JSON.stringify(updated));
  };

  const handleClearAllHistory = () => {
    if (confirm("Are you sure you want to discard your saved analysis archive?")) {
      setSavedAnalyses([]);
      localStorage.removeItem("opensource_mentor_history");
    }
  };

  // Main Analyzer trigger
  const handleAnalyze = async (config: {
    readme: string;
    structure: string;
    issues: string;
    repoName?: string;
    repoOwner?: string;
    profile?: ContributorProfile;
  }) => {
    setIsAnalyzing(true);
    setServerError(null);
    setAnalysisError(null);
    setAnalysis(null);
    setLastAnalysisConfig(config);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          readme: config.readme,
          structure: config.structure,
          issues: config.issues,
          profile: config.profile
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "An unexpected issue occurred during codebase synthesis.");
      }

      setAnalysis(data);
      setRepoName(config.repoName || "custom-repo");
      setRepoOwner(config.repoOwner || "developer");
      setReadme(config.readme);
      setStructure(config.structure);
      setIssues(config.issues);

      // Save to local cache histories
      saveToHistory(data, {
        readme: config.readme,
        structure: config.structure,
        issues: config.issues,
        repoName: config.repoName,
        repoOwner: config.repoOwner,
      });

      // Initialize Mentor Copilot dialogue
      setChatMessages([
        {
          id: "welcome",
          sender: "ai",
          text: `Hi! I'm OpenSource Mentor AI. I have fully analyzed the repository resources for ${config.repoOwner}/${config.repoName}. Ask me anything about directories, unit tests, or git push blueprints!`,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err: any) {
      console.error(err);
      setAnalysisError(err.message || "Failed to analyze repository. The design system encountered an error connecting to Gemini.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // AI Dialogue Sender
  const handleSendMessage = async (text: string) => {
    const userMsg: ChatMessage = {
      id: Math.random().toString(36).substr(2, 9),
      sender: "user",
      text,
      timestamp: new Date().toISOString(),
    };

    const updated = [...chatMessages, userMsg];
    setChatMessages(updated);
    setIsChatSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updated,
          readme: readme,
          structure: structure,
          analysis: analysis,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Chat message failed to deliver.");
      }

      const botMsg: ChatMessage = {
        id: Math.random().toString(36).substr(2, 9),
        sender: "ai",
        text: data.text,
        timestamp: new Date().toISOString(),
      };

      setChatMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      console.error(err);
      const errBotMsg: ChatMessage = {
        id: "err-msg",
        sender: "ai",
        text: `My apologies! I encountered a connection issue: ${err.message}. Please check if the GEMINI_API_KEY is configured correctly or retry in a moment.`,
        timestamp: new Date().toISOString(),
      };
      setChatMessages((prev) => [...prev, errBotMsg]);
    } finally {
      setIsChatSending(false);
    }
  };

  const handleReset = () => {
    setAnalysis(null);
    setServerError(null);
    setAnalysisError(null);
    setLastAnalysisConfig(null);
    setChatMessages([]);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans" id="applet-viewport">
      {/* Navbar header */}
      <Header
        onShowHistory={() => setIsHistoryOpen(true)}
        savedCount={savedAnalyses.length}
        onReset={handleReset}
        hasActiveAnalysis={!!analysis}
      />

      {/* Global Notice Alert / Warning for API keys */}
      {serverError && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-5 w-full" id="global-alert-toast">
          <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-4 flex items-start space-x-3 text-amber-900 shadow-xs animate-fade-in">
            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold text-sm block">System Alert State</span>
              <p className="text-xs text-amber-800 leading-relaxed max-w-4xl">
                {serverError}
                <br />
                <span className="font-bold block mt-1.5 font-mono text-[10px] text-slate-500 uppercase">
                  How to configure: Click on "Settings" in the upper right-hand corner of the AI Studio workspace, navigate to "Secrets", and add your environment variable: "GEMINI_API_KEY".
                </span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Primary Work area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isAnalyzing ? (
          <Loader />
        ) : analysis ? (
          /* Dashboard + Multi-pane split workspaces */
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8" id="analyzed-view-grid">
            <div className="lg:col-span-3 space-y-6">
              <Dashboard
                analysis={analysis}
                repoName={repoName}
                repoOwner={repoOwner}
              />
            </div>

            <div className="lg:col-span-1">
              <div className="sticky top-20">
                <MentorChat
                  repoName={repoName}
                  repoOwner={repoOwner}
                  readme={readme}
                  structure={structure}
                  analysis={analysis}
                  messages={chatMessages}
                  onSendMessage={handleSendMessage}
                  isSending={isChatSending}
                />
              </div>
            </div>
          </div>
        ) : analysisError ? (
          /* Fault Tolerance analysis failure layout */
          <div className="max-w-xl mx-auto bg-white border border-rose-100 rounded-xl overflow-hidden shadow-xs animate-fade-in" id="analysis-failed-card">
            <div className="bg-gradient-to-r from-rose-50 to-orange-50 p-6 border-b border-rose-100 flex items-start space-x-4">
              <div className="p-2.5 bg-rose-100 text-rose-600 rounded">
                <AlertCircle className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900 font-sans">Repository Analysis Failed</h3>
                <p className="text-xs text-slate-500 font-sans leading-relaxed font-light">
                  OpenSource Mentor AI encountered a high-demand error or configuration issue with the Gemini service.
                </p>
              </div>
            </div>
            
            <div className="p-6 space-y-4 bg-white">
              <span className="text-[10px] font-mono font-bold text-rose-600 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded uppercase tracking-wider">
                Error Details
              </span>
              <div className="bg-slate-50 border border-slate-200 rounded p-4 font-mono text-[11px] text-slate-700 leading-relaxed overflow-y-auto max-h-48 whitespace-pre-wrap break-words">
                {analysisError}
              </div>
              
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    if (lastAnalysisConfig) {
                      handleAnalyze(lastAnalysisConfig);
                    }
                  }}
                  className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-sans text-xs font-bold uppercase tracking-wider rounded transition-colors cursor-pointer shadow-xs text-center"
                  id="retry-analysis-btn"
                >
                  Retry Analysis
                </button>
                <button
                  onClick={() => {
                    setAnalysisError(null);
                  }}
                  className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-sans text-xs font-bold uppercase tracking-wider rounded transition-colors cursor-pointer text-center"
                  id="cancel-error-btn"
                >
                  Back
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Landing Screen fetch inputs */
          <div className="max-w-4xl mx-auto space-y-6" id="welcome-landing-pane">
            <div className="text-center py-4">
              <div className="inline-flex items-center space-x-2 bg-blue-600 text-white rounded-full px-3.5 py-1.5 text-xs font-bold mb-4 shadow-sm">
                <Terminal className="h-3.5 w-3.5 text-blue-105" />
                <span>OpenSource Onboarding Copilot</span>
              </div>
              <h1 className="text-3xl font-sans font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Demystify Codebases &amp; Contribute Fast
              </h1>
              <p className="mt-3 text-slate-500 text-sm max-w-xl mx-auto leading-relaxed font-light">
                Load a public repository from GitHub, try out one of our pre-configured sandbox templates, or write fields manually. Git ready to map architectures, analyze issue boards, and code like a maintainer.
              </p>
            </div>

            <RepoFetcher
              onAnalyze={handleAnalyze}
              isAnalyzing={isAnalyzing}
            />
          </div>
        )}
      </main>

      {/* History Slide out Sidebar */}
      <HistorySidebar
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        savedAnalyses={savedAnalyses}
        onSelectAnalysis={handleSelectAnalysis}
        onDeleteAnalysis={handleDeleteAnalysis}
        onClearAll={handleClearAllHistory}
      />

      {/* Sticky Quick-Help footer banner */}
      <footer className="bg-white border-t border-slate-200 py-6 mt-12 text-center text-xs text-slate-400 font-mono">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <span>&copy; {new Date().getFullYear()} OpenSource Mentor AI. Realized under full-stack sandbox constraints.</span>
          <div className="flex space-x-4 items-center">
            <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="hover:text-blue-600 transition-colors">GitHub portal</a>
            <span>&bull;</span>
            <a href="https://ai.studio" target="_blank" rel="noopener noreferrer" className="hover:text-blue-600 transition-colors">Gemini LLM engine</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

import React from "react";
import { Terminal, Github, History, Compass, Award } from "lucide-react";

interface HeaderProps {
  onShowHistory: () => void;
  savedCount: number;
  onReset: () => void;
  hasActiveAnalysis: boolean;
}

export default function Header({ onShowHistory, savedCount, onReset, hasActiveAnalysis }: HeaderProps) {
  return (
    <header className="border-b-2 border-blue-605 bg-white sticky top-0 z-40 shadow-sm border-blue-600">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Logo Brand */}
          <div 
            onClick={onReset}
            className="flex items-center space-x-3 cursor-pointer select-none group"
            id="header-brand"
          >
            <div className="bg-blue-600 group-hover:bg-blue-700 text-white p-2 rounded-lg transition-colors shadow-sm flex items-center justify-center">
              <Terminal className="h-5 w-5" />
            </div>
            <div>
              <span className="font-sans font-bold text-lg text-slate-900 tracking-tight block">
                OpenSource Mentor AI
              </span>
              <span className="text-xs font-mono text-slate-500 block leading-tight">
                v2.4.0 • Connected to GitHub API
              </span>
            </div>
          </div>

          {/* Actions & Meta */}
          <div className="flex items-center space-x-3">
            {hasActiveAnalysis && (
              <button
                onClick={onReset}
                className="hidden sm:inline-flex items-center space-x-1.5 px-3.5 py-1.5 bg-slate-150 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded transition-colors border border-slate-200 bg-slate-100"
                id="analyse-another-btn"
              >
                <Compass className="h-3.5 w-3.5 text-blue-600" />
                <span>New Repository</span>
              </button>
            )}

            <button
              onClick={onShowHistory}
              className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold rounded transition-colors border border-slate-200 relative"
              id="sidebar-history-btn"
            >
              <History className="h-3.5 w-3.5 text-slate-500" />
              <span>History</span>
              {savedCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-blue-600 text-white text-[10px] font-bold h-4.5 w-4.5 rounded-full flex items-center justify-center shadow-sm">
                  {savedCount}
                </span>
              )}
            </button>

            <div className="hidden md:flex items-center space-x-2 bg-slate-50 px-3 py-1.5 rounded border border-slate-200 text-slate-600 font-mono text-[11px] shadow-xs">
              <span className="w-2 h-2 rounded-full bg-green-500 inline-block animate-pulse"></span>
              <span className="font-medium text-slate-750">Analysis Engine Online</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

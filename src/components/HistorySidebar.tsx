import React from "react";
import { X, Calendar, Trash2, ChevronRight, Github, BookOpen } from "lucide-react";
import { SavedAnalysis } from "../types";

interface HistorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
  savedAnalyses: SavedAnalysis[];
  onSelectAnalysis: (analysis: SavedAnalysis) => void;
  onDeleteAnalysis: (id: string, e: React.MouseEvent) => void;
  onClearAll: () => void;
}

export default function HistorySidebar({
  isOpen,
  onClose,
  savedAnalyses,
  onSelectAnalysis,
  onDeleteAnalysis,
  onClearAll,
}: HistorySidebarProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden font-sans" id="history-sidebar-mask">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity cursor-pointer"
        onClick={onClose}
      />

      <div className="absolute inset-y-0 right-0 max-w-full flex">
        <div className="w-screen max-w-sm bg-white shadow-xl flex flex-col border-l border-slate-200">
          {/* Header */}
          <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Analysis History</h3>
              <p className="text-slate-500 text-[10px] mt-0.5 font-light">
                Recover plans stored in your browser sandbox.
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-slate-100 rounded text-slate-450 hover:text-slate-800 transition-colors cursor-pointer"
              id="close-history-sidebar-btn"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          {/* List items */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {savedAnalyses.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 text-center text-slate-400 h-64 space-y-3 selection:bg-none">
                <div className="p-2 bg-blue-50 rounded-full">
                  <BookOpen className="h-6 w-6 text-blue-500" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 block">No history found</span>
                  <p className="text-[10px] max-w-[200px] leading-relaxed font-light text-slate-500 mt-1">
                    Once you analyze a repository, it will show up here for easy access.
                  </p>
                </div>
              </div>
            ) : (
              savedAnalyses.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onSelectAnalysis(item)}
                  className="p-4 hover:bg-slate-50 cursor-pointer transition-colors flex items-start justify-between group"
                  id={`history-item-${item.id}`}
                >
                  <div className="space-y-1.5 max-w-[80%]">
                    <span className="font-mono text-[10px] font-bold text-blue-700 bg-blue-50/50 rounded px-2 py-0.5 border border-blue-100 truncate inline-block max-w-[90%]">
                      {item.repoOwner}/{item.repoName}
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 truncate">
                      {item.data.summary.projectPurpose.substring(0, 75)}...
                    </h4>
                    
                    <div className="flex items-center space-x-1.5 text-[10px] text-slate-400 font-mono">
                      <Calendar className="h-3 w-3 inline-block text-slate-400" />
                      <span>{new Date(item.timestamp).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1 self-center shrink-0">
                    <button
                      onClick={(e) => onDeleteAnalysis(item.id, e)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                      id={`delete-history-btn-${item.id}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all" />
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer Clear All */}
          {savedAnalyses.length > 0 && (
            <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex justify-between items-center">
              <button
                onClick={onClearAll}
                className="text-xs font-bold text-rose-600 hover:text-rose-800 hover:underline cursor-pointer select-none"
                id="clear-all-history-btn"
              >
                Clear all records
              </button>
              <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-2.5 py-1 border border-slate-200 font-bold rounded-full">
                {savedAnalyses.length} analyzed repos
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

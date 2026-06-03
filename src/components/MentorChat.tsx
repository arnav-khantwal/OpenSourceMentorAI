import React, { useState, useEffect, useRef } from "react";
import { MessageSquare, Send, Bot, User, Sparkles, Loader2, HelpCircle, ArrowRight } from "lucide-react";
import { ChatMessage } from "../types";

interface MentorChatProps {
  repoName: string;
  repoOwner: string;
  readme: string;
  structure: string;
  analysis: any;
  messages: ChatMessage[];
  onSendMessage: (text: string) => Promise<void>;
  isSending: boolean;
}

export default function MentorChat({
  repoName,
  repoOwner,
  readme,
  structure,
  analysis,
  messages,
  onSendMessage,
  isSending,
}: MentorChatProps) {
  const [inputText, setInputText] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Quick suggestion chips based on active repo context
  const getSuggestions = () => {
    if (repoName === "nanodom") {
      return [
        "Explain the double-ended diffing algorithm",
        "How do I add onClick event listening?",
        "Draft a unit test for renders.ts"
      ];
    } else if (repoName === "secureshield-express") {
      return [
        "How do I code a sliding-window rate limit?",
        "Explain the token expired status bug",
        "What does auth/token-guard.ts check?"
      ];
    } else if (repoName === "taskspark") {
      return [
        "How do I inject drag column grabbers?",
        "Explain the Dexie database sync hooks issue",
        "Draft git branch guidelines for this PR"
      ];
    }
    return [
      "Explain the data flow pattern",
      "How do I set up my git branch for this contribution?",
      "Can you write a template unit test for this repo?"
    ];
  };

  // Scroll to bottom on new chats
  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isSending]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isSending) return;
    onSendMessage(inputText.trim());
    setInputText("");
  };

  const handleSuggestionClick = (suggestion: string) => {
    if (isSending) return;
    onSendMessage(suggestion);
  };

  return (
    <div className="flex flex-col h-[560px] bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs flex-1" id="mentor-chat-workspace">
      {/* Panel Headers */}
      <div className="bg-slate-50 border-b border-slate-200 px-5 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="bg-blue-600 p-1.5 rounded text-white shadow-xs">
            <MessageSquare className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-xs font-sans font-bold text-slate-900 leading-none">
              OpenSource Mentor AI Copilot
            </h3>
            <span className="text-[10px] font-mono text-slate-400 mt-1 block">
              Contextual Q&amp;A for {repoName}
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-1.5 text-[10px] font-mono text-blue-700 bg-blue-50/50 rounded px-2.5 py-1 border border-blue-100">
          <Sparkles className="h-3 w-3 text-blue-500 animate-pulse" />
          <span>Active Context Connected</span>
        </div>
      </div>

      {/* Message Stream */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 font-sans text-sm scrollbar-thin scrollbar-thumb-slate-200">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3 select-none" id="chat-onboard-placeholder">
            <div className="p-2.5 bg-blue-50 rounded-full text-blue-600">
              <Bot className="h-6 w-6" />
            </div>
            <h4 className="text-slate-800 font-bold text-xs font-sans">Ask About {repoName}</h4>
            <p className="text-slate-400 text-[11px] max-w-xs leading-relaxed font-light">
              Hi! I'm OpenSource Mentor AI. Ask me about files, git branch triggers, or how to implement the recommended issues!
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const isBot = m.sender === "ai";
            return (
              <div
                key={m.id}
                className={`flex gap-3 max-w-[85%] ${isBot ? "self-start" : "self-end flex-row-reverse ml-auto"}`}
                id={`message-bubble-${m.id}`}
              >
                {/* Avatar */}
                <div className={`h-7 w-7 rounded flex items-center justify-center shrink-0 border shadow-sm text-[10px] font-mono font-bold ${
                  isBot ? "bg-blue-600 text-white border-blue-600" : "bg-slate-100 text-slate-700 border-slate-200"
                }`}>
                  {isBot ? <Bot className="h-4 w-4" /> : <User className="h-4 w-4" />}
                </div>

                {/* Bubble content */}
                <div className={`rounded-lg p-3.5 leading-relaxed text-xs border ${
                  isBot 
                    ? "bg-slate-50/50 text-slate-800 border-slate-200 font-sans" 
                    : "bg-blue-600 text-white border-blue-700 font-sans font-light"
                }`}>
                  {m.text.split("\n").map((para, pIdx) => (
                    <p key={pIdx} className={pIdx > 0 ? "mt-2" : ""}>
                      {para}
                    </p>
                  ))}
                  <span className={`block text-[9px] mt-2.5 font-mono ${isBot ? "text-slate-400" : "text-blue-100/80"}`}>
                    {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            );
          })
        )}

        {isSending && (
          <div className="flex gap-3 max-w-[85%]" id="chat-sending-badge">
            <div className="h-7 w-7 rounded bg-slate-105 border border-slate-250 border-slate-100 flex items-center justify-center shrink-0 text-slate-505">
              <Loader2 className="h-3.5 w-3.5 text-blue-600 animate-spin" />
            </div>
            <div className="bg-slate-50 rounded p-3 border border-slate-200 text-xs text-slate-400 font-sans flex items-center space-x-1.5 animate-pulse">
              <span>Thinking...</span>
            </div>
          </div>
        )}

        {/* Anchor point */}
        <div ref={chatEndRef}></div>
      </div>

      {/* Suggestion Chips */}
      {messages.length < 5 && (
        <div className="px-5 py-2.5 border-t border-slate-200 bg-slate-50/10 flex flex-wrap gap-2 items-center" id="suggestion-chips-container">
          <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-wider mr-1 select-none flex items-center gap-1">
            <HelpCircle className="h-3 w-3 text-slate-400" />
            Suggested Questions:
          </span>
          {getSuggestions().map((sug, idx) => (
            <button
              key={idx}
              onClick={() => handleSuggestionClick(sug)}
              disabled={isSending}
              className="text-[10px] font-sans px-3 py-1 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-600 hover:text-blue-700 rounded-full cursor-pointer transition-colors max-w-full truncate inline-flex items-center space-x-1 shadow-xs font-medium select-none disabled:opacity-50"
            >
              <span>{sug}</span>
              <ArrowRight className="h-2.5 w-2.5 text-slate-400 inline-block" />
            </button>
          ))}
        </div>
      )}

      {/* Message Input Box */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200 bg-white flex gap-2">
        <input
          type="text"
          placeholder="Ask a question about this repository..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={isSending}
          className="flex-1 px-3.5 py-2.5 border border-slate-250 border-slate-200 rounded text-xs placeholder-slate-400 text-slate-800 bg-white focus:outline-none focus:ring-1 focus:ring-blue-605 focus:ring-blue-600 focus:border-blue-600 transition-colors disabled:opacity-50"
          id="chat-input-field"
        />
        <button
          type="submit"
          disabled={!inputText.trim() || isSending}
          className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded transition-colors cursor-pointer disabled:opacity-45 h-9 w-9 flex items-center justify-center shrink-0 shadow-sm"
          id="chat-send-btn"
        >
          <Send className="h-4.5 w-4.5" />
        </button>
      </form>
    </div>
  );
}

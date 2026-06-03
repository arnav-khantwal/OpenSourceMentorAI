import React, { useEffect, useState } from "react";
import { Terminal, ShieldAlert, Sparkles, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

const STAGES = [
  "Contacting repository endpoints...",
  "Querying GitHub API manifests...",
  "Retrieving open issue tracking states...",
  "Extracting README outline and tags...",
  "Constructing repository context payload...",
  "Initializing Google Gemini LLM container...",
  "Synthesizing codebase architecture matrices...",
  "Evaluating dependency flow patterns...",
  "Highlighting recommended first-timer issues...",
  "Generating step-by-step implementation blueprints...",
  "Formatting study directives and custom boilerplate codes...",
  "Drafting final structured Pull Request template..."
];

export default function Loader() {
  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);

  useEffect(() => {
    // Add logs gradually
    const logInterval = setInterval(() => {
      if (currentStageIndex < STAGES.length) {
        setLogs((prev) => [...prev, `[INFO] ${STAGES[currentStageIndex]}`]);
        setCurrentStageIndex((prev) => prev + 1);
      }
    }, 1200);

    return () => clearInterval(logInterval);
  }, [currentStageIndex]);

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4" id="loader-container">
      <div className="max-w-xl w-full bg-slate-900 text-slate-350 rounded-xl overflow-hidden shadow-xl border border-slate-850 border-slate-800 font-mono text-xs">
        {/* Term window header */}
        <div className="bg-slate-800 px-4 py-3 border-b border-slate-750 border-slate-700 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="h-2.5 w-2.5 bg-red-500 rounded-full inline-block"></span>
            <span className="h-2.5 w-2.5 bg-yellow-500 rounded-full inline-block"></span>
            <span className="h-2.5 w-2.5 bg-green-500 rounded-full inline-block"></span>
          </div>
          <div className="flex items-center space-x-2 text-slate-400">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500 inline-block animate-ping"></span>
            <Terminal className="h-4 w-4 text-blue-405 text-blue-400" />
            <span>opensourced-mentor-daemon.sh</span>
          </div>
        </div>

        {/* Term logs */}
        <div className="p-5 space-y-2.5 h-64 overflow-y-auto font-mono scrollbar-thin scrollbar-thumb-slate-700">
          <div className="text-slate-550 text-slate-500">{"$ opensource-mentor --analyze-codebase"}</div>
          
          <AnimatePresence>
            {logs.map((log, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2 }}
                className={idx === logs.length - 1 ? "text-blue-400 font-bold" : "text-slate-300"}
              >
                {log}
              </motion.div>
            ))}
          </AnimatePresence>

          <div className="flex items-center space-x-2 pt-2 text-slate-450 text-slate-400">
            <Loader2 className="h-3.5 w-3.5 text-blue-500 animate-spin" />
            <span>Analyzing repository structures...</span>
          </div>
        </div>
      </div>

      <div className="mt-8 text-center max-w-sm">
        <div className="inline-flex items-center space-x-1.5 bg-blue-50 text-blue-800 border border-blue-200 rounded-full px-3 py-1 text-xs font-semibold mb-3 select-none">
          <Sparkles className="h-3 w-3 text-blue-600 animate-pulse" />
          <span>Generates comprehensive documentation</span>
        </div>
        <h2 className="text-slate-800 font-bold text-base mb-1.5 font-sans">
          Constructing Codebase Blueprints
        </h2>
        <p className="text-slate-500 text-xs font-sans leading-relaxed font-light">
          OpenSource Mentor is evaluating architectures, study plans, and step-by-step issue guidelines. Please hold on — this takes around 10-15 seconds.
        </p>
      </div>
    </div>
  );
}

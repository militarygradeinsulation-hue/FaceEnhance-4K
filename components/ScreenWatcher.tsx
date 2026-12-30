import React, { useState, useEffect } from 'react';
import { Eye, AlertTriangle, CheckCircle, RefreshCw, Terminal, Shield, X, Cpu } from 'lucide-react';

export interface LogEntry {
  id: string;
  timestamp: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  details?: string;
}

interface ScreenWatcherProps {
  logs: LogEntry[];
  isOpen: boolean;
  onToggle: () => void;
  onRetryLastOperation?: () => void;
}

export default function ScreenWatcher({ logs, isOpen, onToggle, onRetryLastOperation }: ScreenWatcherProps) {
  const [filter, setFilter] = useState<'all' | 'errors'>('all');

  const filteredLogs = logs.filter(l => filter === 'all' || l.type === 'error' || l.type === 'warning');
  const errorCount = logs.filter(l => l.type === 'error' || l.type === 'warning').length;

  return (
    <>
      {/* Floating Watcher Status Pill */}
      <button
        onClick={onToggle}
        className="fixed bottom-4 right-4 z-40 bg-[#121212] border border-[#FFD700]/40 hover:border-[#FFD700] text-slate-200 px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-3 font-mono text-xs transition-all backdrop-blur-md group"
      >
        <div className="relative flex items-center justify-center">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping absolute" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 relative" />
        </div>
        <div className="flex flex-col text-left">
          <span className="font-bold tracking-wider text-[#FFD700] flex items-center gap-1.5">
            <Eye size={14} /> Google AI Screen Watcher
          </span>
          <span className="text-[10px] text-slate-400">
            {errorCount > 0 ? `${errorCount} issue(s) detected` : 'Monitoring screen & 4K generation'}
          </span>
        </div>
        {errorCount > 0 && (
          <span className="bg-rose-500/20 text-rose-300 border border-rose-500/40 px-2 py-0.5 rounded-full text-[10px] font-bold">
            {errorCount}
          </span>
        )}
      </button>

      {/* Expanded Screen Watcher Modal / Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="bg-[#0A0A0A] border border-[#FFD700]/30 rounded-2xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="flex justify-between items-center px-6 py-4 border-b border-[#3A4750] bg-[#121212]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Eye size={20} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                    GOOGLE AI SCREEN WATCHER & QUALITY INSPECTOR
                  </h2>
                  <p className="text-xs text-slate-400 font-mono">
                    Real-time visual and API execution monitor detecting 4K generation failures & output discrepancies
                  </p>
                </div>
              </div>
              <button
                onClick={onToggle}
                className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Sub-toolbar */}
            <div className="flex items-center justify-between px-6 py-3 bg-[#0E0E0E] border-b border-[#3A4750]">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors ${
                    filter === 'all' ? 'bg-[#FFD700] text-black font-bold' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  All Logs ({logs.length})
                </button>
                <button
                  onClick={() => setFilter('errors')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors ${
                    filter === 'errors' ? 'bg-rose-500 text-white font-bold' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Errors & Warnings ({errorCount})
                </button>
              </div>

              {onRetryLastOperation && (
                <button
                  onClick={onRetryLastOperation}
                  className="flex items-center gap-2 bg-[#FFD700]/20 hover:bg-[#FFD700]/30 text-[#FFD700] border border-[#FFD700]/40 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all"
                >
                  <RefreshCw size={14} /> Auto-Heal & Retry with Fallback (Flash / 2K)
                </button>
              )}
            </div>

            {/* Log Stream Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-3 font-mono text-xs bg-[#050505]">
              {filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className={`p-3.5 rounded-xl border flex flex-col gap-1.5 ${
                    log.type === 'error'
                      ? 'bg-rose-950/20 border-rose-500/40 text-rose-200'
                      : log.type === 'warning'
                      ? 'bg-amber-950/20 border-amber-500/40 text-amber-200'
                      : log.type === 'success'
                      ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-200'
                      : 'bg-slate-900/40 border-slate-700/50 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-bold uppercase tracking-wider text-[11px]">
                      {log.type === 'error' && <AlertTriangle size={14} className="text-rose-400" />}
                      {log.type === 'warning' && <AlertTriangle size={14} className="text-amber-400" />}
                      {log.type === 'success' && <CheckCircle size={14} className="text-emerald-400" />}
                      {log.type === 'info' && <Terminal size={14} className="text-sky-400" />}
                      [{log.type}] {log.message}
                    </span>
                    <span className="text-[10px] text-slate-500">{log.timestamp}</span>
                  </div>
                  {log.details && (
                    <p className="text-[11px] text-slate-400 bg-black/40 p-2 rounded border border-slate-800 font-mono mt-1 whitespace-pre-wrap">
                      {log.details}
                    </p>
                  )}
                </div>
              ))}

              {filteredLogs.length === 0 && (
                <div className="py-16 text-center text-slate-500 font-mono text-xs">
                  No logs recorded yet. Perform an image enhancement in 4K to watch screen execution.
                </div>
              )}
            </div>

            {/* Footer note */}
            <div className="px-6 py-3 bg-[#121212] border-t border-[#3A4750] flex items-center justify-between text-[11px] text-slate-400 font-mono">
              <span className="flex items-center gap-1.5">
                <Cpu size={14} className="text-[#FFD700]" /> Google AI Quality Watcher actively intercepts blank/text responses & 4K timeouts.
              </span>
              <button
                onClick={onToggle}
                className="text-slate-300 hover:text-[#FFD700] transition-colors font-bold"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

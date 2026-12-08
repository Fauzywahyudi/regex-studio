import React from 'react';
import { History, X, RotateCcw, Clock, Trash2, BookmarkCheck } from 'lucide-react';
import { RegexHistoryItem } from '../types/regex';

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  history: RegexHistoryItem[];
  onRestore: (item: RegexHistoryItem) => void;
  onClearHistory: () => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  isOpen,
  onClose,
  history,
  onRestore,
  onClearHistory,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Riwayat Perubahan Kronologis
            </h3>
            <span className="text-xs font-mono text-slate-400">({history.length})</span>
          </div>

          <div className="flex items-center gap-1">
            {history.length > 0 && (
              <button
                onClick={onClearHistory}
                className="p-1.5 text-slate-400 hover:text-rose-500 rounded transition-colors"
                title="Hapus Semua Riwayat"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* List of History Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {history.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400 dark:text-slate-500">
              Belum ada riwayat perubahan pola yang tersimpan. Setiap perubahan yang Anda buat akan otomatis tercatat di sini.
            </div>
          ) : (
            history.map((item) => {
              const dateStr = new Date(item.timestamp).toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              });

              return (
                <div
                  key={item.id}
                  className="border border-slate-200 dark:border-slate-800 rounded-lg p-3 bg-slate-50/50 dark:bg-slate-950/40 hover:border-indigo-400/60 dark:hover:border-indigo-600 transition-all space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1 font-mono">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {dateStr}
                    </span>
                    <span className="font-mono text-indigo-600 dark:text-indigo-400">
                      {item.matchCount} cocok
                    </span>
                  </div>

                  <div className="font-mono text-xs text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 p-2 rounded border border-slate-200 dark:border-slate-800 truncate">
                    /{item.pattern}/{item.flags}
                  </div>

                  {item.note && (
                    <div className="text-[11px] text-slate-600 dark:text-slate-400 italic">
                      Catatan: {item.note}
                    </div>
                  )}

                  <div className="pt-1 flex justify-end">
                    <button
                      onClick={() => onRestore(item)}
                      className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded border border-indigo-200 dark:border-indigo-800 transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Kembalikan ke Versi Ini</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

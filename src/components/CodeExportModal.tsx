import React, { useState } from 'react';
import { X, Copy, Check, Code, Terminal } from 'lucide-react';
import { ExportLanguage, ExportAction, generateCodeSnippet } from '../utils/codeExporter';

interface CodeExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  pattern: string;
  flags: string;
  sampleText: string;
}

const LANGUAGES: Array<{ id: ExportLanguage; label: string }> = [
  { id: 'javascript', label: 'JavaScript / TS' },
  { id: 'python', label: 'Python 3' },
  { id: 'golang', label: 'Go (Golang)' },
  { id: 'php', label: 'PHP' },
  { id: 'java', label: 'Java' },
  { id: 'csharp', label: 'C# (.NET)' },
  { id: 'rust', label: 'Rust' },
  { id: 'dart', label: 'Dart / Flutter' },
  { id: 'ruby', label: 'Ruby' },
  { id: 'bash', label: 'Bash (Grep)' },
];

const ACTIONS: Array<{ id: ExportAction; label: string }> = [
  { id: 'match', label: 'Validasi Boolean (Match)' },
  { id: 'findAll', label: 'Ambil Semua (Find All)' },
  { id: 'extractGroups', label: 'Ekstraksi Grup Tangkapan' },
  { id: 'replace', label: 'Substitusi Teks (Replace)' },
];

export const CodeExportModal: React.FC<CodeExportModalProps> = ({
  isOpen,
  onClose,
  pattern,
  flags,
  sampleText,
}) => {
  const [selectedLang, setSelectedLang] = useState<ExportLanguage>('javascript');
  const [selectedAction, setSelectedAction] = useState<ExportAction>('match');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const codeSnippet = generateCodeSnippet(
    selectedLang,
    selectedAction,
    pattern,
    flags,
    sampleText
  );

  const handleCopy = () => {
    navigator.clipboard.writeText(codeSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-lg">
              <Code className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Ekspor Kode Integrasi Multi-Bahasa
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Salin cuplikan kode implementasi regex langsung ke proyek aplikasi Anda.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4 overflow-y-auto">
          {/* Language Selector */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-2">
              Pilih Bahasa Pemrograman:
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.id}
                  onClick={() => setSelectedLang(lang.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                    selectedLang === lang.id
                      ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          {/* Action Selector */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-2">
              Metode / Skenario Eksekusi:
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              {ACTIONS.map((act) => (
                <button
                  key={act.id}
                  onClick={() => setSelectedAction(act.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                    selectedAction === act.id
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {act.label}
                </button>
              ))}
            </div>
          </div>

          {/* Code Viewer */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-950">
            <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 bg-slate-900 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                <span className="font-mono text-slate-300">
                  {LANGUAGES.find((l) => l.id === selectedLang)?.label} snippet
                </span>
              </div>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded transition-colors"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Tersalin!' : 'Salin Snippet'}</span>
              </button>
            </div>

            <pre className="p-4 font-mono text-xs text-slate-200 overflow-x-auto leading-relaxed max-h-[300px]">
              {codeSnippet}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

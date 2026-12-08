import React, { useRef } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  BookmarkPlus,
  Share2,
  RotateCcw,
} from 'lucide-react';

interface RegexEditorProps {
  pattern: string;
  setPattern: (p: string) => void;
  flags: string;
  setFlags: (f: string) => void;
  isValid: boolean;
  error: string | null;
  matchCount: number;
  executionTimeMs: number;
  onSaveToLibrary: () => void;
  onOpenExport: () => void;
  onReset: () => void;
}

const AVAILABLE_FLAGS = [
  { key: 'g', label: 'Global (g)', desc: 'Cari semua kecocokan di seluruh teks, jangan berhenti di yang pertama' },
  { key: 'i', label: 'Ignore Case (i)', desc: 'Abaikan perbedaan huruf besar dan kecil' },
  { key: 'm', label: 'Multiline (m)', desc: '^ dan $ mencocokkan awal dan akhir setiap baris teks' },
  { key: 's', label: 'DotAll (s)', desc: 'Titik (.) mencocokkan sembarang karakter termasuk newline (\\n)' },
  { key: 'u', label: 'Unicode (u)', desc: 'Dukungan penuh titik kode UTF-16 / emoji / unicode' },
  { key: 'y', label: 'Sticky (y)', desc: 'Mencocokkan hanya mulai dari indeks teks saat ini' },
];

const QUICK_SNIPPETS = [
  { label: '^...$', snippet: 'wrap', title: 'Bungkus dengan batas awal (^) dan akhir ($)' },
  { label: '\\d+', snippet: '\\d+', title: 'Satu atau lebih digit angka [0-9]' },
  { label: '\\w+', snippet: '\\w+', title: 'Karakter kata alfanumerik & underscore' },
  { label: '\\s+', snippet: '\\s+', title: 'Spasi putih atau baris baru' },
  { label: '[a-zA-Z]', snippet: '[a-zA-Z]', title: 'Huruf alfabet A-Z dan a-z' },
  { label: '(?:...)', snippet: '(?:)', title: 'Grup non-tangkapan' },
  { label: '(?<id>...)', snippet: '(?<id>)', title: 'Grup tangkapan dengan nama' },
  { label: '{min,max}', snippet: '{1,5}', title: 'Kuantifier batas minimum dan maksimum' },
  { label: '(?=...)', snippet: '(?=)', title: 'Lookahead positif' },
];

export const RegexEditor: React.FC<RegexEditorProps> = ({
  pattern,
  setPattern,
  flags,
  setFlags,
  isValid,
  error,
  matchCount,
  executionTimeMs,
  onSaveToLibrary,
  onOpenExport,
  onReset,
}) => {
  const [copied, setCopied] = React.useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const toggleFlag = (flagKey: string) => {
    if (flags.includes(flagKey)) {
      setFlags(flags.replace(flagKey, ''));
    } else {
      setFlags(flags + flagKey);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(`/${pattern}/${flags}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const insertSnippet = (snippet: string) => {
    if (snippet === 'wrap') {
      if (pattern.startsWith('^') && pattern.endsWith('$')) {
        setPattern(pattern.slice(1, -1));
      } else {
        setPattern(`^${pattern}$`);
      }
      return;
    }

    const input = inputRef.current;
    if (!input) {
      setPattern(pattern + snippet);
      return;
    }

    const start = input.selectionStart || pattern.length;
    const end = input.selectionEnd || pattern.length;
    const newPattern = pattern.substring(0, start) + snippet + pattern.substring(end);
    setPattern(newPattern);

    setTimeout(() => {
      input.focus();
      input.setSelectionRange(start + snippet.length, start + snippet.length);
    }, 10);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs transition-colors">
      {/* Editor Header: Title & Action buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Ekspresi Reguler
          </span>
          {isValid ? (
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Sintaks Valid</span>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <span className="tabular-nums font-mono text-slate-600 dark:text-slate-400">
                {matchCount} cocok ({executionTimeMs}ms)
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-medium">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Sintaks Tidak Valid</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
            title="Salin Pola Regex Lengkap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Tersalin' : 'Salin'}</span>
          </button>

          <button
            onClick={onSaveToLibrary}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
            title="Simpan ke Pustaka Pribadi"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>Simpan</span>
          </button>

          <button
            onClick={onOpenExport}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-md transition-colors whitespace-nowrap"
            title="Ekspor ke Berbagai Bahasa Pemrograman"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Ekspor Kode</span>
          </button>

          <button
            onClick={onReset}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
            title="Reset Pola"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Pattern Input Row */}
      <div
        className={`flex items-center border rounded-lg bg-slate-50 dark:bg-slate-950 transition-colors focus-within:ring-2 focus-within:ring-indigo-500/30 ${
          isValid
            ? 'border-slate-300 dark:border-slate-800 focus-within:border-indigo-500'
            : 'border-rose-300 dark:border-rose-900 focus-within:border-rose-500'
        }`}
      >
        <span className="text-slate-400 dark:text-slate-500 font-mono text-xl select-none pl-3.5 pr-1">/</span>
        <input
          ref={inputRef}
          type="text"
          value={pattern}
          onChange={(e) => setPattern(e.target.value)}
          placeholder="Ketik pola regex di sini, misal: ^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
          className="flex-1 py-3 px-1 text-base font-mono text-slate-900 dark:text-slate-100 bg-transparent outline-none placeholder:text-slate-400 dark:placeholder:text-slate-600"
          spellCheck={false}
          autoComplete="off"
        />
        <span className="text-slate-400 dark:text-slate-500 font-mono text-xl select-none px-1">/</span>
        <span className="font-mono text-sm text-indigo-600 dark:text-indigo-400 font-semibold pr-3 select-none">
          {flags || '-'}
        </span>
      </div>

      {/* Error Message if invalid */}
      {!isValid && error && (
        <div className="mt-2 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-1.5 bg-rose-50 dark:bg-rose-950/40 p-2.5 rounded-md border border-rose-200 dark:border-rose-900/60">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="font-mono">{error}</span>
        </div>
      )}

      {/* Flags Selector Bar */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-slate-400 dark:text-slate-500 mr-1">Bendera (Flags):</span>
          {AVAILABLE_FLAGS.map((f) => {
            const isActive = flags.includes(f.key);
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => toggleFlag(f.key)}
                title={`${f.label}: ${f.desc}`}
                className={`px-2.5 py-1 text-xs font-mono rounded-md transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700/80'
                }`}
              >
                {f.key}
              </button>
            );
          })}
        </div>

        {/* Quick Snippets Bar */}
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-xs text-slate-400 dark:text-slate-500 mr-1 hidden sm:inline">Sisipkan Cepat:</span>
          {QUICK_SNIPPETS.map((snip) => (
            <button
              key={snip.label}
              type="button"
              onClick={() => insertSnippet(snip.snippet)}
              title={snip.title}
              className="px-2 py-0.5 text-[11px] font-mono text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 rounded border border-slate-200/70 dark:border-slate-800 transition-colors"
            >
              {snip.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

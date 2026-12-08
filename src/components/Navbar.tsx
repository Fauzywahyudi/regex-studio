import React from 'react';
import { Code2, History, Moon, Sun, Sparkles, BookOpen, Layers, Library, Braces } from 'lucide-react';

interface NavbarProps {
  activeTab: 'builder' | 'explainer' | 'jsonschema' | 'library' | 'tutorial';
  setActiveTab: (tab: 'builder' | 'explainer' | 'jsonschema' | 'library' | 'tutorial') => void;
  isDark: boolean;
  toggleTheme: () => void;
  onOpenHistory: () => void;
  historyCount: number;
  onOpenAi: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  isDark,
  toggleTheme,
  onOpenHistory,
  historyCount,
  onOpenAi,
}) => {
  return (
    <header className="flex items-center justify-between gap-8 px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/90 backdrop-blur sticky top-0 z-30 transition-colors">
      {/* Zone 1: Brand Wordmark */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-sm shadow-indigo-500/20">
          <Code2 className="w-5 h-5" />
        </div>
        <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
          Regex<span className="text-indigo-600 dark:text-indigo-400">Studio</span>
        </span>
      </div>

      {/* Zone 2: Navigation Links */}
      <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
        <button
          onClick={() => setActiveTab('builder')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'builder'
              ? 'bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 font-semibold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <Code2 className="w-4 h-4" />
          <span>Editor & Tester</span>
        </button>

        <button
          onClick={() => setActiveTab('explainer')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'explainer'
              ? 'bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 font-semibold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Penjelasan Pola</span>
        </button>

        <button
          onClick={() => setActiveTab('jsonschema')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'jsonschema'
              ? 'bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 font-semibold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <Braces className="w-4 h-4" />
          <span>JSON to Regex & Schema</span>
        </button>

        <button
          onClick={() => setActiveTab('library')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'library'
              ? 'bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 font-semibold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <Library className="w-4 h-4" />
          <span>Pustaka Pola</span>
        </button>

        <button
          onClick={() => setActiveTab('tutorial')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'tutorial'
              ? 'bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 font-semibold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Tutorial & Panduan</span>
        </button>
      </nav>

      {/* Zone 3: Primary Action & Essential Controls */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={onOpenAi}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 border border-indigo-200 dark:border-indigo-800/80 rounded-lg transition-colors whitespace-nowrap"
          title="Bantu buat regex dengan bahasa alami"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Bantuan AI</span>
        </button>

        <button
          onClick={onOpenHistory}
          className="relative p-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          title="Riwayat Perubahan Regex"
        >
          <History className="w-4 h-4" />
          {historyCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-indigo-600 text-[10px] font-bold text-white rounded-full flex items-center justify-center tabular-nums">
              {historyCount > 9 ? '9+' : historyCount}
            </span>
          )}
        </button>

        <button
          onClick={toggleTheme}
          className="p-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          title={isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
          aria-label="Toggle theme"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>
      </div>
    </header>
  );
};

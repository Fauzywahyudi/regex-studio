import React, { useState, useEffect, useRef } from 'react';
import { Navbar } from './components/Navbar';
import { RegexEditor } from './components/RegexEditor';
import { SampleDataTester } from './components/SampleDataTester';
import { PatternExplainer } from './components/PatternExplainer';
import { JsonToRegexSchema } from './components/JsonToRegexSchema';
import { RegexLibrary } from './components/RegexLibrary';
import { TutorialView } from './components/TutorialView';
import { HistoryDrawer } from './components/HistoryDrawer';
import { SavePatternModal } from './components/SavePatternModal';
import { CodeExportModal } from './components/CodeExportModal';
import { AiAssistantModal } from './components/AiAssistantModal';
import { executeRegex } from './utils/regexParser';
import { BUILT_IN_PATTERNS } from './data/presetLibrary';
import { LibraryPattern, RegexHistoryItem } from './types/regex';

const INITIAL_PATTERN = '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$';
const INITIAL_FLAGS = 'gm';
const INITIAL_SAMPLE_TEXT = `budi.santoso@gmail.com (Valid surel)
developer+api@techcorp.co.id (Valid subdomain & tag plus)
contact_us@startup.io (Valid)
invalid-email-address (Tidak valid)
missing-domain@.com (Tidak valid)
user@invalid_domain.com (Tidak valid)`;

export default function App() {
  const [activeTab, setActiveTab] = useState<'builder' | 'explainer' | 'jsonschema' | 'library' | 'tutorial'>('builder');
  const [pattern, setPattern] = useState(INITIAL_PATTERN);
  const [flags, setFlags] = useState(INITIAL_FLAGS);
  const [sampleText, setSampleText] = useState(INITIAL_SAMPLE_TEXT);

  // Dark mode state
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('regexstudio_theme');
    return saved ? saved === 'dark' : true;
  });

  // Modals state
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isSaveOpen, setIsSaveOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isAiOpen, setIsAiOpen] = useState(false);

  // Patterns library state
  const [libraryPatterns, setLibraryPatterns] = useState<LibraryPattern[]>(() => {
    try {
      const saved = localStorage.getItem('regexstudio_library');
      if (saved) {
        const custom = JSON.parse(saved);
        return [...BUILT_IN_PATTERNS, ...custom];
      }
    } catch {
      // fallback
    }
    return BUILT_IN_PATTERNS;
  });

  // History state
  const [history, setHistory] = useState<RegexHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem('regexstudio_history');
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return [];
  });

  // Sync dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('regexstudio_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('regexstudio_theme', 'light');
    }
  }, [isDark]);

  // Execute regex in real time
  const execution = executeRegex(pattern, flags, sampleText);

  // Auto-record history debounce
  const historyTimeoutRef = useRef<any>(null);
  useEffect(() => {
    if (!pattern.trim()) return;

    if (historyTimeoutRef.current) clearTimeout(historyTimeoutRef.current);

    historyTimeoutRef.current = setTimeout(() => {
      setHistory((prev) => {
        // avoid duplicate if same as most recent
        if (prev.length > 0 && prev[0].pattern === pattern && prev[0].flags === flags) {
          return prev;
        }

        const newItem: RegexHistoryItem = {
          id: `hist-${Date.now()}`,
          timestamp: Date.now(),
          pattern,
          flags,
          matchCount: execution.matches.length,
          samplePreview: sampleText.slice(0, 80),
        };

        const updated = [newItem, ...prev.slice(0, 49)];
        try {
          localStorage.setItem('regexstudio_history', JSON.stringify(updated));
        } catch {
          // ignore
        }
        return updated;
      });
    }, 1500);

    return () => {
      if (historyTimeoutRef.current) clearTimeout(historyTimeoutRef.current);
    };
  }, [pattern, flags]);

  const toggleTheme = () => setIsDark(!isDark);

  const handleSelectPattern = (item: LibraryPattern) => {
    setPattern(item.pattern);
    setFlags(item.flags);
    if (item.sampleData) {
      setSampleText(item.sampleData);
    }
    setActiveTab('builder');
  };

  const handleSaveCustomPattern = (newPattern: LibraryPattern) => {
    const updated = [newPattern, ...libraryPatterns];
    setLibraryPatterns(updated);

    const customOnly = updated.filter((p) => !p.isBuiltIn);
    try {
      localStorage.setItem('regexstudio_library', JSON.stringify(customOnly));
    } catch {
      // ignore
    }
  };

  const handleDeleteCustomPattern = (id: string) => {
    const updated = libraryPatterns.filter((p) => p.id !== id);
    setLibraryPatterns(updated);

    const customOnly = updated.filter((p) => !p.isBuiltIn);
    try {
      localStorage.setItem('regexstudio_library', JSON.stringify(customOnly));
    } catch {
      // ignore
    }
  };

  const handleToggleFavorite = (id: string) => {
    const updated = libraryPatterns.map((p) =>
      p.id === id ? { ...p, isFavorite: !p.isFavorite } : p
    );
    setLibraryPatterns(updated);
    const customOnly = updated.filter((p) => !p.isBuiltIn);
    try {
      localStorage.setItem('regexstudio_library', JSON.stringify(customOnly));
    } catch {
      // ignore
    }
  };

  const handleImportLibrary = (imported: LibraryPattern[]) => {
    const combined = [...imported, ...libraryPatterns.filter((p) => !imported.some((i) => i.id === p.id))];
    setLibraryPatterns(combined);
    const customOnly = combined.filter((p) => !p.isBuiltIn);
    localStorage.setItem('regexstudio_library', JSON.stringify(customOnly));
  };

  const handleClearHistory = () => {
    setHistory([]);
    localStorage.removeItem('regexstudio_history');
  };

  const handleRestoreHistory = (item: RegexHistoryItem) => {
    setPattern(item.pattern);
    setFlags(item.flags);
    setIsHistoryOpen(false);
    setActiveTab('builder');
  };

  const handleLoadRegexToBuilder = (p: string, f: string, s: string) => {
    setPattern(p);
    setFlags(f);
    if (s) setSampleText(s);
    setActiveTab('builder');
  };

  const handleReset = () => {
    setPattern('');
    setFlags('gm');
    setSampleText('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Top Bar Header */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isDark={isDark}
        toggleTheme={toggleTheme}
        onOpenHistory={() => setIsHistoryOpen(true)}
        historyCount={history.length}
        onOpenAi={() => setIsAiOpen(true)}
      />

      {/* Main Workspace Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-6">
        {/* Editor & Flags Bar is always pinned at top for Editor & Explainer tabs */}
        {(activeTab === 'builder' || activeTab === 'explainer') && (
          <RegexEditor
            pattern={pattern}
            setPattern={setPattern}
            flags={flags}
            setFlags={setFlags}
            isValid={execution.isValid}
            error={execution.error}
            matchCount={execution.matches.length}
            executionTimeMs={execution.executionTimeMs}
            onSaveToLibrary={() => setIsSaveOpen(true)}
            onOpenExport={() => setIsExportOpen(true)}
            onReset={handleReset}
          />
        )}

        {/* Tab 1: Builder & Sample Data Tester */}
        {activeTab === 'builder' && (
          <div className="space-y-6">
            <SampleDataTester
              sampleText={sampleText}
              setSampleText={setSampleText}
              matches={execution.matches}
              isValid={execution.isValid}
              pattern={pattern}
              flags={flags}
            />

            <PatternExplainer pattern={pattern} flags={flags} />
          </div>
        )}

        {/* Tab 2: Pattern Explainer */}
        {activeTab === 'explainer' && (
          <PatternExplainer pattern={pattern} flags={flags} />
        )}

        {/* Tab 3: JSON to Regex & Schema Generator */}
        {activeTab === 'jsonschema' && (
          <JsonToRegexSchema onLoadRegexToBuilder={handleLoadRegexToBuilder} />
        )}

        {/* Tab 4: Regex Library & Presets */}
        {activeTab === 'library' && (
          <RegexLibrary
            patterns={libraryPatterns}
            onSelectPattern={handleSelectPattern}
            onSaveCurrentRegex={() => setIsSaveOpen(true)}
            onDeleteCustomPattern={handleDeleteCustomPattern}
            onToggleFavorite={handleToggleFavorite}
            onImportLibrary={handleImportLibrary}
          />
        )}

        {/* Tab 5: Tutorial & Cheat Sheet */}
        {activeTab === 'tutorial' && (
          <TutorialView onLoadRegexToBuilder={handleLoadRegexToBuilder} />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800/80 py-4 px-6 text-center text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <span>RegexStudio · Platform Builder & Analyzer Regex Real-Time</span>
          <div className="flex items-center gap-4 text-slate-400">
            <span>JSON Schema 2020-12</span>
            <span>·</span>
            <span>Ekspor 10+ Bahasa</span>
            <span>·</span>
            <span>Pustaka Indonesia & Global</span>
          </div>
        </div>
      </footer>

      {/* Drawers & Modals */}
      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        history={history}
        onRestore={handleRestoreHistory}
        onClearHistory={handleClearHistory}
      />

      <SavePatternModal
        isOpen={isSaveOpen}
        onClose={() => setIsSaveOpen(false)}
        pattern={pattern}
        flags={flags}
        sampleData={sampleText}
        onSave={handleSaveCustomPattern}
      />

      <CodeExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        pattern={pattern}
        flags={flags}
        sampleText={sampleText}
      />

      <AiAssistantModal
        isOpen={isAiOpen}
        onClose={() => setIsAiOpen(false)}
        onApplyRegex={handleLoadRegexToBuilder}
      />
    </div>
  );
}

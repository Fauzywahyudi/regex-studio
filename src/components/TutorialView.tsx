import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  Play,
  Search,
  ExternalLink,
  Award,
  Hash,
  Anchor,
  Asterisk,
  Eye,
  Copy,
  Check,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react';
import { TUTORIAL_LESSONS, CHEAT_SHEET_DATA, CheatSheetItem } from '../data/tutorialLessons';

interface TutorialViewProps {
  onLoadRegexToBuilder: (pattern: string, flags: string, sampleData: string) => void;
}

export const TutorialView: React.FC<TutorialViewProps> = ({ onLoadRegexToBuilder }) => {
  const [activeSubTab, setActiveSubTab] = useState<'lessons' | 'cheatsheet'>('cheatsheet');
  const [currentLessonIdx, setCurrentLessonIdx] = useState(0);
  const [userPattern, setUserPattern] = useState(TUTORIAL_LESSONS[0].initialPattern);
  const [userFlags, setUserFlags] = useState(TUTORIAL_LESSONS[0].initialFlags);
  const [showSolution, setShowSolution] = useState(false);
  const [completedLessons, setCompletedLessons] = useState<number[]>([]);
  const [cheatSearch, setCheatSearch] = useState('');
  const [cheatCategory, setCheatCategory] = useState<string>('all');
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const lesson = TUTORIAL_LESSONS[currentLessonIdx];

  // Evaluate user regex on lesson sampleText
  const evaluation = useMemo(() => {
    if (!userPattern) {
      return { isValid: true, matches: [], isSuccess: false };
    }

    try {
      const reg = new RegExp(userPattern, userFlags.includes('g') ? userFlags : userFlags + 'g');
      const found: string[] = [];
      let match: RegExpExecArray | null;
      let limit = 0;

      while ((match = reg.exec(lesson.sampleText)) !== null) {
        limit++;
        if (limit > 50) break;
        found.push(match[0]);
        if (match[0].length === 0) reg.lastIndex++;
      }

      // Check if required matches are present
      const isSuccess = lesson.requiredMatches.every((req) => found.includes(req));

      return {
        isValid: true,
        matches: found,
        isSuccess,
      };
    } catch {
      return { isValid: false, matches: [], isSuccess: false };
    }
  }, [userPattern, userFlags, lesson]);

  const handleLessonChange = (newIdx: number) => {
    setCurrentLessonIdx(newIdx);
    setUserPattern(TUTORIAL_LESSONS[newIdx].initialPattern);
    setUserFlags(TUTORIAL_LESSONS[newIdx].initialFlags);
    setShowSolution(false);
  };

  const handleCompleteCurrent = () => {
    if (!completedLessons.includes(lesson.id)) {
      setCompletedLessons([...completedLessons, lesson.id]);
    }
    if (currentLessonIdx < TUTORIAL_LESSONS.length - 1) {
      handleLessonChange(currentLessonIdx + 1);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedToken(id);
    setTimeout(() => setCopiedToken(null), 1500);
  };

  const handleTryExample = (item: CheatSheetItem) => {
    onLoadRegexToBuilder(item.example, item.flags || 'g', item.sampleText);
  };

  // Grouped items
  const specialCharsList = useMemo(
    () => CHEAT_SHEET_DATA.filter((item) => item.categoryKey === 'special_characters'),
    []
  );
  const anchorsList = useMemo(
    () => CHEAT_SHEET_DATA.filter((item) => item.categoryKey === 'anchors'),
    []
  );
  const quantifiersList = useMemo(
    () => CHEAT_SHEET_DATA.filter((item) => item.categoryKey === 'quantifiers'),
    []
  );
  const groupsList = useMemo(
    () => CHEAT_SHEET_DATA.filter((item) => item.categoryKey === 'groups'),
    []
  );

  const filteredCheatSheet = useMemo(() => {
    return CHEAT_SHEET_DATA.filter((item) => {
      if (cheatCategory !== 'all' && item.categoryKey !== cheatCategory) return false;
      if (!cheatSearch.trim()) return true;
      const q = cheatSearch.toLowerCase();
      return (
        item.token.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.example.toLowerCase().includes(q) ||
        item.sampleText.toLowerCase().includes(q)
      );
    });
  }, [cheatCategory, cheatSearch]);

  const renderTableSection = (title: string, icon: any, items: CheatSheetItem[], badgeText: string) => {
    const IconComp = icon;
    if (items.length === 0) return null;

    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2 pt-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <IconComp className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">{title}</h4>
            <span className="text-[11px] text-slate-400 font-mono">({items.length})</span>
          </div>
          <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
            {badgeText}
          </span>
        </div>

        <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-3.5 font-semibold w-[120px]">Simbol / Token</th>
                <th className="py-2.5 px-3.5 font-semibold min-w-[150px]">Nama & Logika</th>
                <th className="py-2.5 px-3.5 font-semibold min-w-[260px]">Contoh Interaktif (Klik untuk Menguji)</th>
                <th className="py-2.5 px-3.5 font-semibold text-right w-[110px]">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {items.map((item, idx) => (
                <tr
                  key={`${item.token}-${idx}`}
                  className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                >
                  {/* Token */}
                  <td className="py-3 px-3.5 align-top">
                    <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/70 px-2 py-1 rounded border border-indigo-200 dark:border-indigo-900/60 inline-block">
                      {item.token}
                    </span>
                  </td>

                  {/* Name & Desc */}
                  <td className="py-3 px-3.5 align-top">
                    <div className="font-semibold text-slate-800 dark:text-slate-200 text-xs mb-0.5">
                      {item.name}
                    </div>
                    <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                      {item.desc}
                    </p>
                  </td>

                  {/* Clickable Example & Sample */}
                  <td className="py-3 px-3.5 align-top space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        onClick={() => handleTryExample(item)}
                        className="group flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 border border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all text-left"
                        title="Klik untuk langsung memuat pola dan data sampel ini ke Regex Builder"
                      >
                        <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 group-hover:underline">
                          /{item.example}/{item.flags}
                        </span>
                        <ArrowUpRight className="w-3 h-3 text-slate-400 group-hover:text-indigo-600 transition-colors" />
                      </button>

                      <button
                        onClick={() => handleCopy(item.example, `ex-${item.token}-${idx}`)}
                        className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded"
                        title="Salin pola contoh"
                      >
                        {copiedToken === `ex-${item.token}-${idx}` ? (
                          <Check className="w-3 h-3 text-emerald-500" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>

                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950 px-2 py-1 rounded border border-slate-200 dark:border-slate-800/80">
                      <span className="text-slate-400 font-sans">Teks Uji: </span>
                      <span className="text-slate-800 dark:text-slate-200">"{item.sampleText}"</span>
                    </div>

                    <div className="text-[10px] text-emerald-600 dark:text-emerald-400">
                      ✓ {item.matchExplanation}
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="py-3 px-3.5 align-top text-right">
                    <button
                      onClick={() => handleTryExample(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-md transition-colors shadow-xs"
                      title="Buka contoh ini di Regex Builder & Tester utama"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Uji Coba</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs transition-colors space-y-5">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Regex Cheat Sheet & Panduan Tutorial</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Tabel referensi cepat untuk karakter khusus, anchor batas posisi, dan kuantifier dengan contoh yang dapat langsung diklik dan diuji secara real-time.
          </p>
        </div>

        {/* Sub tab toggle */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button
            onClick={() => setActiveSubTab('cheatsheet')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              activeSubTab === 'cheatsheet'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Regex Cheat Sheet</span>
          </button>
          <button
            onClick={() => setActiveSubTab('lessons')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              activeSubTab === 'lessons'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Tantangan Interaktif ({completedLessons.length}/{TUTORIAL_LESSONS.length})</span>
          </button>
        </div>
      </div>

      {/* SUBTAB 1: DEDICATED REGEX CHEAT SHEET SECTION */}
      {activeSubTab === 'cheatsheet' && (
        <div className="space-y-6">
          {/* Quick Category Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              onClick={() => setCheatCategory('special_characters')}
              className={`p-3 rounded-xl border text-left transition-all ${
                cheatCategory === 'special_characters'
                  ? 'border-indigo-500 bg-indigo-50/30 dark:bg-indigo-950/30 shadow-xs'
                  : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-800'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="p-1.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-md">
                  <Hash className="w-4 h-4" />
                </span>
                <span className="font-mono text-xs font-bold text-slate-500">
                  {specialCharsList.length} simbol
                </span>
              </div>
              <h5 className="text-xs font-bold text-slate-900 dark:text-slate-100">Karakter Khusus</h5>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                ., \d, \w, \s, [abc], [^a-z], \
              </p>
            </button>

            <button
              onClick={() => setCheatCategory('anchors')}
              className={`p-3 rounded-xl border text-left transition-all ${
                cheatCategory === 'anchors'
                  ? 'border-indigo-500 bg-indigo-50/30 dark:bg-indigo-950/30 shadow-xs'
                  : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-800'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="p-1.5 bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-md">
                  <Anchor className="w-4 h-4" />
                </span>
                <span className="font-mono text-xs font-bold text-slate-500">
                  {anchorsList.length} anchor
                </span>
              </div>
              <h5 className="text-xs font-bold text-slate-900 dark:text-slate-100">Anchor Batas Posisi</h5>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                ^ (awal), $ (akhir), \b, \B, ^...$
              </p>
            </button>

            <button
              onClick={() => setCheatCategory('quantifiers')}
              className={`p-3 rounded-xl border text-left transition-all ${
                cheatCategory === 'quantifiers'
                  ? 'border-indigo-500 bg-indigo-50/30 dark:bg-indigo-950/30 shadow-xs'
                  : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-800'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="p-1.5 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-md">
                  <Asterisk className="w-4 h-4" />
                </span>
                <span className="font-mono text-xs font-bold text-slate-500">
                  {quantifiersList.length} kuantifier
                </span>
              </div>
              <h5 className="text-xs font-bold text-slate-900 dark:text-slate-100">Kuantifier & Frekuensi</h5>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                +, *, ?, &#123;n&#125;, &#123;min,max&#125;, +?, *?
              </p>
            </button>

            <button
              onClick={() => setCheatCategory('groups')}
              className={`p-3 rounded-xl border text-left transition-all ${
                cheatCategory === 'groups'
                  ? 'border-indigo-500 bg-indigo-50/30 dark:bg-indigo-950/30 shadow-xs'
                  : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-800'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="p-1.5 bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 rounded-md">
                  <Eye className="w-4 h-4" />
                </span>
                <span className="font-mono text-xs font-bold text-slate-500">
                  {groupsList.length} asersi
                </span>
              </div>
              <h5 className="text-xs font-bold text-slate-900 dark:text-slate-100">Grup & Asersi</h5>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                (...), (?:...), (?=...), (?!...), (?&lt;=...)
              </p>
            </button>
          </div>

          {/* Search & Category Filter Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-xl">
            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setCheatCategory('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  cheatCategory === 'all'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-slate-200 dark:border-slate-800'
                }`}
              >
                Semua Simbol ({CHEAT_SHEET_DATA.length})
              </button>

              <button
                onClick={() => setCheatCategory('special_characters')}
                className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  cheatCategory === 'special_characters'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-slate-200 dark:border-slate-800'
                }`}
              >
                <Hash className="w-3.5 h-3.5" />
                <span>Karakter Khusus ({specialCharsList.length})</span>
              </button>

              <button
                onClick={() => setCheatCategory('anchors')}
                className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  cheatCategory === 'anchors'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-slate-200 dark:border-slate-800'
                }`}
              >
                <Anchor className="w-3.5 h-3.5" />
                <span>Anchor ({anchorsList.length})</span>
              </button>

              <button
                onClick={() => setCheatCategory('quantifiers')}
                className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  cheatCategory === 'quantifiers'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-slate-200 dark:border-slate-800'
                }`}
              >
                <Asterisk className="w-3.5 h-3.5" />
                <span>Kuantifier ({quantifiersList.length})</span>
              </button>

              <button
                onClick={() => setCheatCategory('groups')}
                className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  cheatCategory === 'groups'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-slate-200 dark:border-slate-800'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Grup & Asersi ({groupsList.length})</span>
              </button>
            </div>

            {/* Search Input */}
            <div className="relative min-w-[220px] flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={cheatSearch}
                onChange={(e) => setCheatSearch(e.target.value)}
                placeholder="Cari simbol, nama, atau logika..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg outline-none text-slate-800 dark:text-slate-200"
              />
            </div>
          </div>

          {/* Quick Tables View */}
          {cheatCategory === 'all' && !cheatSearch.trim() ? (
            <div className="space-y-6">
              {renderTableSection(
                'Karakter Khusus & Meta-karakter (Special Characters)',
                Hash,
                specialCharsList,
                'Mencocokkan jenis karakter, digit, kata, atau spasi'
              )}

              {renderTableSection(
                'Anchor Batas Posisi (Anchors & Boundaries)',
                Anchor,
                anchorsList,
                'Menentukan posisi kecocokan pada awal, akhir, atau perbatasan kata'
              )}

              {renderTableSection(
                'Kuantifier & Frekuensi (Quantifiers & Repetition)',
                Asterisk,
                quantifiersList,
                'Menentukan berapa kali karakter sebelumnya boleh berulang'
              )}

              {renderTableSection(
                'Grup Tangkapan & Asersi Lookaround',
                Eye,
                groupsList,
                'Menangkap kelompok nilai atau memeriksa syarat ke depan/belakang'
              )}
            </div>
          ) : (
            <div>
              {filteredCheatSheet.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-400 dark:text-slate-500">
                  Tidak ada simbol cheat sheet yang cocok dengan pencarian "{cheatSearch}".
                </div>
              ) : (
                renderTableSection(
                  cheatCategory === 'special_characters'
                    ? 'Tabel Karakter Khusus (Special Characters)'
                    : cheatCategory === 'anchors'
                    ? 'Tabel Anchor Batas Posisi (Anchors)'
                    : cheatCategory === 'quantifiers'
                    ? 'Tabel Kuantifier & Frekuensi (Quantifiers)'
                    : cheatCategory === 'groups'
                    ? 'Tabel Grup & Asersi Lookaround'
                    : `Hasil Pencarian (${filteredCheatSheet.length})`,
                  cheatCategory === 'anchors'
                    ? Anchor
                    : cheatCategory === 'quantifiers'
                    ? Asterisk
                    : cheatCategory === 'groups'
                    ? Eye
                    : Hash,
                  filteredCheatSheet,
                  'Klik pada contoh pola untuk mengujinya secara instan'
                )
              )}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 2: INTERACTIVE LESSONS & CHALLENGES */}
      {activeSubTab === 'lessons' && (
        <div className="space-y-4">
          {/* Lessons Progress Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {TUTORIAL_LESSONS.map((l, idx) => {
              const isCurrent = currentLessonIdx === idx;
              const isDone = completedLessons.includes(l.id);
              return (
                <button
                  key={l.id}
                  onClick={() => handleLessonChange(idx)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    isCurrent
                      ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                      : isDone
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {isDone && <CheckCircle2 className="w-3 h-3 text-emerald-500" />}
                  <span>
                    {idx + 1}. {l.category}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Lesson Box */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-5 bg-slate-50/50 dark:bg-slate-950/40 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider block mb-1">
                  {lesson.category} · Tantangan {currentLessonIdx + 1} dari {TUTORIAL_LESSONS.length}
                </span>
                <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {lesson.title}
                </h4>
              </div>

              {completedLessons.includes(lesson.id) && (
                <div className="flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-md border border-emerald-200 dark:border-emerald-800">
                  <Award className="w-3.5 h-3.5" />
                  <span>Selesai</span>
                </div>
              )}
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {lesson.explanation}
            </p>

            {/* Target Objective */}
            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-200 block mb-1">
                🎯 Target Misi:
              </span>
              <p className="text-slate-600 dark:text-slate-400">{lesson.targetExplanation}</p>
            </div>

            {/* Sample Text to match */}
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                Teks Sasaran:
              </label>
              <div className="p-3 font-mono text-xs bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 leading-relaxed">
                {lesson.sampleText}
              </div>
            </div>

            {/* Interactive Regex Input */}
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">
                Ketikkan Pola Regex Anda:
              </label>
              <div className="flex items-center border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 px-3 py-2 focus-within:ring-2 focus-within:ring-indigo-500/30">
                <span className="font-mono text-slate-400 text-sm mr-1">/</span>
                <input
                  type="text"
                  value={userPattern}
                  onChange={(e) => setUserPattern(e.target.value)}
                  placeholder="Ketik regex di sini..."
                  className="flex-1 font-mono text-sm bg-transparent outline-none text-slate-900 dark:text-slate-100"
                  spellCheck={false}
                />
                <span className="font-mono text-slate-400 text-sm ml-1 mr-2">/</span>
                <input
                  type="text"
                  value={userFlags}
                  onChange={(e) => setUserFlags(e.target.value)}
                  placeholder="flags"
                  className="w-12 font-mono text-xs text-indigo-600 dark:text-indigo-400 font-semibold bg-transparent outline-none"
                />
              </div>
            </div>

            {/* Evaluation Feedback */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                {evaluation.isSuccess ? (
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Luar Biasa! Semua target kecocokan berhasil ditemukan.</span>
                  </div>
                ) : (
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Ditemukan:{' '}
                    <span className="font-mono font-semibold">
                      {evaluation.matches.length} kecocokan
                    </span>
                    {evaluation.matches.length > 0 && ` (${evaluation.matches.join(', ')})`}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowSolution(!showSolution)}
                  className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{showSolution ? 'Sembunyikan Petunjuk' : 'Bantuan & Kunci Jawaban'}</span>
                </button>

                {evaluation.isSuccess ? (
                  <button
                    onClick={handleCompleteCurrent}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors shadow-xs"
                  >
                    <span>Lanjut ke Tantangan Berikutnya</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      if (currentLessonIdx < TUTORIAL_LESSONS.length - 1) {
                        handleLessonChange(currentLessonIdx + 1);
                      }
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition-colors"
                  >
                    <span>Lewati</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Revealed Hint / Solution */}
            {showSolution && (
              <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/60 rounded-lg text-xs space-y-1.5">
                <div className="font-semibold text-indigo-900 dark:text-indigo-200">
                  💡 Petunjuk: {lesson.hint}
                </div>
                <div className="text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <span>Solusi:</span>
                  <code className="font-mono font-bold text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-900 px-2 py-0.5 rounded border border-indigo-200 dark:border-indigo-800">
                    /{lesson.solutionPattern}/{lesson.solutionFlags}
                  </code>
                  <button
                    onClick={() => {
                      setUserPattern(lesson.solutionPattern);
                      setUserFlags(lesson.solutionFlags);
                    }}
                    className="text-[11px] text-indigo-600 dark:text-indigo-400 underline font-medium"
                  >
                    Gunakan Solusi Ini
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

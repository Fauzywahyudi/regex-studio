import React, { useState, useMemo } from 'react';
import {
  FileText,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
  RefreshCw,
  Copy,
  Check,
  ChevronDown,
  ChevronRight,
  ListFilter,
  ArrowRightLeft,
  Sparkles,
} from 'lucide-react';
import { TestCase } from '../types/regex';

interface SampleDataTesterProps {
  sampleText: string;
  setSampleText: (t: string) => void;
  matches: Array<{
    fullMatch: string;
    index: number;
    length: number;
    groups: Array<{ index: number; name?: string; value: string; start: number; end: number }>;
  }>;
  isValid: boolean;
  pattern: string;
  flags: string;
}

const DEFAULT_TEST_CASES: TestCase[] = [
  { id: '1', label: 'Kasus Positif Standar', input: 'user.example@domain.com', expectedMatch: true },
  { id: '2', label: 'Kasus dengan Subdomain', input: 'admin@corp.sub.co.id', expectedMatch: true },
  { id: '3', label: 'Kasus Negatif (Tanpa @)', input: 'invalid-email-format.com', expectedMatch: false },
  { id: '4', label: 'Kasus Negatif (Karakter Ilegal)', input: 'user name@bad.com', expectedMatch: false },
];

export const SampleDataTester: React.FC<SampleDataTesterProps> = ({
  sampleText,
  setSampleText,
  matches,
  isValid,
  pattern,
  flags,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'editor' | 'testcases' | 'replace'>('editor');
  const [testCases, setTestCases] = useState<TestCase[]>(DEFAULT_TEST_CASES);
  const [newCaseInput, setNewCaseInput] = useState('');
  const [newCaseExpected, setNewCaseExpected] = useState(true);
  const [newCaseLabel, setNewCaseLabel] = useState('');

  // Replace sub-feature
  const [replacementPattern, setReplacementPattern] = useState('[$1]');
  const [copiedReplace, setCopiedReplace] = useState(false);

  // Expanded match groups toggle
  const [expandedMatch, setExpandedMatch] = useState<number | null>(0);

  // Render highlighted text with match spans
  const highlightedNodes = useMemo(() => {
    if (!sampleText) return null;
    if (!isValid || !pattern || matches.length === 0) {
      return <span>{sampleText}</span>;
    }

    const elements: React.ReactNode[] = [];
    let lastIndex = 0;

    matches.forEach((m, matchIdx) => {
      // Unmatched segment before this match
      if (m.index > lastIndex) {
        elements.push(
          <span key={`text-${lastIndex}`}>{sampleText.substring(lastIndex, m.index)}</span>
        );
      }

      // Matched segment
      const colorClasses = [
        'bg-indigo-500/25 text-indigo-900 dark:text-indigo-200 border-b-2 border-indigo-500',
        'bg-emerald-500/25 text-emerald-900 dark:text-emerald-200 border-b-2 border-emerald-500',
        'bg-purple-500/25 text-purple-900 dark:text-purple-200 border-b-2 border-purple-500',
        'bg-amber-500/25 text-amber-900 dark:text-amber-200 border-b-2 border-amber-500',
        'bg-cyan-500/25 text-cyan-900 dark:text-cyan-200 border-b-2 border-cyan-500',
      ];
      const matchColor = colorClasses[matchIdx % colorClasses.length];

      elements.push(
        <mark
          key={`match-${matchIdx}-${m.index}`}
          className={`px-1 py-0.5 rounded-sm font-mono font-medium ${matchColor}`}
          title={`Match #${matchIdx + 1} (${m.length} karakter di posisi ${m.index})`}
        >
          {m.fullMatch}
        </mark>
      );

      lastIndex = m.index + m.length;
    });

    if (lastIndex < sampleText.length) {
      elements.push(
        <span key={`text-end`}>{sampleText.substring(lastIndex)}</span>
      );
    }

    return elements;
  }, [sampleText, matches, isValid, pattern]);

  // Evaluate test cases
  const evaluatedTestCases = useMemo(() => {
    if (!isValid || !pattern) {
      return testCases.map((tc) => ({ ...tc, actualMatch: false, passed: false }));
    }

    try {
      const reg = new RegExp(pattern, flags);
      return testCases.map((tc) => {
        const isMatch = reg.test(tc.input);
        const passed = isMatch === tc.expectedMatch;
        return {
          ...tc,
          actualMatch: isMatch,
          passed,
        };
      });
    } catch {
      return testCases.map((tc) => ({ ...tc, actualMatch: false, passed: false }));
    }
  }, [testCases, pattern, flags, isValid]);

  const passedCount = evaluatedTestCases.filter((tc) => tc.passed).length;

  const handleAddTestCase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCaseInput.trim()) return;

    setTestCases([
      ...testCases,
      {
        id: `tc-${Date.now()}`,
        label: newCaseLabel.trim() || `Kasus #${testCases.length + 1}`,
        input: newCaseInput,
        expectedMatch: newCaseExpected,
      },
    ]);

    setNewCaseInput('');
    setNewCaseLabel('');
  };

  const handleDeleteTestCase = (id: string) => {
    setTestCases(testCases.filter((tc) => tc.id !== id));
  };

  // Replacement preview calculation
  const replacementResult = useMemo(() => {
    if (!isValid || !pattern) return sampleText;
    try {
      const reg = new RegExp(pattern, flags);
      return sampleText.replace(reg, replacementPattern);
    } catch {
      return sampleText;
    }
  }, [sampleText, pattern, flags, replacementPattern, isValid]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs transition-colors">
      {/* Sub Tabs Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setActiveSubTab('editor')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              activeSubTab === 'editor'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Teks Sampel & Sorotan</span>
          </button>

          <button
            onClick={() => setActiveSubTab('testcases')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              activeSubTab === 'testcases'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <ListFilter className="w-3.5 h-3.5" />
            <span>Matriks Kasus Uji ({passedCount}/{testCases.length} Lulus)</span>
          </button>

          <button
            onClick={() => setActiveSubTab('replace')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              activeSubTab === 'replace'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>Ganti String (Replace)</span>
          </button>
        </div>

        {activeSubTab === 'editor' && (
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            {matches.length} kecocokan
          </div>
        )}
      </div>

      {/* Mode 1: Text Area & Highlighting */}
      {activeSubTab === 'editor' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
          {/* Left: Input Textarea and Overlay */}
          <div className="lg:col-span-8 p-4">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Data Sampel Pengujian (Ketik atau Tempel teks di sini):
              </label>
              <button
                onClick={() => setSampleText('')}
                className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                Bersihkan
              </button>
            </div>

            <div className="relative font-mono text-sm border border-slate-200 dark:border-slate-800 rounded-lg min-h-[220px] max-h-[360px] overflow-auto bg-slate-50 dark:bg-slate-950 p-3">
              <textarea
                value={sampleText}
                onChange={(e) => setSampleText(e.target.value)}
                placeholder="Masukkan sampel data teks multi-baris untuk menguji regex secara langsung..."
                className="w-full h-full min-h-[200px] bg-transparent outline-none resize-none font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 leading-relaxed"
                spellCheck={false}
              />
            </div>

            {/* Live Highlight Preview */}
            <div className="mt-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Pratinjau Hasil Sorotan Real-Time:
              </div>
              <div className="p-3 font-mono text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 min-h-[90px] max-h-[200px] overflow-auto whitespace-pre-wrap break-all leading-relaxed">
                {highlightedNodes || (
                  <span className="text-slate-400 italic">Tidak ada data sampel.</span>
                )}
              </div>
            </div>
          </div>

          {/* Right: Matches & Capture Groups Inspector */}
          <div className="lg:col-span-4 p-4 bg-slate-50/50 dark:bg-slate-950/40">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Inspektur Kecocokan
              </span>
              <span className="text-xs font-mono font-medium text-indigo-600 dark:text-indigo-400">
                {matches.length} Total
              </span>
            </div>

            {matches.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">
                Belum ada kecocokan yang ditemukan pada data sampel.
              </div>
            ) : (
              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                {matches.map((m, idx) => {
                  const isExpanded = expandedMatch === idx;
                  return (
                    <div
                      key={`match-card-${idx}`}
                      className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden text-xs"
                    >
                      <button
                        onClick={() => setExpandedMatch(isExpanded ? null : idx)}
                        className="w-full flex items-center justify-between p-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <div className="flex items-center gap-2 overflow-hidden">
                          {isExpanded ? (
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            #{idx + 1}
                          </span>
                          <span className="font-mono text-indigo-600 dark:text-indigo-400 truncate max-w-[140px]">
                            "{m.fullMatch}"
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400 shrink-0">
                          Pos: {m.index} ({m.length} ch)
                        </span>
                      </button>

                      {isExpanded && (
                        <div className="p-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-1.5 font-mono text-[11px]">
                          <div className="text-slate-600 dark:text-slate-400">
                            <span className="font-semibold text-slate-500">Group 0: </span>
                            <span className="text-slate-900 dark:text-slate-200 font-medium">"{m.fullMatch}"</span>
                          </div>

                          {m.groups.length > 0 ? (
                            m.groups.map((g) => (
                              <div key={`g-${g.index}`} className="flex items-center justify-between pl-2 border-l-2 border-indigo-400/50">
                                <div>
                                  <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                                    {g.name ? `$${g.index} (<${g.name}>)` : `Group $${g.index}`}:
                                  </span>{' '}
                                  <span className="text-slate-900 dark:text-slate-200">
                                    {g.value ? `"${g.value}"` : '<kosong>'}
                                  </span>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="text-slate-400 italic text-[10px]">
                              Tidak ada grup tangkapan (tambahkan kurung "(...)" untuk menangkap).
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mode 2: Test Cases Matrix */}
      {activeSubTab === 'testcases' && (
        <div className="p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Matriks Kasus Uji Regresi
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Validasi pola Anda terhadap serangkaian skenario positif dan negatif sekaligus untuk mencegah regresi logika.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold ${
                  passedCount === testCases.length
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                    : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                }`}
              >
                {passedCount === testCases.length ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-amber-600" />
                )}
                <span>
                  {passedCount}/{testCases.length} Lulus ({testCases.length > 0 ? Math.round((passedCount / testCases.length) * 100) : 0}%)
                </span>
              </span>
            </div>
          </div>

          {/* Test Case Table */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Nama Skenario</th>
                  <th className="py-2.5 px-3 font-semibold">Input Teks</th>
                  <th className="py-2.5 px-3 font-semibold">Ekspektasi</th>
                  <th className="py-2.5 px-3 font-semibold">Hasil Aktual</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {evaluatedTestCases.map((tc) => (
                  <tr key={tc.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-2 px-3 font-medium text-slate-800 dark:text-slate-200">
                      {tc.label}
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-700 dark:text-slate-300">
                      "{tc.input}"
                    </td>
                    <td className="py-2 px-3">
                      <span className={`text-[11px] font-medium ${tc.expectedMatch ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>
                        {tc.expectedMatch ? 'Harus Cocok' : 'Harus Gagal'}
                      </span>
                    </td>
                    <td className="py-2 px-3">
                      <span className={`text-[11px] font-mono ${tc.actualMatch ? 'text-indigo-600 dark:text-indigo-400 font-semibold' : 'text-slate-400'}`}>
                        {tc.actualMatch ? 'Cocok' : 'Tidak Cocok'}
                      </span>
                    </td>
                    <td className="py-2 px-3">
                      {tc.passed ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Lulus
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                          <XCircle className="w-3.5 h-3.5" /> Gagal
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-right">
                      <button
                        onClick={() => handleDeleteTestCase(tc.id)}
                        className="text-slate-400 hover:text-rose-500 p-1 transition-colors"
                        title="Hapus Kasus Uji"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add New Test Case Form */}
          <form onSubmit={handleAddTestCase} className="flex flex-wrap items-center gap-2 p-3 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg">
            <input
              type="text"
              value={newCaseLabel}
              onChange={(e) => setNewCaseLabel(e.target.value)}
              placeholder="Label Skenario (misal: Email yahoo valid)"
              className="px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md outline-none text-slate-800 dark:text-slate-200 min-w-[180px]"
            />
            <input
              type="text"
              value={newCaseInput}
              onChange={(e) => setNewCaseInput(e.target.value)}
              placeholder="Nilai Input Uji (misal: user@yahoo.co.id)"
              className="flex-1 px-3 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md outline-none text-slate-800 dark:text-slate-200 min-w-[200px]"
              required
            />
            <select
              value={newCaseExpected ? 'true' : 'false'}
              onChange={(e) => setNewCaseExpected(e.target.value === 'true')}
              className="px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-200 outline-none"
            >
              <option value="true">Ekspektasi: Harus Cocok</option>
              <option value="false">Ekspektasi: Harus Gagal</option>
            </select>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Kasus Uji</span>
            </button>
          </form>
        </div>
      )}

      {/* Mode 3: Replace / Substitution Preview */}
      {activeSubTab === 'replace' && (
        <div className="p-4 space-y-4">
          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Penggantian & Substitusi String (Regex Replace)
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Gunakan token grup seperti <code className="font-mono text-indigo-500">$1</code>, <code className="font-mono text-indigo-500">$2</code>, atau <code className="font-mono text-indigo-500">$&</code> (seluruh teks cocok) untuk memformat ulang teks secara otomatis.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[260px]">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Pola Pengganti (Replacement String):
              </label>
              <input
                type="text"
                value={replacementPattern}
                onChange={(e) => setReplacementPattern(e.target.value)}
                placeholder="Contoh: [$1] atau <b>$&</b> atau +62$1"
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md outline-none text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="flex items-center gap-1 self-end pb-1 text-xs text-slate-400">
              <span className="font-mono">Variabel: $1, $2, $& (semua), $` (sebelum), $' (sesudah)</span>
            </div>
          </div>

          {/* Replacement Comparison Preview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-3 bg-slate-50/50 dark:bg-slate-950/40">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 block mb-1.5">
                Teks Asli
              </span>
              <div className="font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap max-h-[180px] overflow-auto">
                {sampleText}
              </div>
            </div>

            <div className="border border-indigo-200 dark:border-indigo-900/60 rounded-lg p-3 bg-indigo-50/30 dark:bg-indigo-950/20">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Hasil Setelah Penggantian
                </span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(replacementResult);
                    setCopiedReplace(true);
                    setTimeout(() => setCopiedReplace(false), 2000);
                  }}
                  className="flex items-center gap-1 text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  {copiedReplace ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedReplace ? 'Tersalin' : 'Salin Hasil'}</span>
                </button>
              </div>
              <div className="font-mono text-xs text-indigo-950 dark:text-indigo-200 whitespace-pre-wrap max-h-[180px] overflow-auto">
                {replacementResult}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useMemo } from 'react';
import { parseRegexExplanation } from '../utils/regexParser';
import { TokenExplanation } from '../types/regex';
import { Layers, Anchor, Hash, Asterisk, HelpCircle, Eye, ArrowRight, ShieldCheck } from 'lucide-react';

interface PatternExplainerProps {
  pattern: string;
  flags: string;
}

const CATEGORY_CONFIG: Record<string, { label: string; bg: string; text: string; icon: any }> = {
  anchor: {
    label: 'Anchor (Posisi)',
    bg: 'bg-amber-500/10 border-amber-500/30',
    text: 'text-amber-600 dark:text-amber-400',
    icon: Anchor,
  },
  class: {
    label: 'Kelas Karakter',
    bg: 'bg-emerald-500/10 border-emerald-500/30',
    text: 'text-emerald-600 dark:text-emerald-400',
    icon: Hash,
  },
  quantifier: {
    label: 'Kuantifier (Frekuensi)',
    bg: 'bg-indigo-500/10 border-indigo-500/30',
    text: 'text-indigo-600 dark:text-indigo-400',
    icon: Asterisk,
  },
  group: {
    label: 'Grup Tangkapan',
    bg: 'bg-purple-500/10 border-purple-500/30',
    text: 'text-purple-600 dark:text-purple-400',
    icon: Eye,
  },
  lookaround: {
    label: 'Lookaround Assertion',
    bg: 'bg-cyan-500/10 border-cyan-500/30',
    text: 'text-cyan-600 dark:text-cyan-400',
    icon: ShieldCheck,
  },
  escape: {
    label: 'Karakter Escape',
    bg: 'bg-blue-500/10 border-blue-500/30',
    text: 'text-blue-600 dark:text-blue-400',
    icon: HelpCircle,
  },
  character: {
    label: 'Karakter Literal',
    bg: 'bg-slate-500/10 border-slate-500/30',
    text: 'text-slate-600 dark:text-slate-400',
    icon: ArrowRight,
  },
  modifier: {
    label: 'Pengubah / Flag',
    bg: 'bg-rose-500/10 border-rose-500/30',
    text: 'text-rose-600 dark:text-rose-400',
    icon: Layers,
  },
};

export const PatternExplainer: React.FC<PatternExplainerProps> = ({ pattern, flags }) => {
  const [hoveredTokenId, setHoveredTokenId] = React.useState<string | null>(null);

  const tokens = useMemo(() => {
    return parseRegexExplanation(pattern, flags);
  }, [pattern, flags]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Penjelasan Rinci Struktur & Logika Pola</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Setiap komponen ekspresi reguler dipecah menjadi unit logika individual agar mudah dipelajari dan dipahami.
          </p>
        </div>

        <div className="text-xs font-mono px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-700 dark:text-slate-300">
          /{pattern || '...'}/{flags || ''}
        </div>
      </div>

      {tokens.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-400 dark:text-slate-500">
          Masukkan pola ekspresi reguler pada editor di atas untuk melihat rincian penjelasan logika setiap token.
        </div>
      ) : (
        <div className="space-y-3">
          {/* Visual Token Strip */}
          <div className="flex flex-wrap items-center gap-1.5 p-3 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800/80 overflow-x-auto">
            <span className="text-slate-400 font-mono text-sm select-none">/</span>
            {tokens.map((tok) => {
              const cfg = CATEGORY_CONFIG[tok.category] || CATEGORY_CONFIG.character;
              const isHovered = hoveredTokenId === tok.id;
              return (
                <button
                  key={tok.id}
                  onMouseEnter={() => setHoveredTokenId(tok.id)}
                  onMouseLeave={() => setHoveredTokenId(null)}
                  className={`px-2 py-1 font-mono text-xs font-semibold rounded-md transition-all border ${
                    cfg.bg
                  } ${cfg.text} ${
                    isHovered ? 'ring-2 ring-indigo-500 scale-105 shadow-xs' : 'opacity-90 hover:opacity-100'
                  }`}
                  title={tok.label}
                >
                  {tok.token}
                </button>
              );
            })}
            <span className="text-slate-400 font-mono text-sm select-none">/{flags}</span>
          </div>

          {/* Cards Breakdown List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            {tokens.map((tok, idx) => {
              const cfg = CATEGORY_CONFIG[tok.category] || CATEGORY_CONFIG.character;
              const IconComp = cfg.icon;
              const isHovered = hoveredTokenId === tok.id;

              return (
                <div
                  key={tok.id}
                  onMouseEnter={() => setHoveredTokenId(tok.id)}
                  onMouseLeave={() => setHoveredTokenId(null)}
                  className={`p-3.5 rounded-lg border transition-all ${
                    isHovered
                      ? 'border-indigo-400 dark:border-indigo-600 bg-indigo-50/20 dark:bg-indigo-950/20 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-md ${cfg.bg} ${cfg.text}`}>
                        <IconComp className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          {tok.label}
                        </div>
                        <div className="text-[10px] text-slate-400 font-medium">
                          {cfg.label}
                        </div>
                      </div>
                    </div>

                    <div className="px-2 py-0.5 rounded font-mono text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                      {tok.token}
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-1.5">
                    {tok.description}
                  </p>

                  <p className="text-[11px] text-slate-500 dark:text-slate-500 italic">
                    💡 {tok.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

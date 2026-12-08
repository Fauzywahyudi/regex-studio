import React, { useState, useMemo } from 'react';
import {
  Library,
  Star,
  Search,
  Plus,
  Play,
  Trash2,
  Download,
  Upload,
  Tag,
  Copy,
  Check,
  FolderHeart,
} from 'lucide-react';
import { LibraryPattern } from '../types/regex';

interface RegexLibraryProps {
  patterns: LibraryPattern[];
  onSelectPattern: (pattern: LibraryPattern) => void;
  onSaveCurrentRegex: () => void;
  onDeleteCustomPattern: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onImportLibrary: (imported: LibraryPattern[]) => void;
}

export const RegexLibrary: React.FC<RegexLibraryProps> = ({
  patterns,
  onSelectPattern,
  onSaveCurrentRegex,
  onDeleteCustomPattern,
  onToggleFavorite,
  onImportLibrary,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categories = [
    { key: 'all', label: 'Semua Pola' },
    { key: 'favorites', label: 'Favorit' },
    { key: 'custom', label: 'Pribadi Saya' },
    { key: 'id-identity', label: 'Identitas RI' },
    { key: 'finance', label: 'Finansial & Pajak' },
    { key: 'web', label: 'Web & Jaringan' },
    { key: 'auth', label: 'Keamanan & Auth' },
    { key: 'datetime', label: 'Tanggal & Waktu' },
  ];

  const filteredPatterns = useMemo(() => {
    return patterns.filter((p) => {
      // Category filter
      if (activeCategory === 'favorites' && !p.isFavorite) return false;
      if (activeCategory === 'custom' && p.isBuiltIn) return false;
      if (activeCategory !== 'all' && activeCategory !== 'favorites' && activeCategory !== 'custom') {
        if (p.category !== activeCategory) return false;
      }

      // Search query filter
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const matchTitle = p.title.toLowerCase().includes(q);
      const matchDesc = p.description.toLowerCase().includes(q);
      const matchPattern = p.pattern.toLowerCase().includes(q);
      const matchTags = p.tags.some((t) => t.toLowerCase().includes(q));

      return matchTitle || matchDesc || matchPattern || matchTags;
    });
  }, [patterns, activeCategory, searchQuery]);

  const handleExportLibraryJson = () => {
    const customOnly = patterns.filter((p) => !p.isBuiltIn);
    const dataStr = JSON.stringify(customOnly.length > 0 ? customOnly : patterns, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pustaka-regex-pribadi.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed)) {
          onImportLibrary(parsed);
        }
      } catch {
        alert('Format file JSON pustaka tidak valid.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCopyPattern = (p: LibraryPattern) => {
    navigator.clipboard.writeText(`/${p.pattern}/${p.flags}`);
    setCopiedId(p.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs transition-colors space-y-4">
      {/* Header and Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Library className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Pustaka Pola Regex Kurasi & Koleksi Pribadi</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Pilih pola regex yang telah teruji atau simpan ekspresi Anda ke dalam koleksi pribadi lokal.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onSaveCurrentRegex}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors whitespace-nowrap shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Simpan Pola Aktif</span>
          </button>

          <button
            onClick={handleExportLibraryJson}
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
            title="Ekspor Pustaka ke File JSON"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Cadangkan</span>
          </button>

          <label className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Pulihkan</span>
            <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        {/* Categories Tab buttons */}
        <div className="flex flex-wrap items-center gap-1">
          {categories.map((cat) => (
            <button
              key={cat.key}
              onClick={() => setActiveCategory(cat.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                activeCategory === cat.key
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Search input */}
        <div className="relative min-w-[240px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari pola, kata kunci, tag..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg outline-none text-slate-800 dark:text-slate-200 focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Pattern Cards Grid */}
      {filteredPatterns.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-400 dark:text-slate-500">
          Tidak ada pola yang cocok dengan kriteria pencarian "{searchQuery}".
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
          {filteredPatterns.map((item) => (
            <div
              key={item.id}
              className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-900/60 hover:border-indigo-400/70 dark:hover:border-indigo-600 transition-all flex flex-col justify-between"
            >
              <div>
                {/* Card Top: Title & Favorite Star */}
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug">
                    {item.title}
                  </h4>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => onToggleFavorite(item.id)}
                      className={`p-1 rounded transition-colors ${
                        item.isFavorite
                          ? 'text-amber-500 hover:text-amber-600'
                          : 'text-slate-300 dark:text-slate-600 hover:text-amber-500'
                      }`}
                      title={item.isFavorite ? 'Hapus dari Favorit' : 'Tandai Favorit'}
                    >
                      <Star className="w-3.5 h-3.5 fill-current" />
                    </button>
                    {!item.isBuiltIn && (
                      <button
                        onClick={() => onDeleteCustomPattern(item.id)}
                        className="p-1 text-slate-400 hover:text-rose-500 rounded transition-colors"
                        title="Hapus Pola Kustom"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Description */}
                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mb-3 leading-relaxed">
                  {item.description}
                </p>

                {/* Pattern Code Preview */}
                <div className="p-2 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800/80 mb-3 font-mono text-xs text-indigo-600 dark:text-indigo-400 overflow-x-auto truncate">
                  /{item.pattern}/{item.flags}
                </div>
              </div>

              {/* Card Footer: Tags & Action buttons */}
              <div>
                <div className="flex flex-wrap items-center gap-1 mb-3">
                  {item.tags.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded"
                    >
                      #{tag}
                    </span>
                  ))}
                  {!item.isBuiltIn && (
                    <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold">
                      · Pribadi
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                  <button
                    onClick={() => onSelectPattern(item)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition-colors shadow-xs"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Muat ke Editor</span>
                  </button>

                  <button
                    onClick={() => handleCopyPattern(item)}
                    className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors"
                    title="Salin Pola"
                  >
                    {copiedId === item.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

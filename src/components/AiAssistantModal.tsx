import React, { useState } from 'react';
import { X, Sparkles, Send, CheckCircle2, ArrowRight } from 'lucide-react';

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyRegex: (pattern: string, flags: string, sampleData: string) => void;
}

const PRESET_QUERIES = [
  {
    title: 'Validasi Plat Nomor Polisi RI',
    query: 'Buatkan regex untuk nomor plat kendaraan Indonesia, seperti B 1234 ABC atau D 888 ZZ.',
    pattern: '^[A-Z]{1,2}\\s[1-9][0-9]{0,3}\\s[A-Z]{1,3}$',
    flags: 'gm',
    sample: 'B 1234 ABC\nD 888 ZZ\nDK 9999 XYZ',
    explanation: 'Mencocokkan 1-2 huruf kode wilayah (A-Z), spasi, 1-4 angka nomor registrasi (tidak diawali 0), spasi, dan 1-3 huruf seri akhir.',
  },
  {
    title: 'Nomor Rekening Bank BCA 10 Digit',
    query: 'Regex untuk nomor rekening bank BCA 10 digit angka tanpa spasi.',
    pattern: '^[0-9]{10}$',
    flags: 'gm',
    sample: '1234567890 (Valid)\n0987654321 (Valid)\n12345 (Tidak valid)',
    explanation: 'Mencocokkan tepat 10 digit angka numerik murni dari awal hingga akhir string.',
  },
  {
    title: 'Format Rupiah dengan Koma Sen Opsional',
    query: 'Regex untuk format mata uang Rupiah Indonesia seperti Rp 150.000 atau Rp 2.500.000,00',
    pattern: '^Rp\\s?[0-9]{1,3}(\\.[0-9]{3})*(,[0-9]{2})?$',
    flags: 'gm',
    sample: 'Rp 150.000\nRp 2.500.000,00\nRp50.000',
    explanation: 'Mencocokkan simbol Rp, spasi opsional, 1-3 digit pertama, diikuti grup kelipatan titik ribuan, dan koma sen desimal opsional.',
  },
  {
    title: 'Ekstraksi Username dari Mention Twitter/IG',
    query: 'Regex untuk mengekstrak semua @username dari sebuah kalimat.',
    pattern: '@([a-zA-Z0-9_]{1,30})',
    flags: 'g',
    sample: 'Halo @budi_santoso dan @developer2026, silakan cek pesan dari @admin!',
    explanation: 'Mencocokkan simbol @ dan menangkap grup nama pengguna yang terdiri dari huruf, angka, atau garis bawah hingga 30 karakter.',
  },
];

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  isOpen,
  onClose,
  onApplyRegex,
}) => {
  const [promptInput, setPromptInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<{
    pattern: string;
    flags: string;
    sample: string;
    explanation: string;
  } | null>(null);

  if (!isOpen) return null;

  const handleGenerate = async (queryText?: string) => {
    const q = (queryText || promptInput).trim();
    if (!q) return;

    setIsLoading(true);

    // Check if matching preset query
    const matchedPreset = PRESET_QUERIES.find((item) =>
      q.toLowerCase().includes(item.title.toLowerCase()) ||
      item.query.toLowerCase().includes(q.toLowerCase())
    );

    try {
      // Try calling server-side API if available
      const res = await fetch('/api/ai-regex', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: q }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.pattern) {
          setResult({
            pattern: data.pattern,
            flags: data.flags || 'gm',
            sample: data.sampleData || 'sample text',
            explanation: data.explanation || 'Pola dibuat oleh asisten cerdas.',
          });
          setIsLoading(false);
          return;
        }
      }
    } catch {
      // Ignore network error and proceed with local heuristic fallback
    }

    // Heuristic client fallback
    if (matchedPreset) {
      setResult({
        pattern: matchedPreset.pattern,
        flags: matchedPreset.flags,
        sample: matchedPreset.sample,
        explanation: matchedPreset.explanation,
      });
    } else if (q.toLowerCase().includes('email') || q.toLowerCase().includes('surel')) {
      setResult({
        pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
        flags: 'gm',
        sample: 'user@example.com\nadmin.dev@corp.co.id\ninvalid-email@',
        explanation: 'Validasi alamat email RFC-compliant dengan username, domain, dan TLD minimal 2 karakter.',
      });
    } else if (q.toLowerCase().includes('nik') || q.toLowerCase().includes('ktp')) {
      setResult({
        pattern: '^[1-9][0-9]{15}$',
        flags: 'gm',
        sample: '3201012304950001 (Valid)\n0201012304950001 (Tidak valid)',
        explanation: '16 digit angka NIK KTP Indonesia, tidak diawali angka 0.',
      });
    } else if (q.toLowerCase().includes('hp') || q.toLowerCase().includes('telepon') || q.toLowerCase().includes('phone')) {
      setResult({
        pattern: '^(\\+62|62|0)8[1-9][0-9]{6,10}$',
        flags: 'gm',
        sample: '081234567890\n+6285712345678\n6287898765432',
        explanation: 'Nomor ponsel Indonesia dengan awalan 08, 628, atau +628 dan panjang digit 10-13.',
      });
    } else {
      setResult({
        pattern: `^[a-zA-Z0-9_-]{3,20}$`,
        flags: 'gm',
        sample: 'user_123\nalpha-beta\ninvalid spaces',
        explanation: `Pola alfanumerik dasar dengan panjang 3 sampai 20 karakter untuk kebutuhan validasi: "${q}".`,
      });
    }

    setIsLoading(false);
  };

  const handleApply = () => {
    if (result) {
      onApplyRegex(result.pattern, result.flags, result.sample);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-lg">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Asisten AI Pembuat Regex
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Deskripsikan kebutuhan Anda dalam bahasa Indonesia atau Inggris untuk membuat pola regex instan.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {/* Preset Prompts */}
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-2">
              Contoh Kueri Cepat:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_QUERIES.map((item) => (
                <button
                  key={item.title}
                  onClick={() => {
                    setPromptInput(item.query);
                    handleGenerate(item.query);
                  }}
                  className="px-2.5 py-1 text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:text-indigo-600 dark:hover:text-indigo-400 text-slate-700 dark:text-slate-300 rounded-md transition-colors text-left"
                >
                  {item.title}
                </button>
              ))}
            </div>
          </div>

          {/* Prompt input */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                placeholder="Misal: Buat regex untuk validasi nomor rekening BCA 10 digit..."
                className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg outline-none text-slate-900 dark:text-slate-100 focus:border-indigo-500"
              />
              <button
                onClick={() => handleGenerate()}
                disabled={isLoading || !promptInput.trim()}
                className="flex items-center gap-1 px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:opacity-50 shadow-xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isLoading ? 'Membuat...' : 'Kirim'}</span>
              </button>
            </div>
          </div>

          {/* Generated Result Box */}
          {result && (
            <div className="border border-indigo-200 dark:border-indigo-900/60 rounded-xl p-4 bg-indigo-50/20 dark:bg-indigo-950/20 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Rekomendasi Pola:</span>
                </span>
                <span className="font-mono text-xs text-indigo-600 dark:text-indigo-400 font-semibold">
                  /{result.pattern}/{result.flags}
                </span>
              </div>

              <div className="p-3 bg-white dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-900 dark:text-slate-100 overflow-x-auto">
                /{result.pattern}/{result.flags}
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {result.explanation}
              </p>

              <div>
                <span className="text-[11px] font-semibold text-slate-500 block mb-1">
                  Sampel Data Uji:
                </span>
                <div className="p-2 bg-slate-100 dark:bg-slate-900 rounded font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap max-h-[80px] overflow-auto">
                  {result.sample}
                </div>
              </div>

              <button
                onClick={handleApply}
                className="w-full flex items-center justify-center gap-2 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors shadow-xs"
              >
                <span>Terapkan ke Editor Regex</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

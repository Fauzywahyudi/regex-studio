import { TokenExplanation } from '../types/regex';

export function parseRegexExplanation(pattern: string, flags: string): TokenExplanation[] {
  const tokens: TokenExplanation[] = [];
  if (!pattern) return tokens;

  let i = 0;
  const len = pattern.length;

  while (i < len) {
    const ch = pattern[i];
    const startIndex = i;

    // Escaped character sequences
    if (ch === '\\' && i + 1 < len) {
      const next = pattern[i + 1];
      const token = pattern.slice(i, i + 2);
      i += 2;

      switch (next) {
        case 'd':
          tokens.push({
            id: `tok-${startIndex}`,
            token,
            label: 'Digit Tunggal (0-9)',
            category: 'class',
            description: 'Mencocokkan sembarang angka satu digit dari 0 sampai 9.',
            detail: 'Setara dengan rentang karakter [0-9].',
            startIndex,
            endIndex: i,
          });
          break;
        case 'D':
          tokens.push({
            id: `tok-${startIndex}`,
            token,
            label: 'Bukan Digit (Non-Digit)',
            category: 'class',
            description: 'Mencocokkan sembarang karakter selain angka.',
            detail: 'Setara dengan rentang karakter [^0-9].',
            startIndex,
            endIndex: i,
          });
          break;
        case 'w':
          tokens.push({
            id: `tok-${startIndex}`,
            token,
            label: 'Karakter Kata (Word)',
            category: 'class',
            description: 'Mencocokkan huruf alfabet (A-Z, a-z), digit (0-9), atau garis bawah (_).',
            detail: 'Setara dengan [A-Za-z0-9_].',
            startIndex,
            endIndex: i,
          });
          break;
        case 'W':
          tokens.push({
            id: `tok-${startIndex}`,
            token,
            label: 'Bukan Karakter Kata',
            category: 'class',
            description: 'Mencocokkan sembarang karakter khusus selain huruf, angka, atau garis bawah.',
            detail: 'Setara dengan [^A-Za-z0-9_] seperti spasi atau simbol tanda baca.',
            startIndex,
            endIndex: i,
          });
          break;
        case 's':
          tokens.push({
            id: `tok-${startIndex}`,
            token,
            label: 'Karakter Spasi (Whitespace)',
            category: 'class',
            description: 'Mencocokkan spasi putih, tab, newline, atau return.',
            detail: 'Setara dengan [ \\t\\r\\n\\f\\v].',
            startIndex,
            endIndex: i,
          });
          break;
        case 'S':
          tokens.push({
            id: `tok-${startIndex}`,
            token,
            label: 'Bukan Spasi (Non-Whitespace)',
            category: 'class',
            description: 'Mencocokkan karakter apa pun yang bukan spasi/whitespace.',
            detail: 'Setara dengan [^ \\t\\r\\n\\f\\v].',
            startIndex,
            endIndex: i,
          });
          break;
        case 'b':
          tokens.push({
            id: `tok-${startIndex}`,
            token,
            label: 'Batas Kata (Word Boundary)',
            category: 'anchor',
            description: 'Mencocokkan posisi di antara karakter kata (\\w) dan karakter non-kata.',
            detail: 'Memastikan kecocokan terjadi pada awal atau akhir kata utuh.',
            startIndex,
            endIndex: i,
          });
          break;
        case 'B':
          tokens.push({
            id: `tok-${startIndex}`,
            token,
            label: 'Bukan Batas Kata',
            category: 'anchor',
            description: 'Mencocokkan posisi yang bukan berada di perbatasan kata.',
            detail: 'Mengharuskan kecocokan berada di dalam tengah sebuah kata.',
            startIndex,
            endIndex: i,
          });
          break;
        default:
          tokens.push({
            id: `tok-${startIndex}`,
            token,
            label: `Karakter Literal Ter-escape: "${next}"`,
            category: 'escape',
            description: `Mencocokkan karakter literal "${next}" secara tepat tanpa memperlakukannya sebagai operator regex khusus.`,
            detail: `Karakter khusus di-escape menggunakan garis miring terbalik (\\).`,
            startIndex,
            endIndex: i,
          });
          break;
      }
      continue;
    }

    // Anchors
    if (ch === '^') {
      tokens.push({
        id: `tok-${startIndex}`,
        token: '^',
        label: 'Awal Baris / String (Caret)',
        category: 'anchor',
        description: 'Mencocokkan awal dari teks input (atau awal setiap baris jika flag "m" aktif).',
        detail: 'Menjamin pola harus dimulai persis di titik terdepan teks.',
        startIndex,
        endIndex: i + 1,
      });
      i++;
      continue;
    }

    if (ch === '$') {
      tokens.push({
        id: `tok-${startIndex}`,
        token: '$',
        label: 'Akhir Baris / String (Dollar)',
        category: 'anchor',
        description: 'Mencocokkan akhir dari teks input (atau akhir setiap baris jika flag "m" aktif).',
        detail: 'Menjamin pola harus berakhir tepat di penutup teks.',
        startIndex,
        endIndex: i + 1,
      });
      i++;
      continue;
    }

    if (ch === '.') {
      tokens.push({
        id: `tok-${startIndex}`,
        token: '.',
        label: 'Sembarang Karakter (Wildcard)',
        category: 'class',
        description: 'Mencocokkan karakter apa pun kecuali pemisah baris baru (newline).',
        detail: 'Jika flag "s" (dotAll) aktif, karakter titik juga mencocokkan karakter newline (\\n).',
        startIndex,
        endIndex: i + 1,
      });
      i++;
      continue;
    }

    if (ch === '|') {
      tokens.push({
        id: `tok-${startIndex}`,
        token: '|',
        label: 'Alternasi (ATAU / OR)',
        category: 'modifier',
        description: 'Mencocokkan ekspresi di sebelah kiri ATAU ekspresi di sebelah kanan.',
        detail: 'Berfungsi seperti operator logika OR bersyarat.',
        startIndex,
        endIndex: i + 1,
      });
      i++;
      continue;
    }

    // Character Sets [ ... ]
    if (ch === '[') {
      let closeIdx = i + 1;
      let isNegated = false;
      if (pattern[closeIdx] === '^') {
        isNegated = true;
        closeIdx++;
      }
      while (closeIdx < len && (pattern[closeIdx] !== ']' || pattern[closeIdx - 1] === '\\')) {
        closeIdx++;
      }
      const setEnd = closeIdx < len ? closeIdx + 1 : len;
      const setToken = pattern.slice(startIndex, setEnd);
      const inner = pattern.slice(startIndex + (isNegated ? 2 : 1), setEnd - 1);
      i = setEnd;

      tokens.push({
        id: `tok-${startIndex}`,
        token: setToken,
        label: isNegated ? `Kumpulan Karakter Negasi: [^${inner}]` : `Kumpulan Karakter: [${inner}]`,
        category: 'class',
        description: isNegated
          ? `Mencocokkan sembarang satu karakter yang BUKAN merupakan bagian dari: "${inner}".`
          : `Mencocokkan tepat satu karakter yang ada di dalam himpunan: "${inner}".`,
        detail: isNegated
          ? `Tanda "^" di awal tanda kurung siku membalikkan logika pencocokan.`
          : `Rentang seperti "a-z" mencocokkan rentang abjad huruf kecil; "0-9" mencocokkan rentang angka.`,
        startIndex,
        endIndex: setEnd,
      });
      continue;
    }

    // Groups & Lookarounds ( ... )
    if (ch === '(') {
      let closeIdx = i + 1;
      let depth = 1;
      while (closeIdx < len && depth > 0) {
        if (pattern[closeIdx] === '\\') {
          closeIdx += 2;
          continue;
        }
        if (pattern[closeIdx] === '(') depth++;
        if (pattern[closeIdx] === ')') depth--;
        closeIdx++;
      }
      const groupToken = pattern.slice(startIndex, closeIdx);
      i = closeIdx;

      if (groupToken.startsWith('(?:')) {
        tokens.push({
          id: `tok-${startIndex}`,
          token: groupToken,
          label: 'Grup Non-Tangkapan (Non-Capturing Group)',
          category: 'group',
          description: 'Mengelompokkan ekspresi bersama untuk kuantifikasi tanpa menyimpan hasil tangkapan di memori.',
          detail: 'Menghemat alokasi memori dan menjaga nomor indeks grup tangkapan tetap rapi.',
          startIndex,
          endIndex: closeIdx,
        });
      } else if (groupToken.startsWith('(?<=')) {
        tokens.push({
          id: `tok-${startIndex}`,
          token: groupToken,
          label: 'Positive Lookbehind (?<=...)',
          category: 'lookaround',
          description: 'Memeriksa apakah pola di dalam grup ini mendahului posisi pencocokan saat ini.',
          detail: 'Hasil di dalam grup tidak akan disertakan dalam hasil akhir tangkapan (zero-width assertion).',
          startIndex,
          endIndex: closeIdx,
        });
      } else if (groupToken.startsWith('(?<!')) {
        tokens.push({
          id: `tok-${startIndex}`,
          token: groupToken,
          label: 'Negative Lookbehind (?<!...)',
          category: 'lookaround',
          description: 'Memastikan pola di dalam grup ini TIDAK mendahului posisi pencocokan.',
          detail: 'Pencocokan hanya berhasil jika pola sebelumnya tidak ada.',
          startIndex,
          endIndex: closeIdx,
        });
      } else if (groupToken.startsWith('(?=')) {
        tokens.push({
          id: `tok-${startIndex}`,
          token: groupToken,
          label: 'Positive Lookahead (?=...)',
          category: 'lookaround',
          description: 'Memeriksa ke depan apakah pola di dalam grup langsung menyusul setelah posisi ini.',
          detail: 'Tidak memakan karakter dalam string saat pencocokan berhasil (zero-width assertion).',
          startIndex,
          endIndex: closeIdx,
        });
      } else if (groupToken.startsWith('(?!')) {
        tokens.push({
          id: `tok-${startIndex}`,
          token: groupToken,
          label: 'Negative Lookahead (?!...)',
          category: 'lookaround',
          description: 'Memastikan ke depan bahwa pola di dalam grup TIDAK muncul setelah posisi saat ini.',
          detail: 'Biasa dipakai untuk validasi pengecualian atau aturan password kompleks.',
          startIndex,
          endIndex: closeIdx,
        });
      } else if (groupToken.startsWith('(?<')) {
        const nameEnd = groupToken.indexOf('>');
        const groupName = nameEnd > 3 ? groupToken.slice(3, nameEnd) : 'nama';
        tokens.push({
          id: `tok-${startIndex}`,
          token: groupToken,
          label: `Grup Tangkapan Bernama: "${groupName}"`,
          category: 'group',
          description: `Menangkap kecocokan dan menyimpannya dalam grup bernama "${groupName}".`,
          detail: `Dapat diakses pada objek hasil eksekusi regex sebagai "groups.${groupName}" atau "$<${groupName}>" saat replace.`,
          startIndex,
          endIndex: closeIdx,
        });
      } else {
        tokens.push({
          id: `tok-${startIndex}`,
          token: groupToken,
          label: 'Grup Tangkapan (Capturing Group)',
          category: 'group',
          description: 'Mengelompokkan beberapa token dan menyimpan teks yang cocok ke dalam memori.',
          detail: 'Tersedia sebagai referensi variabel $1, $2, dsb. untuk substitusi atau destrukturisasi array.',
          startIndex,
          endIndex: closeIdx,
        });
      }
      continue;
    }

    // Quantifiers
    if (ch === '+' || ch === '*' || ch === '?') {
      const isLazy = pattern[i + 1] === '?';
      const quantToken = isLazy ? pattern.slice(i, i + 2) : ch;
      i += isLazy ? 2 : 1;

      let label = '';
      let desc = '';
      let detail = '';

      if (ch === '+') {
        label = isLazy ? 'Kuantifier Satu atau Lebih (Lazy: +?)' : 'Kuantifier Satu atau Lebih (+)' ;
        desc = isLazy ? 'Mencocokkan 1 kali atau lebih, mengambil sesedikit mungkin karakter.' : 'Mencocokkan 1 kali atau lebih (serakah/greedy).';
        detail = 'Harus muncul minimal satu kali agar ekspresi dianggap cocok.';
      } else if (ch === '*') {
        label = isLazy ? 'Kuantifier Nol atau Lebih (Lazy: *?)' : 'Kuantifier Nol atau Lebih (*)' ;
        desc = isLazy ? 'Mencocokkan 0 kali atau lebih, berhenti pada kecocokan pertama.' : 'Mencocokkan 0 kali atau sebanyak mungkin karakter (greedy).';
        detail = 'Karakter sebelumnya bersifat opsional dan dapat berulang.';
      } else {
        label = 'Kuantifier Opsional (?)';
        desc = 'Mencocokkan 0 atau 1 kali kemunculan karakter sebelumnya.';
        detail = 'Membuat elemen sebelumnya bersifat opsional (boleh ada atau tidak ada).';
      }

      tokens.push({
        id: `tok-${startIndex}`,
        token: quantToken,
        label,
        category: 'quantifier',
        description: desc,
        detail,
        startIndex,
        endIndex: i,
      });
      continue;
    }

    // Range Quantifier {min,max}
    if (ch === '{') {
      const closeIdx = pattern.indexOf('}', i);
      if (closeIdx !== -1) {
        const isLazy = pattern[closeIdx + 1] === '?';
        const qEnd = isLazy ? closeIdx + 2 : closeIdx + 1;
        const qToken = pattern.slice(startIndex, qEnd);
        const inner = pattern.slice(startIndex + 1, closeIdx);
        i = qEnd;

        tokens.push({
          id: `tok-${startIndex}`,
          token: qToken,
          label: `Kuantifier Rentang Jumlah: {${inner}}`,
          category: 'quantifier',
          description: `Membatasi pengulangan elemen sebelumnya sebanyak rentang {${inner}} kali.`,
          detail: inner.includes(',')
            ? `Format {min,max} menentukan batas minimum dan maksimum perulangan yang diizinkan.`
            : `Menentukan jumlah perulangan tepat sejumlah ${inner} kali.`,
          startIndex,
          endIndex: qEnd,
        });
        continue;
      }
    }

    // Literal characters
    let literalEnd = i + 1;
    const specialChars = new Set(['\\', '^', '$', '.', '|', '[', ']', '(', ')', '{', '}', '*', '+', '?']);
    while (literalEnd < len && !specialChars.has(pattern[literalEnd])) {
      literalEnd++;
    }
    const litToken = pattern.slice(startIndex, literalEnd);
    i = literalEnd;

    tokens.push({
      id: `tok-${startIndex}`,
      token: litToken,
      label: `Karakter Literal: "${litToken}"`,
      category: 'character',
      description: `Mencocokkan teks tepat karakter-demi-karakter dengan nilai: "${litToken}".`,
      detail: 'Sensitivitas huruf besar/kecil dipengaruhi oleh flag "i" (ignore case).',
      startIndex,
      endIndex: literalEnd,
    });
  }

  // Add active flags explanation at the end if any
  if (flags) {
    const flagNames: Record<string, { label: string; desc: string }> = {
      g: { label: 'Flag "g" (Global)', desc: 'Mencari semua kecocokan di seluruh teks, bukan hanya berhenti di hasil pertama.' },
      i: { label: 'Flag "i" (Ignore Case)', desc: 'Mengabaikan perbedaan huruf besar dan kecil (case-insensitive).' },
      m: { label: 'Flag "m" (Multiline)', desc: 'Menjadikan anchor ^ dan $ mencocokkan awal dan akhir setiap baris.' },
      s: { label: 'Flag "s" (DotAll)', desc: 'Mengizinkan karakter titik (.) mencocokkan baris baru (newline).' },
      u: { label: 'Flag "u" (Unicode)', desc: 'Mengaktifkan parsing pola berbasis penuh terhadap karakter Unicode.' },
      y: { label: 'Flag "y" (Sticky)', desc: 'Mencocokkan hanya mulai dari indeks lastIndex saat ini pada teks.' },
    };

    for (const f of flags.split('')) {
      if (flagNames[f]) {
        tokens.push({
          id: `flag-${f}`,
          token: `/${f}`,
          label: flagNames[f].label,
          category: 'modifier',
          description: flagNames[f].desc,
          detail: 'Pengubah perilaku eksekusi pola ekspresi reguler.',
          startIndex: -1,
          endIndex: -1,
        });
      }
    }
  }

  return tokens;
}

export function executeRegex(pattern: string, flags: string, text: string) {
  const startTime = performance.now();
  let error: string | null = null;
  let matches: Array<{
    fullMatch: string;
    index: number;
    length: number;
    groups: Array<{ index: number; name?: string; value: string; start: number; end: number }>;
  }> = [];

  if (!pattern) {
    return {
      isValid: true,
      error: null,
      matches: [],
      executionTimeMs: 0,
    };
  }

  try {
    const effectiveFlags = flags.includes('g') ? flags : flags + 'g';
    const regex = new RegExp(pattern, effectiveFlags);

    let match: RegExpExecArray | null;
    let safeguard = 0;
    const maxMatches = 1500;

    while ((match = regex.exec(text)) !== null) {
      safeguard++;
      if (safeguard > maxMatches) break;

      const fullMatch = match[0];
      const matchIndex = match.index;
      const groups: Array<{ index: number; name?: string; value: string; start: number; end: number }> = [];

      // Captured groups
      for (let g = 1; g < match.length; g++) {
        const val = match[g] !== undefined ? match[g] : '';
        groups.push({
          index: g,
          value: val,
          start: -1,
          end: -1,
        });
      }

      // Named groups
      if (match.groups) {
        for (const [name, val] of Object.entries(match.groups)) {
          const existing = groups.find(g => g.value === val);
          if (existing) {
            existing.name = name;
          }
        }
      }

      matches.push({
        fullMatch,
        index: matchIndex,
        length: fullMatch.length,
        groups,
      });

      // Avoid infinite loop on zero-length matches (e.g. ^, $, \b, .*)
      if (match[0].length === 0) {
        regex.lastIndex++;
      }
    }

    const executionTimeMs = +(performance.now() - startTime).toFixed(3);

    return {
      isValid: true,
      error: null,
      matches,
      executionTimeMs,
    };
  } catch (err: any) {
    return {
      isValid: false,
      error: err.message || 'Sintaks Regex tidak valid',
      matches: [],
      executionTimeMs: +(performance.now() - startTime).toFixed(3),
    };
  }
}

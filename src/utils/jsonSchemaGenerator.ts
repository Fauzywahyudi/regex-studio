import {
  JsonFieldRegex,
  SavedJsonSchema,
  FieldTypeOverride,
  SchemaValidationError,
  SchemaValidationResult,
} from '../types/regex';

interface InferredRegex {
  pattern: string;
  formatLabel: string;
  description: string;
  confidence: 'high' | 'medium' | 'general';
  schemaFormat?: string;
  defaultMin?: number;
  defaultMax?: number;
}

export function inferRegexFromString(val: string, keyName: string): InferredRegex {
  const trimmed = val.trim();
  const lowerKey = keyName.toLowerCase();

  // 1. String Decimal with Comma (e.g. 26,11) OR Short Date (DD,MM / DD.MM / DD/MM)
  if (/^(\d{1,2})[,.\/](\d{1,2})$/.test(trimmed)) {
    const parts = trimmed.split(/[,.\/]/);
    const p1 = parseInt(parts[0], 10);
    const p2 = parseInt(parts[1], 10);
    const isDayMonth = (p1 >= 1 && p1 <= 31 && p2 >= 1 && p2 <= 12);
    const isDateContext =
      isDayMonth ||
      lowerKey.includes('date') ||
      lowerKey.includes('tanggal') ||
      lowerKey.includes('tgl') ||
      lowerKey.includes('tgl_') ||
      lowerKey.includes('periode') ||
      lowerKey.includes('lahir') ||
      lowerKey.includes('cut_off');

    if (isDateContext) {
      return {
        pattern: '^(0[1-9]|[12]\\d|3[01])[,.](0[1-9]|1[0-2])$',
        formatLabel: 'Tanggal Singkat (DD,MM / DD.MM)',
        description: `Format tanggal hari dan bulan singkat (${trimmed}). Dapat juga diubah menjadi string desimal koma.`,
        confidence: 'high',
        schemaFormat: 'date',
        defaultMin: trimmed.length,
        defaultMax: trimmed.length,
      };
    } else {
      return {
        pattern: '^-?\\d+([.,]\\d+)?$',
        formatLabel: 'String Desimal Koma (misal: 26,11)',
        description: `Nilai desimal string dengan pemisah koma (${trimmed}). Dapat juga berfungsi sebagai tanggal singkat (DD,MM).`,
        confidence: 'high',
        defaultMin: trimmed.length,
        defaultMax: trimmed.length,
      };
    }
  }

  // 2. General Decimal with Comma (e.g. 1500,75 or 123,45)
  if (/^-?\d+,\d+$/.test(trimmed)) {
    return {
      pattern: '^-?\\d+([.,]\\d+)?$',
      formatLabel: 'String Desimal Koma (misal: 26,11)',
      description: 'Bilangan pecahan desimal dengan pemisah koma (Indonesia/Eropa).',
      confidence: 'high',
      defaultMin: trimmed.length,
      defaultMax: Math.max(trimmed.length, 20),
    };
  }

  // 3. Email
  if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(trimmed) || lowerKey.includes('email') || lowerKey.includes('surel')) {
    return {
      pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
      formatLabel: 'Email (RFC 5322)',
      description: 'Format alamat surel/email valid dengan domain dan TLD.',
      confidence: 'high',
      schemaFormat: 'email',
      defaultMin: 5,
      defaultMax: Math.max(trimmed.length, 100),
    };
  }

  // 4. Indonesian Phone Number
  if (/^(\+62|62|0)8[1-9][0-9]{6,10}$/.test(trimmed) || ((lowerKey.includes('phone') || lowerKey.includes('hp') || lowerKey.includes('telepon') || lowerKey.includes('telp') || lowerKey.includes('mobile')) && /^[\d+ -]+$/.test(trimmed))) {
    return {
      pattern: '^(\\+62|62|0)8[1-9][0-9]{6,10}$',
      formatLabel: 'Nomor HP Indonesia (+62/08)',
      description: 'Format nomor ponsel Indonesia (Telkomsel, Indosat, XL, Tri, dsb).',
      confidence: 'high',
      defaultMin: 10,
      defaultMax: 15,
    };
  }

  // 5. NIK KTP Indonesia (16 digits)
  if ((/^[1-9][0-9]{15}$/.test(trimmed) && (lowerKey.includes('nik') || lowerKey.includes('ktp') || lowerKey.includes('identity'))) || (lowerKey.includes('nik') && /^\d{16}$/.test(trimmed))) {
    return {
      pattern: '^[1-9][0-9]{15}$',
      formatLabel: 'NIK KTP Republik Indonesia (16 Digit)',
      description: 'Nomor Induk Kependudukan 16 digit angka resmi Dukcapil.',
      confidence: 'high',
      defaultMin: 16,
      defaultMax: 16,
    };
  }

  // 6. NPWP Indonesia (15 or 16 digits, with dots or unformatted)
  if (lowerKey.includes('npwp') || /^([0-9]{2}\.[0-9]{3}\.[0-9]{3}\.[0-9]{1}-[0-9]{3}\.[0-9]{3}|[0-9]{15,16})$/.test(trimmed)) {
    return {
      pattern: '^([0-9]{2}\\.[0-9]{3}\\.[0-9]{3}\\.[0-9]{1}-[0-9]{3}\\.[0-9]{3}|[0-9]{15,16})$',
      formatLabel: 'NPWP Indonesia (15/16 Digit)',
      description: 'Nomor Pokok Wajib Pajak dengan titik/strip atau digit murni.',
      confidence: 'high',
      defaultMin: 15,
      defaultMax: 20,
    };
  }

  // 7. Indonesian Postal Code (Kode Pos 5 digit)
  if ((lowerKey.includes('postal') || lowerKey.includes('kodepos') || lowerKey.includes('zip')) && /^[1-9][0-9]{4}$/.test(trimmed)) {
    return {
      pattern: '^[1-9][0-9]{4}$',
      formatLabel: 'Kode Pos Indonesia (5 Digit)',
      description: 'Kode pos standar 5 digit angka Indonesia (tidak diawali 0).',
      confidence: 'high',
      defaultMin: 5,
      defaultMax: 5,
    };
  }

  // 8. Indonesian Vehicle Plate (Plat Nomor)
  if (/^[A-Z]{1,2}\s[1-9][0-9]{0,3}\s[A-Z]{1,3}$/.test(trimmed) || lowerKey.includes('plat') || lowerKey.includes('license_plate')) {
    return {
      pattern: '^[A-Z]{1,2}\\s[1-9][0-9]{0,3}\\s[A-Z]{1,3}$',
      formatLabel: 'Plat Nomor Kendaraan RI',
      description: 'Format plat nomor kendaraan bermotor Indonesia (misal: B 1234 ABC).',
      confidence: 'high',
      defaultMin: 5,
      defaultMax: 12,
    };
  }

  // 9. Rupiah Currency
  if (/^Rp\s?[0-9]{1,3}(\.[0-9]{3})*(,[0-9]{2})?$/.test(trimmed) || (lowerKey.includes('rupiah') || lowerKey.includes('harga') || lowerKey.includes('price')) && trimmed.startsWith('Rp')) {
    return {
      pattern: '^Rp\\s?[0-9]{1,3}(\\.[0-9]{3})*(,[0-9]{2})?$',
      formatLabel: 'Format Rupiah (Rp)',
      description: 'Format mata uang Rupiah Indonesia dengan titik pemisah ribuan.',
      confidence: 'high',
      defaultMin: 4,
      defaultMax: Math.max(trimmed.length, 30),
    };
  }

  // 10. UUID (v4 / universal)
  if (/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(trimmed) || lowerKey === 'uuid' || lowerKey === 'id' && trimmed.includes('-')) {
    return {
      pattern: '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$',
      formatLabel: 'UUID (Universally Unique Identifier)',
      description: 'Standar format UUID 36 karakter alfanumerik bertanda hubung.',
      confidence: 'high',
      schemaFormat: 'uuid',
      defaultMin: 36,
      defaultMax: 36,
    };
  }

  // 11. ISO 8601 DateTime
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})?$/.test(trimmed) || (lowerKey.includes('created') || lowerKey.includes('updated') || lowerKey.includes('timestamp')) && trimmed.includes('T')) {
    return {
      pattern: '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?(Z|[+-]\\d{2}:\\d{2})?$',
      formatLabel: 'ISO 8601 Timestamp / DateTime',
      description: 'Format waktu standar ISO 8601 dengan zona waktu UTC (Z) atau offset.',
      confidence: 'high',
      schemaFormat: 'date-time',
      defaultMin: 20,
      defaultMax: 30,
    };
  }

  // 12. Date YYYY-MM-DD
  if (/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(trimmed) || lowerKey.includes('date') || lowerKey.includes('tanggal')) {
    return {
      pattern: '^\\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])$',
      formatLabel: 'Tanggal ISO (YYYY-MM-DD)',
      description: 'Format kalender internasional tahun-bulan-tanggal.',
      confidence: 'high',
      schemaFormat: 'date',
      defaultMin: 10,
      defaultMax: 10,
    };
  }

  // 13. Date DD/MM/YYYY
  if (/^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/.test(trimmed)) {
    return {
      pattern: '^(0[1-9]|[12]\\d|3[01])\\/(0[1-9]|1[0-2])\\/\\d{4}$',
      formatLabel: 'Tanggal Indonesia (DD/MM/YYYY)',
      description: 'Format tanggal hari/bulan/tahun umum di Indonesia.',
      confidence: 'high',
      defaultMin: 10,
      defaultMax: 10,
    };
  }

  // 14. Time 24-Hour (HH:mm or HH:mm:ss)
  if (/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(trimmed) || lowerKey.includes('time') || lowerKey.includes('waktu') || lowerKey.includes('jam')) {
    return {
      pattern: '^([01]\\d|2[0-3]):[0-5]\\d(:[0-5]\d)?$',
      formatLabel: 'Waktu 24 Jam (HH:mm[:ss])',
      description: 'Format waktu 24 jam dengan menit dan detik opsional.',
      confidence: 'high',
      schemaFormat: 'time',
      defaultMin: 5,
      defaultMax: 8,
    };
  }

  // 15. URL / URI (HTTP/HTTPS)
  if (/^https?:\/\/[^\s$.?#].[^\s]*$/.test(trimmed) || lowerKey.includes('url') || lowerKey.includes('link') || lowerKey.includes('website')) {
    return {
      pattern: '^https?:\\/\\/(www\\.)?[-a-zA-Z0-9@:%._\\+~#=]{1,256}\\.[a-zA-Z0-9()]{1,6}\\b([-a-zA-Z0-9()@:%_\\+.~#?&//=]*)$',
      formatLabel: 'URL Web (HTTP/HTTPS)',
      description: 'Tautan web protokol HTTP/HTTPS lengkap dengan hostname dan path.',
      confidence: 'high',
      schemaFormat: 'uri',
      defaultMin: 10,
      defaultMax: Math.max(trimmed.length, 2048),
    };
  }

  // 16. IPv4 Address
  if (/^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/.test(trimmed) || lowerKey.includes('ip') || lowerKey.includes('ipv4')) {
    return {
      pattern: '^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$',
      formatLabel: 'Alamat IPv4',
      description: 'Empat oktet numerik 0-255 yang dipisahkan oleh titik.',
      confidence: 'high',
      schemaFormat: 'ipv4',
      defaultMin: 7,
      defaultMax: 15,
    };
  }

  // 17. Hex Color
  if (/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(trimmed) || lowerKey.includes('color') || lowerKey.includes('warna')) {
    return {
      pattern: '^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$',
      formatLabel: 'Kode Warna Hexadesimal (#HEX)',
      description: 'Tanda pagar diikuti 3 atau 6 karakter hexadesimal warna.',
      confidence: 'high',
      defaultMin: 4,
      defaultMax: 9,
    };
  }

  // 18. Slug (kebab-case)
  if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(trimmed) && trimmed.includes('-') || lowerKey.includes('slug')) {
    return {
      pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$',
      formatLabel: 'URL Slug (kebab-case)',
      description: 'String huruf kecil dan angka yang dipisahkan oleh tanda hubung.',
      confidence: 'high',
      defaultMin: 3,
      defaultMax: Math.max(trimmed.length, 100),
    };
  }

  // 19. JWT Token
  if (/^[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*$/.test(trimmed) && trimmed.split('.').length === 3 || lowerKey.includes('token') || lowerKey.includes('jwt')) {
    return {
      pattern: '^[A-Za-z0-9-_=]+\\.[A-Za-z0-9-_=]+\\.[A-Za-z0-9-_.+/=]+$',
      formatLabel: 'JSON Web Token (JWT)',
      description: 'Struktur tiga segmen base64url yang dipisahkan titik (header.payload.signature).',
      confidence: 'high',
      defaultMin: 20,
      defaultMax: Math.max(trimmed.length, 2000),
    };
  }

  // 20. Alphanumeric Username / Code
  if (/^[a-zA-Z0-9_-]{3,30}$/.test(trimmed) && (lowerKey.includes('user') || lowerKey.includes('code') || lowerKey.includes('kode') || lowerKey.includes('sku'))) {
    return {
      pattern: '^[a-zA-Z0-9_-]{3,30}$',
      formatLabel: 'Alfanumerik Bersih (3-30 karakter)',
      description: 'Kombinasi huruf, angka, garis bawah, atau strip.',
      confidence: 'medium',
      defaultMin: 3,
      defaultMax: Math.max(trimmed.length, 30),
    };
  }

  // 21. Pure Alphabet text
  if (/^[a-zA-Z\s,.'-]+$/.test(trimmed)) {
    return {
      pattern: `^[a-zA-Z\\s,.'-]{1,${Math.max(trimmed.length * 2, 50)}}$`,
      formatLabel: 'Teks Alfabet (Nama/Deskripsi Singkat)',
      description: 'Hanya karakter alfabet dan spasi tanda baca nama standar.',
      confidence: 'medium',
      defaultMin: 1,
      defaultMax: Math.max(trimmed.length, 50),
    };
  }

  // 22. Generic String Fallback
  return {
    pattern: `^.{1,${Math.max(50, trimmed.length * 2)}}$`,
    formatLabel: `Teks Bebas (1-${Math.max(50, trimmed.length * 2)} karakter)`,
    description: `String generik berdasarkan panjang input sampel (${trimmed.length} karakter).`,
    confidence: 'general',
    defaultMin: 1,
    defaultMax: Math.max(trimmed.length, 50),
  };
}

export function renamePathInObject(obj: any, oldPath: string, newPath: string): any {
  if (!obj || typeof obj !== 'object') return obj;

  const oldTokens = oldPath.split('.');
  const newTokens = newPath.split('.');

  const clone = JSON.parse(JSON.stringify(obj));

  if (oldTokens.length === 1 && newTokens.length === 1) {
    const oldKey = oldTokens[0];
    const newKey = newTokens[0];
    if (oldKey === newKey) return clone;

    const result: any = {};
    for (const [k, v] of Object.entries(clone)) {
      if (k === oldKey) {
        result[newKey] = v;
      } else {
        result[k] = v;
      }
    }
    return result;
  }

  function renameDeep(target: any, pathIdx: number) {
    if (!target || typeof target !== 'object') return;
    const oldSeg = oldTokens[pathIdx];
    const newSeg = newTokens[pathIdx];

    if (oldSeg.includes('[0]')) {
      const baseOld = oldSeg.replace('[0]', '');
      const baseNew = newSeg ? newSeg.replace('[0]', '') : baseOld;
      if (Array.isArray(target[baseOld]) && target[baseOld].length > 0) {
        if (pathIdx === oldTokens.length - 1) {
          if (baseOld !== baseNew) {
            target[baseNew] = target[baseOld];
            delete target[baseOld];
          }
        } else {
          renameDeep(target[baseOld][0], pathIdx + 1);
          if (baseOld !== baseNew) {
            target[baseNew] = target[baseOld];
            delete target[baseOld];
          }
        }
      }
      return;
    }

    if (pathIdx === oldTokens.length - 1) {
      if (oldSeg !== newSeg && Object.prototype.hasOwnProperty.call(target, oldSeg)) {
        const val = target[oldSeg];
        const newObj: any = {};
        for (const [k, v] of Object.entries(target)) {
          if (k === oldSeg) {
            newObj[newSeg] = val;
          } else {
            newObj[k] = v;
          }
        }
        for (const k of Object.keys(target)) {
          delete target[k];
        }
        Object.assign(target, newObj);
      }
    } else {
      if (target[oldSeg]) {
        renameDeep(target[oldSeg], pathIdx + 1);
        if (oldSeg !== newSeg) {
          target[newSeg] = target[oldSeg];
          delete target[oldSeg];
        }
      }
    }
  }

  renameDeep(clone, 0);
  return clone;
}

interface JsonLeafInfo {
  path: string;
  key: string;
  type: string;
  sampleValue: any;
  parentPath: string;
}

function collectJsonLeaves(obj: any, currentPath = '', parentPath = ''): JsonLeafInfo[] {
  const leaves: JsonLeafInfo[] = [];

  function walk(curr: any, path: string, parent: string, keyName: string) {
    if (curr === null) {
      leaves.push({
        path: path || keyName,
        key: keyName,
        type: 'null',
        sampleValue: null,
        parentPath: parent,
      });
      return;
    }

    if (Array.isArray(curr)) {
      if (curr.length > 0) {
        if (typeof curr[0] === 'object' && curr[0] !== null) {
          walk(curr[0], `${path}[0]`, path, `${keyName}[0]`);
        } else {
          leaves.push({
            path,
            key: keyName,
            type: 'array',
            sampleValue: curr,
            parentPath: parent,
          });
        }
      } else {
        leaves.push({
          path,
          key: keyName,
          type: 'array',
          sampleValue: [],
          parentPath: parent,
        });
      }
      return;
    }

    if (typeof curr === 'object') {
      for (const [k, v] of Object.entries(curr)) {
        const nextPath = path ? `${path}.${k}` : k;
        if (typeof v === 'object' && v !== null && !Array.isArray(v)) {
          walk(v, nextPath, path, k);
        } else if (Array.isArray(v)) {
          if (v.length > 0 && typeof v[0] === 'object' && v[0] !== null) {
            walk(v[0], `${nextPath}[0]`, nextPath, k);
          } else {
            leaves.push({
              path: nextPath,
              key: k,
              type: 'array',
              sampleValue: v,
              parentPath: path,
            });
          }
        } else {
          leaves.push({
            path: nextPath,
            key: k,
            type: typeof v === 'number' ? (Number.isInteger(v) ? 'integer' : 'number') : typeof v,
            sampleValue: v,
            parentPath: path,
          });
        }
      }
    }
  }

  walk(obj, currentPath, parentPath, 'root');
  return leaves;
}

export function analyzeJsonFields(
  jsonObj: any,
  parentPathOrExistingFields: string | JsonFieldRegex[] = '',
  existingFieldsArg?: JsonFieldRegex[]
): JsonFieldRegex[] {
  let parentPath = '';
  let existingFields: JsonFieldRegex[] | undefined;

  if (Array.isArray(parentPathOrExistingFields)) {
    existingFields = parentPathOrExistingFields;
    parentPath = '';
  } else {
    parentPath = parentPathOrExistingFields || '';
    existingFields = existingFieldsArg;
  }

  const fields: JsonFieldRegex[] = [];
  const existingMap = new Map<string, JsonFieldRegex>();
  if (existingFields && existingFields.length > 0) {
    for (const ef of existingFields) {
      existingMap.set(ef.path, ef);
    }
  }

  // Smart Renamed Field Matching:
  // When a field name is updated in the input JSON, find corresponding existing field
  // and preserve 100% of minLength, maxLength, regexPattern, formatLabel, description, and enumValues!
  const renamedMap = new Map<string, JsonFieldRegex>();
  if (existingFields && existingFields.length > 0 && jsonObj && typeof jsonObj === 'object') {
    const leaves = collectJsonLeaves(jsonObj, parentPath);
    const newLeafPaths = new Set(leaves.map((l) => l.path));

    const unmatchedOldFields: JsonFieldRegex[] = [];
    for (const ef of existingFields) {
      if (!newLeafPaths.has(ef.path)) {
        unmatchedOldFields.push(ef);
      }
    }

    const unmatchedNewLeaves = leaves.filter((l) => !existingMap.has(l.path));

    for (const nl of unmatchedNewLeaves) {
      if (unmatchedOldFields.length === 0) break;

      // 1. Check same parent path & matching data type
      let matchIdx = unmatchedOldFields.findIndex((old) => {
        const oldParent = old.path.includes('.')
          ? old.path.slice(0, old.path.lastIndexOf('.'))
          : '';
        const sameParent = oldParent === nl.parentPath;
        const sameType =
          old.type === nl.type ||
          (['number', 'integer'].includes(old.type) &&
            ['number', 'integer'].includes(nl.type));
        return sameParent && sameType;
      });

      // 2. Check same sample value
      if (matchIdx === -1) {
        matchIdx = unmatchedOldFields.findIndex(
          (old) =>
            old.sampleValue !== undefined &&
            nl.sampleValue !== undefined &&
            String(old.sampleValue) === String(nl.sampleValue)
        );
      }

      // 3. Fallback: single unmatched old field or order alignment
      if (matchIdx === -1 && unmatchedOldFields.length === 1) {
        matchIdx = 0;
      }

      if (matchIdx !== -1) {
        const matchedOld = unmatchedOldFields.splice(matchIdx, 1)[0];
        renamedMap.set(nl.path, matchedOld);
      }
    }
  }

  function traverse(obj: any, currentPath: string, keyName: string) {
    if (obj === null) {
      const fieldPath = currentPath || keyName;
      const existing = existingMap.get(fieldPath) || renamedMap.get(fieldPath);
      if (existing) {
        fields.push({
          ...existing,
          path: fieldPath,
          key: keyName,
          sampleValue: null,
          isCustomized: true,
        });
        return;
      }

      fields.push({
        path: fieldPath,
        key: keyName,
        type: 'null',
        sampleValue: null,
        regexPattern: '^null$',
        flags: '',
        formatLabel: 'Nilai Kosong (Null)',
        description: 'Tipe data null atau kosong.',
        confidence: 'high',
        schemaType: 'null',
        isRequired: false,
      });
      return;
    }

    if (Array.isArray(obj)) {
      if (obj.length > 0) {
        // Inspect first element as archetype
        traverse(obj[0], `${currentPath}[0]`, `${keyName}[0]`);
      }
      return;
    }

    if (typeof obj === 'object') {
      for (const [k, v] of Object.entries(obj)) {
        const nextPath = currentPath ? `${currentPath}.${k}` : k;
        if (typeof v === 'object' && v !== null && !Array.isArray(v)) {
          traverse(v, nextPath, k);
        } else if (Array.isArray(v)) {
          if (v.length > 0 && typeof v[0] === 'object') {
            traverse(v[0], `${nextPath}[0]`, k);
          } else {
            // Primitive array
            const existing = existingMap.get(nextPath) || renamedMap.get(nextPath);
            if (existing) {
              fields.push({
                ...existing,
                path: nextPath,
                key: k,
                sampleValue: v,
                isCustomized: true,
              });
              continue;
            }

            const sampleItem = v[0] !== undefined ? v[0] : '';
            const inferred = inferRegexFromString(String(sampleItem), k);
            fields.push({
              path: nextPath,
              key: k,
              type: 'array',
              sampleValue: v,
              regexPattern: inferred.pattern,
              flags: '',
              formatLabel: `Array of ${inferred.formatLabel}`,
              description: `Daftar array elemen dengan pola: ${inferred.formatLabel}`,
              confidence: inferred.confidence,
              schemaType: 'array',
              isRequired: true,
              minLength: v.length > 0 ? 1 : 0,
              maxLength: Math.max(v.length, 10),
            });
          }
        } else {
          // Check if field was already configured OR renamed (from saved schema, imported schema, or user customization)
          const existing = existingMap.get(nextPath) || renamedMap.get(nextPath);
          if (existing) {
            // NEVER alter maxLength, minLength, description, regex, or details when a field is renamed!
            fields.push({
              ...existing,
              path: nextPath,
              key: k,
              sampleValue: v,
              isCustomized: true,
            });
            continue;
          }

          // Primitive field: String, Number, Boolean
          if (typeof v === 'string') {
            const inferred = inferRegexFromString(v, k);
            const strLen = v.length;
            const defaultMin = inferred.defaultMin !== undefined ? inferred.defaultMin : 1;
            const defaultMax = inferred.defaultMax !== undefined ? inferred.defaultMax : Math.max(strLen, 100);

            fields.push({
              path: nextPath,
              key: k,
              type: 'string',
              sampleValue: v,
              regexPattern: inferred.pattern,
              flags: '',
              formatLabel: inferred.formatLabel,
              description: inferred.description,
              confidence: inferred.confidence,
              schemaType: 'string',
              isRequired: true,
              minLength: defaultMin,
              maxLength: defaultMax,
            });
          } else if (typeof v === 'number') {
            const isInt = Number.isInteger(v);
            const numPattern = isInt ? '^-?\\d+$' : '^-?\\d+(\\.\\d+)?$';
            const defaultMinVal = v < 0 ? v : 0;
            const defaultMaxVal = v === 0 ? 100 : Math.max(v * 2, 1000);

            fields.push({
              path: nextPath,
              key: k,
              type: isInt ? 'integer' : 'number',
              sampleValue: v,
              regexPattern: numPattern,
              flags: '',
              formatLabel: isInt ? 'Bilangan Bulat (Integer)' : 'Bilangan Desimal (Float)',
              description: isInt ? 'Angka bulat positif atau negatif.' : 'Angka desimal floating-point.',
              confidence: 'high',
              schemaType: isInt ? 'integer' : 'number',
              isRequired: true,
              minValue: defaultMinVal,
              maxValue: defaultMaxVal,
            });
          } else if (typeof v === 'boolean') {
            fields.push({
              path: nextPath,
              key: k,
              type: 'boolean',
              sampleValue: v,
              regexPattern: '^(true|false)$',
              flags: '',
              formatLabel: 'Nilai Boolean (true/false)',
              description: 'Tipe logika benar atau salah.',
              confidence: 'high',
              schemaType: 'boolean',
              isRequired: true,
            });
          }
        }
      }
    }
  }

  traverse(jsonObj, parentPath, 'root');
  return fields;
}

export interface FormatPresetOption {
  id: string;
  label: string;
  pattern: string;
  type: 'string' | 'number' | 'integer' | 'boolean';
  description: string;
  defaultMin?: number;
  defaultMax?: number;
}

export const REGEX_FORMAT_PRESETS: FormatPresetOption[] = [
  {
    id: 'date_short',
    label: 'Tanggal Singkat (DD,MM / DD.MM: misal 26,11)',
    pattern: '^(0[1-9]|[12]\\d|3[01])[,.](0[1-9]|1[0-2])$',
    type: 'string',
    description: 'Format tanggal hari dan bulan singkat dengan pemisah koma atau titik (contoh: 26,11).',
    defaultMin: 5,
    defaultMax: 5,
  },
  {
    id: 'decimal_comma',
    label: 'String Desimal Koma (misal: 26,11)',
    pattern: '^-?\\d+([.,]\\d+)?$',
    type: 'string',
    description: 'Angka desimal dengan pemisah koma (26,11) atau titik desimal.',
    defaultMin: 3,
    defaultMax: 20,
  },
  {
    id: 'email',
    label: 'Email (RFC 5322)',
    pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
    type: 'string',
    description: 'Format alamat email valid dengan domain dan TLD.',
    defaultMin: 5,
    defaultMax: 254,
  },
  {
    id: 'phone_id',
    label: 'Nomor HP Indonesia (+62/08)',
    pattern: '^(\\+62|62|0)8[1-9][0-9]{6,10}$',
    type: 'string',
    description: 'Format nomor ponsel Indonesia awalan 08, 62, atau +62.',
    defaultMin: 10,
    defaultMax: 15,
  },
  {
    id: 'nik_ktp',
    label: 'NIK KTP RI (16 Digit)',
    pattern: '^[1-9][0-9]{15}$',
    type: 'string',
    description: '16 digit angka resmi KTP Republik Indonesia.',
    defaultMin: 16,
    defaultMax: 16,
  },
  {
    id: 'npwp',
    label: 'NPWP Indonesia (15/16 Digit)',
    pattern: '^([0-9]{2}\\.[0-9]{3}\\.[0-9]{3}\\.[0-9]{1}-[0-9]{3}\\.[0-9]{3}|[0-9]{15,16})$',
    type: 'string',
    description: 'Nomor Pokok Wajib Pajak bertitik atau digit murni.',
    defaultMin: 15,
    defaultMax: 20,
  },
  {
    id: 'kodepos',
    label: 'Kode Pos Indonesia (5 Digit)',
    pattern: '^[1-9][0-9]{4}$',
    type: 'string',
    description: 'Kode pos standar 5 digit angka Indonesia.',
    defaultMin: 5,
    defaultMax: 5,
  },
  {
    id: 'plat_nomor',
    label: 'Plat Nomor Kendaraan RI',
    pattern: '^[A-Z]{1,2}\\s[1-9][0-9]{0,3}\\s[A-Z]{1,3}$',
    type: 'string',
    description: 'Format nomor plat polisi kendaraan bermotor Indonesia.',
    defaultMin: 5,
    defaultMax: 12,
  },
  {
    id: 'rupiah',
    label: 'Mata Uang Rupiah (Rp)',
    pattern: '^Rp\\s?[0-9]{1,3}(\\.[0-9]{3})*(,[0-9]{2})?$',
    type: 'string',
    description: 'Format mata uang Rupiah Indonesia pemisah titik.',
    defaultMin: 4,
    defaultMax: 30,
  },
  {
    id: 'uuid_v4',
    label: 'UUID v4 (36 Karakter)',
    pattern: '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$',
    type: 'string',
    description: 'Standar format UUID v4 alfanumerik bertanda hubung.',
    defaultMin: 36,
    defaultMax: 36,
  },
  {
    id: 'date_iso',
    label: 'Tanggal ISO (YYYY-MM-DD)',
    pattern: '^\\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])$',
    type: 'string',
    description: 'Format kalender internasional tahun-bulan-hari.',
    defaultMin: 10,
    defaultMax: 10,
  },
  {
    id: 'datetime_iso',
    label: 'Tanggal & Waktu ISO 8601',
    pattern: '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?(Z|[+-]\\d{2}:\\d{2})?$',
    type: 'string',
    description: 'Format timestamp standar ISO 8601 dengan timezone UTC/offset.',
    defaultMin: 20,
    defaultMax: 30,
  },
  {
    id: 'date_id',
    label: 'Tanggal Indonesia (DD/MM/YYYY)',
    pattern: '^(0[1-9]|[12]\\d|3[01])\\/(0[1-9]|1[0-2])\\/\\d{4}$',
    type: 'string',
    description: 'Format tanggal hari/bulan/tahun Indonesia.',
    defaultMin: 10,
    defaultMax: 10,
  },
  {
    id: 'url_web',
    label: 'URL Web (HTTP/HTTPS)',
    pattern: '^https?:\\/\\/(www\\.)?[-a-zA-Z0-9@:%._\\+~#=]{1,256}\\.[a-zA-Z0-9()]{1,6}\\b([-a-zA-Z0-9()@:%_\\+.~#?&//=]*)$',
    type: 'string',
    description: 'Tautan web protokol HTTP/HTTPS lengkap.',
    defaultMin: 10,
    defaultMax: 2048,
  },
  {
    id: 'ipv4',
    label: 'Alamat IPv4',
    pattern: '^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$',
    type: 'string',
    description: 'Empat oktet numerik 0-255 yang dipisahkan titik.',
    defaultMin: 7,
    defaultMax: 15,
  },
  {
    id: 'hex_color',
    label: 'Kode Warna Hexadesimal (#HEX)',
    pattern: '^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3}|[A-Fa-f0-9]{8})$',
    type: 'string',
    description: 'Simbol # diikuti 3, 6, atau 8 karakter hex warna.',
    defaultMin: 4,
    defaultMax: 9,
  },
  {
    id: 'slug',
    label: 'URL Slug (kebab-case)',
    pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$',
    type: 'string',
    description: 'Huruf kecil dan angka yang dipisahkan tanda strip.',
    defaultMin: 3,
    defaultMax: 100,
  },
  {
    id: 'jwt',
    label: 'Token JWT',
    pattern: '^[A-Za-z0-9-_=]+\\.[A-Za-z0-9-_=]+\\.[A-Za-z0-9-_.+/=]+$',
    type: 'string',
    description: 'Tiga segmen base64url yang dipisahkan titik.',
    defaultMin: 20,
    defaultMax: 2000,
  },
  {
    id: 'alpha_only',
    label: 'Hanya Huruf Alfabet & Spasi',
    pattern: '^[a-zA-Z\\s]+$',
    type: 'string',
    description: 'Karakter huruf besar/kecil dan spasi saja (nama orang).',
    defaultMin: 1,
    defaultMax: 100,
  },
  {
    id: 'alphanumeric',
    label: 'Alfanumerik Bersih',
    pattern: '^[a-zA-Z0-9_-]+$',
    type: 'string',
    description: 'Kombinasi huruf, angka, garis bawah, atau strip.',
    defaultMin: 3,
    defaultMax: 50,
  },
  {
    id: 'integer',
    label: 'Bilangan Bulat (Integer)',
    pattern: '^-?\\d+$',
    type: 'integer',
    description: 'Angka bulat tanpa pecahan desimal.',
    defaultMin: 0,
    defaultMax: 1000000,
  },
  {
    id: 'number_float',
    label: 'Bilangan Desimal (Float)',
    pattern: '^-?\\d+(\\.\\d+)?$',
    type: 'number',
    description: 'Angka pecahan desimal positif atau negatif.',
  },
  {
    id: 'boolean',
    label: 'Nilai Logika (Boolean)',
    pattern: '^(true|false)$',
    type: 'boolean',
    description: 'Benar (true) atau salah (false).',
  },
  {
    id: 'custom',
    label: 'Pola Regex Kustom Bebas',
    pattern: '^.+$',
    type: 'string',
    description: 'Pola ekspresi reguler yang ditentukan sendiri secara bebas.',
    defaultMin: 1,
    defaultMax: 255,
  },
];

export function generateJsonSchema(
  jsonObj: any,
  title = 'ApiPayloadSchema',
  fieldsConfig?: JsonFieldRegex[]
): string {
  const fieldsMap = new Map<string, JsonFieldRegex>();
  if (fieldsConfig) {
    for (const f of fieldsConfig) {
      fieldsMap.set(f.path, f);
    }
  }

  function buildSchema(val: any, currentPath: string, keyName = ''): any {
    const config = fieldsMap.get(currentPath);

    if (config) {
      const targetType = config.type;

      if (targetType === 'null') {
        return { type: 'null' };
      }

      if (targetType === 'boolean') {
        return {
          type: 'boolean',
          description: config.description,
          example: typeof val === 'boolean' ? val : true,
        };
      }

      if (targetType === 'integer' || targetType === 'number') {
        const schema: any = {
          type: targetType,
          description: config.description,
          example: typeof val === 'number' ? val : (targetType === 'integer' ? 0 : 0.0),
        };
        if (config.minValue !== undefined) schema.minimum = config.minValue;
        if (config.maxValue !== undefined) schema.maximum = config.maxValue;
        return schema;
      }

      if (targetType === 'string') {
        const schema: any = {
          type: 'string',
          description: config.description,
          pattern: config.regexPattern,
          example: val !== undefined && val !== null ? String(val) : '',
        };
        if (config.minLength !== undefined) schema.minLength = config.minLength;
        if (config.maxLength !== undefined) schema.maxLength = config.maxLength;
        return schema;
      }
    }

    if (val === null) {
      return { type: 'null' };
    }
    if (typeof val === 'boolean') {
      return { type: 'boolean' };
    }
    if (typeof val === 'number') {
      return {
        type: Number.isInteger(val) ? 'integer' : 'number',
        example: val,
      };
    }
    if (typeof val === 'string') {
      const inferred = inferRegexFromString(val, keyName);
      const schema: any = {
        type: 'string',
        pattern: inferred.pattern,
        description: inferred.description,
        example: val,
      };
      if (inferred.schemaFormat) {
        schema.format = inferred.schemaFormat;
      }
      return schema;
    }
    if (Array.isArray(val)) {
      const nextPath = `${currentPath}[0]`;
      return {
        type: 'array',
        items: val.length > 0 ? buildSchema(val[0], nextPath, keyName) : { type: 'string' },
      };
    }
    if (typeof val === 'object' && val !== null) {
      const properties: Record<string, any> = {};
      const required: string[] = [];

      for (const [k, v] of Object.entries(val)) {
        const childPath = currentPath ? `${currentPath}.${k}` : k;
        properties[k] = buildSchema(v, childPath, k);

        // Check if mandatory override exists
        const childConfig = fieldsMap.get(childPath);
        if (childConfig) {
          if (childConfig.isRequired) {
            required.push(k);
          }
        } else {
          // default required
          required.push(k);
        }
      }

      const objSchema: any = {
        type: 'object',
        properties,
        additionalProperties: false,
      };

      if (required.length > 0) {
        objSchema.required = required;
      }

      return objSchema;
    }
    return { type: 'string' };
  }

  const rootSchema = {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title,
    description: 'Skema validasi otomatis API dengan pola regex dan batasan per field.',
    ...buildSchema(jsonObj, ''),
  };

  return JSON.stringify(rootSchema, null, 2);
}

export function generateZodSchema(
  jsonObj: any,
  schemaName = 'apiPayloadSchema',
  fieldsConfig?: JsonFieldRegex[]
): string {
  const fieldsMap = new Map<string, JsonFieldRegex>();
  if (fieldsConfig) {
    for (const f of fieldsConfig) {
      fieldsMap.set(f.path, f);
    }
  }

  let lines: string[] = [];
  lines.push("import { z } from 'zod';");
  lines.push('');

  function buildZod(val: any, currentPath: string, indent = ''): string {
    const config = fieldsMap.get(currentPath);

    if (config) {
      let zodType = '';
      if (config.enumValues && config.enumValues.length > 0) {
        zodType = `z.enum([${config.enumValues.map((e) => `'${e.replace(/'/g, "\\'")}'`).join(', ')}])`;
      } else if (config.type === 'null') zodType = 'z.null()';
      else if (config.type === 'boolean') zodType = 'z.boolean()';
      else if (config.type === 'integer') {
        zodType = 'z.number().int()';
        if (config.minValue !== undefined) zodType += `.min(${config.minValue})`;
        if (config.maxValue !== undefined) zodType += `.max(${config.maxValue})`;
      } else if (config.type === 'number') {
        zodType = 'z.number()';
        if (config.minValue !== undefined) zodType += `.min(${config.minValue})`;
        if (config.maxValue !== undefined) zodType += `.max(${config.maxValue})`;
      } else if (config.type === 'string') {
        const isEmail =
          config.typeOverride === 'email' ||
          config.regexPattern === '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$';
        if (isEmail) {
          zodType = "z.string().email('Format email tidak valid')";
        } else {
          zodType = 'z.string()';
          if (config.regexPattern && config.regexPattern !== '^.+$' && config.regexPattern !== '^.*$') {
            const escapedPattern = config.regexPattern.replace(/\\/g, '\\\\');
            zodType += `.regex(new RegExp('${escapedPattern}'), '${config.formatLabel || 'Format tidak valid'}')`;
          }
        }
        if (config.minLength !== undefined) zodType += `.min(${config.minLength})`;
        if (config.maxLength !== undefined) zodType += `.max(${config.maxLength})`;
      }

      if (zodType) {
        if (!config.isRequired) {
          zodType += '.optional()';
        }
        return zodType;
      }
    }

    if (val === null) return 'z.null()';
    if (typeof val === 'boolean') return 'z.boolean()';
    if (typeof val === 'number') {
      return Number.isInteger(val) ? 'z.number().int()' : 'z.number()';
    }
    if (typeof val === 'string') {
      const inferred = inferRegexFromString(val, '');
      const escapedPattern = inferred.pattern.replace(/\\/g, '\\\\');
      return `z.string().regex(new RegExp('${escapedPattern}'), '${inferred.formatLabel}')`;
    }
    if (Array.isArray(val)) {
      const nextPath = `${currentPath}[0]`;
      const itemZod = val.length > 0 ? buildZod(val[0], nextPath, indent) : 'z.string()';
      return `z.array(${itemZod})`;
    }
    if (typeof val === 'object' && val !== null) {
      const props: string[] = [];
      const childIndent = indent + '  ';
      for (const [k, v] of Object.entries(val)) {
        const childPath = currentPath ? `${currentPath}.${k}` : k;
        props.push(`${childIndent}${k}: ${buildZod(v, childPath, childIndent)},`);
      }
      return `z.object({\n${props.join('\n')}\n${indent}})`;
    }
    return 'z.any()';
  }

  lines.push(`export const ${schemaName} = ${buildZod(jsonObj, '')};`);
  lines.push(`export type ${schemaName.charAt(0).toUpperCase() + schemaName.slice(1)} = z.infer<typeof ${schemaName}>;`);

  return lines.join('\n');
}

export function generateOpenApiSchema(jsonObj: any, fieldsConfig?: JsonFieldRegex[]): string {
  const fieldsMap = new Map<string, JsonFieldRegex>();
  if (fieldsConfig) {
    for (const f of fieldsConfig) {
      fieldsMap.set(f.path, f);
    }
  }

  function buildOpenApi(val: any, currentPath: string, indentLevel = 2): string {
    const spaces = ' '.repeat(indentLevel);
    const config = fieldsMap.get(currentPath);

    if (config) {
      if (config.enumValues && config.enumValues.length > 0) {
        let res = `${spaces}type: string\n${spaces}enum:`;
        for (const ev of config.enumValues) {
          res += `\n${spaces}  - "${ev.replace(/"/g, '\\"')}"`;
        }
        const sample = config.sampleValue || config.enumValues[0];
        if (sample !== undefined) {
          res += `\n${spaces}example: "${sample}"`;
        }
        if (config.description) {
          res += `\n${spaces}description: "${config.description.replace(/"/g, '\\"')}"`;
        }
        return res;
      }

      let res = `${spaces}type: ${config.type === 'integer' ? 'integer' : config.type === 'number' ? 'number' : config.type === 'boolean' ? 'boolean' : 'string'}`;
      if (config.description) {
        res += `\n${spaces}description: "${config.description.replace(/"/g, '\\"')}"`;
      }
      if (config.type === 'string') {
        const isEmail =
          config.typeOverride === 'email' ||
          config.regexPattern === '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$';
        if (isEmail) {
          res += `\n${spaces}format: email`;
        }
        if (config.regexPattern && !isEmail) {
          res += `\n${spaces}pattern: "${config.regexPattern.replace(/"/g, '\\"')}"`;
        }
        if (config.minLength !== undefined) res += `\n${spaces}minLength: ${config.minLength}`;
        if (config.maxLength !== undefined) res += `\n${spaces}maxLength: ${config.maxLength}`;
        if (val !== undefined) res += `\n${spaces}example: "${val}"`;
      } else if (config.type === 'number' || config.type === 'integer') {
        if (config.minValue !== undefined) res += `\n${spaces}minimum: ${config.minValue}`;
        if (config.maxValue !== undefined) res += `\n${spaces}maximum: ${config.maxValue}`;
        if (val !== undefined) res += `\n${spaces}example: ${val}`;
      } else if (config.type === 'boolean') {
        res += `\n${spaces}example: ${typeof val === 'boolean' ? val : true}`;
      }
      return res;
    }

    if (typeof val === 'string') {
      const inferred = inferRegexFromString(val, '');
      let res = `${spaces}type: string\n${spaces}pattern: "${inferred.pattern.replace(/"/g, '\\"')}"\n${spaces}example: "${val}"`;
      if (inferred.schemaFormat) {
        res += `\n${spaces}format: ${inferred.schemaFormat}`;
      }
      return res;
    }
    if (typeof val === 'number') {
      const isInt = Number.isInteger(val);
      return `${spaces}type: ${isInt ? 'integer' : 'number'}\n${spaces}example: ${val}`;
    }
    if (typeof val === 'boolean') {
      return `${spaces}type: boolean\n${spaces}example: ${val}`;
    }
    if (Array.isArray(val)) {
      const nextPath = `${currentPath}[0]`;
      return `${spaces}type: array\n${spaces}items:\n${val.length > 0 ? buildOpenApi(val[0], nextPath, indentLevel + 2) : `${spaces}  type: string`}`;
    }
    if (typeof val === 'object' && val !== null) {
      let res = `${spaces}type: object\n${spaces}properties:\n`;
      const requiredList: string[] = [];

      for (const [k, v] of Object.entries(val)) {
        const childPath = currentPath ? `${currentPath}.${k}` : k;
        res += `${spaces}  ${k}:\n${buildOpenApi(v, childPath, indentLevel + 4)}\n`;

        const childConfig = fieldsMap.get(childPath);
        if (childConfig ? childConfig.isRequired : true) {
          requiredList.push(k);
        }
      }

      if (requiredList.length > 0) {
        res += `${spaces}required:\n`;
        for (const k of requiredList) {
          res += `${spaces}  - ${k}\n`;
        }
      }

      return res.trimEnd();
    }
    return `${spaces}type: string`;
  }

  return `components:\n  schemas:\n    ApiResponse:\n${buildOpenApi(jsonObj, '', 6)}`;
}

export function generateJsonSchemaFromFields(
  fields: JsonFieldRegex[],
  title = 'ApiPayloadSchema',
  schemaDescription = 'Skema validasi API dengan aturan regex dan batasan per field.'
): string {
  const rootObj: any = {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title,
    description: schemaDescription,
    type: 'object',
    properties: {},
    required: [],
  };

  for (const field of fields) {
    const rawTokens = field.path.split('.');
    const tokens: string[] = [];
    for (const t of rawTokens) {
      if (t.includes('[0]')) {
        const base = t.replace('[0]', '');
        if (base) tokens.push(base);
        tokens.push('[0]');
      } else {
        tokens.push(t);
      }
    }

    if (tokens.length === 0) continue;

    const leaf: any = {
      type:
        field.type === 'integer'
          ? 'integer'
          : field.type === 'number'
          ? 'number'
          : field.type === 'boolean'
          ? 'boolean'
          : field.type === 'array'
          ? 'array'
          : field.type === 'null'
          ? 'null'
          : 'string',
    };

    if (field.description && field.description.trim()) {
      leaf.description = field.description.trim();
    }

    if (field.enumValues && field.enumValues.length > 0) {
      leaf.enum = field.enumValues;
    }

    if (field.type === 'string') {
      const isEmail =
        field.typeOverride === 'email' ||
        field.regexPattern === '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$' ||
        field.formatLabel?.toLowerCase().includes('email');
      if (isEmail) {
        leaf.format = 'email';
      }
      if (field.regexPattern && field.regexPattern !== '^.+$' && field.regexPattern !== '^.*$') {
        leaf.pattern = field.regexPattern;
      }
      if (field.minLength !== undefined && field.minLength !== null && !isNaN(field.minLength)) {
        leaf.minLength = field.minLength;
      }
      if (field.maxLength !== undefined && field.maxLength !== null && !isNaN(field.maxLength)) {
        leaf.maxLength = field.maxLength;
      }
    } else if (field.type === 'number' || field.type === 'integer') {
      if (field.minValue !== undefined && field.minValue !== null && !isNaN(field.minValue)) {
        leaf.minimum = field.minValue;
      }
      if (field.maxValue !== undefined && field.maxValue !== null && !isNaN(field.maxValue)) {
        leaf.maximum = field.maxValue;
      }
    } else if (field.type === 'array') {
      leaf.items = {
        type: 'string',
        description: field.description,
      };
      if (field.regexPattern) {
        leaf.items.pattern = field.regexPattern;
      }
    }

    // Always output updated example matching current sample value or enum
    if (field.sampleValue !== undefined && field.sampleValue !== null) {
      if (field.type === 'number' || field.type === 'integer') {
        const numVal = typeof field.sampleValue === 'number' ? field.sampleValue : parseFloat(field.sampleValue);
        leaf.example = isNaN(numVal) ? field.sampleValue : numVal;
      } else if (field.type === 'boolean') {
        leaf.example = typeof field.sampleValue === 'boolean' ? field.sampleValue : String(field.sampleValue) === 'true';
      } else {
        leaf.example = String(field.sampleValue);
      }
    } else if (field.enumValues && field.enumValues.length > 0) {
      leaf.example = field.enumValues[0];
    }

    // Attach into tree hierarchy
    let curr = rootObj;
    for (let i = 0; i < tokens.length - 1; i++) {
      const seg = tokens[i];
      const nextSeg = tokens[i + 1];

      if (seg === '[0]') {
        if (!curr.items) {
          curr.items = {
            type: 'object',
            properties: {},
            required: [],
          };
        }
        curr = curr.items;
      } else {
        if (!curr.properties) curr.properties = {};
        if (!curr.properties[seg]) {
          if (nextSeg === '[0]') {
            curr.properties[seg] = {
              type: 'array',
              items: {
                type: 'object',
                properties: {},
                required: [],
              },
            };
          } else {
            curr.properties[seg] = {
              type: 'object',
              properties: {},
              required: [],
            };
          }
        }
        if (field.isRequired && Array.isArray(curr.required) && !curr.required.includes(seg)) {
          curr.required.push(seg);
        }
        curr = curr.properties[seg];
      }
    }

    const lastSeg = tokens[tokens.length - 1];
    if (lastSeg === '[0]') {
      curr.items = leaf;
    } else {
      if (!curr.properties) curr.properties = {};
      curr.properties[lastSeg] = leaf;
      if (field.isRequired && Array.isArray(curr.required) && !curr.required.includes(lastSeg)) {
        curr.required.push(lastSeg);
      }
    }
  }

  function clean(node: any) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node.required) && node.required.length === 0) {
      delete node.required;
    }
    if (node.properties) {
      for (const val of Object.values(node.properties)) {
        clean(val);
      }
    }
    if (node.items) {
      clean(node.items);
    }
  }

  clean(rootObj);
  return JSON.stringify(rootObj, null, 2);
}

export function setPathValue(target: any, path: string, value: any) {
  const tokens: (string | number)[] = [];
  const regex = /([^.[\]]+)|\[(\d+)\]/g;
  let match;
  while ((match = regex.exec(path)) !== null) {
    if (match[1] !== undefined) {
      tokens.push(match[1]);
    } else if (match[2] !== undefined) {
      tokens.push(parseInt(match[2], 10));
    }
  }

  if (tokens.length === 0) return;

  let curr = target;
  for (let i = 0; i < tokens.length - 1; i++) {
    const key = tokens[i];
    const nextKey = tokens[i + 1];
    const isNextIndex = typeof nextKey === 'number';

    if (curr[key] === undefined || curr[key] === null || typeof curr[key] !== 'object') {
      curr[key] = isNextIndex ? [] : {};
    }
    curr = curr[key];
  }

  const lastKey = tokens[tokens.length - 1];
  curr[lastKey] = value;
}

export function generateSamplePayloadFromFields(fields: JsonFieldRegex[]): any {
  const result: any = {};

  for (const f of fields) {
    let val = f.sampleValue;

    if (f.enumValues && f.enumValues.length > 0) {
      if (val === undefined || val === null || !f.enumValues.includes(val)) {
        val = f.enumValues[0];
      }
    } else if (val === undefined || val === null) {
      if (f.type === 'string') {
        const label = f.formatLabel || '';
        if (label.includes('Tanggal Singkat') || label.includes('Desimal Koma')) {
          val = '26,11';
        } else if (label.includes('Email')) {
          val = 'user@example.com';
        } else if (label.includes('NIK')) {
          val = '3201012304950001';
        } else if (label.includes('NPWP')) {
          val = '01.234.567.8-901.000';
        } else if (label.includes('HP') || label.includes('Phone')) {
          val = '+6281234567890';
        } else if (label.includes('Rupiah')) {
          val = 'Rp 1.450.000';
        } else if (label.includes('UUID')) {
          val = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
        } else if (label.includes('Kode Pos')) {
          val = '12190';
        } else if (label.includes('Plat')) {
          val = 'B 1234 ABC';
        } else if (label.includes('ISO') || label.includes('Waktu')) {
          val = '2026-11-09T20:45:00Z';
        } else {
          val = f.key ? `Contoh ${f.key}` : 'Teks Contoh';
        }
      } else if (f.type === 'number' || f.type === 'integer') {
        val = f.minValue !== undefined ? f.minValue : (f.type === 'integer' ? 100 : 26.11);
      } else if (f.type === 'boolean') {
        val = true;
      } else if (f.type === 'array') {
        val = ['Contoh item'];
      } else if (f.type === 'null') {
        val = null;
      } else {
        val = {};
      }
    }

    setPathValue(result, f.path, val);
  }

  return result;
}

export function extractEnumValues(node: any): string[] | undefined {
  if (!node || typeof node !== 'object') return undefined;

  // 1. Standard enum array (strings, numbers, booleans)
  if (Array.isArray(node.enum) && node.enum.length > 0) {
    return node.enum.map(String);
  }
  if (Array.isArray(node.enums) && node.enums.length > 0) {
    return node.enums.map(String);
  }
  if (Array.isArray(node['x-enum']) && node['x-enum'].length > 0) {
    return node['x-enum'].map(String);
  }
  if (Array.isArray(node['x-enum-varnames']) && node['x-enum-varnames'].length > 0) {
    return node['x-enum-varnames'].map(String);
  }

  // 2. Object dictionary (e.g. { PENDING: 'PENDING', SUCCESS: 'SUCCESS' })
  if (node.enum && typeof node.enum === 'object' && !Array.isArray(node.enum)) {
    const vals = Object.values(node.enum).map(String);
    if (vals.length > 0) return vals;
  }

  // 3. oneOf / anyOf with const or enum
  const alternatives = Array.isArray(node.oneOf)
    ? node.oneOf
    : Array.isArray(node.anyOf)
    ? node.anyOf
    : null;

  if (alternatives && alternatives.length > 0) {
    const values: string[] = [];
    for (const alt of alternatives) {
      if (alt && typeof alt === 'object') {
        if (alt.const !== undefined && alt.const !== null) {
          values.push(String(alt.const));
        } else if (Array.isArray(alt.enum)) {
          values.push(...alt.enum.map(String));
        }
      }
    }
    if (values.length > 0) return Array.from(new Set(values));
  }

  // 4. Array items enum check
  if (node.items && typeof node.items === 'object') {
    const itemsEnum = extractEnumValues(node.items);
    if (itemsEnum && itemsEnum.length > 0) return itemsEnum;
  }

  return undefined;
}

export function normalizeSchema(obj: any): { normalized: any; title?: string; description?: string } {
  if (!obj || typeof obj !== 'object') return { normalized: obj };

  let current = obj;
  let title = current.title;
  let description = current.description;

  // Unwrap OpenAPI 3.x / Swagger components or schemas
  if (current.components?.schemas && typeof current.components.schemas === 'object') {
    const keys = Object.keys(current.components.schemas);
    if (keys.length > 0) {
      const firstKey = keys[0];
      title = title || firstKey;
      current = current.components.schemas[firstKey];
    }
  } else if (current.definitions && typeof current.definitions === 'object') {
    const keys = Object.keys(current.definitions);
    if (keys.length > 0) {
      const firstKey = keys[0];
      title = title || firstKey;
      current = current.definitions[firstKey];
    }
  } else if (current['$defs'] && typeof current['$defs'] === 'object') {
    const keys = Object.keys(current['$defs']);
    if (keys.length > 0) {
      const firstKey = keys[0];
      title = title || firstKey;
      current = current['$defs'][firstKey];
    }
  } else if (current.schema && typeof current.schema === 'object') {
    title = title || current.schema.title;
    description = description || current.schema.description;
    current = current.schema;
  }

  // Check if root object itself is a dictionary of property definitions without "properties" wrapper
  // e.g. { "status": { "type": "string", "enum": [...] }, "role": { ... } }
  const keys = Object.keys(current);
  const looksLikePropertiesDict =
    !current.properties &&
    !current.type &&
    keys.length > 0 &&
    keys.every((k) => {
      const v = current[k];
      return (
        v &&
        typeof v === 'object' &&
        (v.type || v.enum || v.enums || v.properties || v.description || v.items || v.pattern || v.oneOf || v.anyOf)
      );
    });

  if (looksLikePropertiesDict) {
    current = {
      type: 'object',
      properties: current,
    };
  }

  return {
    normalized: current,
    title: title || current.title,
    description: description || current.description,
  };
}

export function isJsonSchemaObject(obj: any): boolean {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  if (obj.$schema || obj.definitions || obj.$defs) return true;
  if (obj.type === 'object' && (obj.properties || obj.required)) return true;
  if (obj.properties && typeof obj.properties === 'object') return true;
  if (obj.components?.schemas) return true;

  const keys = Object.keys(obj);
  if (
    keys.length > 0 &&
    keys.every((k) => {
      const v = obj[k];
      return v && typeof v === 'object' && (v.type || v.enum || v.properties || v.items);
    })
  ) {
    return true;
  }
  return false;
}

export function parseSchemaToFieldsAndSample(
  schemaObj: any,
  existingFields?: JsonFieldRegex[]
): {
  fields: JsonFieldRegex[];
  samplePayload: any;
  title?: string;
  description?: string;
} {
  const { normalized, title: normTitle, description: normDesc } = normalizeSchema(schemaObj);
  const fields: JsonFieldRegex[] = [];
  const title = normTitle || normalized.title || 'ImportedSchema';
  const description = normDesc || normalized.description || 'Skema JSON yang diimpor';

  const existingMap = new Map<string, JsonFieldRegex>();
  if (existingFields && existingFields.length > 0) {
    for (const ef of existingFields) {
      existingMap.set(ef.path, ef);
    }
  }

  // Pre-collect schema leaf paths to match renamed fields
  const schemaLeafPaths: string[] = [];
  function collectPaths(node: any, currentPath: string, keyName: string) {
    if (!node || typeof node !== 'object') return;
    const nodeType = node.type || (node.properties ? 'object' : node.items ? 'array' : 'string');
    if (nodeType === 'object' && node.properties) {
      for (const [k, child] of Object.entries(node.properties)) {
        collectPaths(child, currentPath ? `${currentPath}.${k}` : k, k);
      }
      return;
    }
    if (nodeType === 'array' && node.items) {
      collectPaths(node.items, currentPath ? `${currentPath}[0]` : `${keyName}[0]`, `${keyName}[0]`);
      return;
    }
    schemaLeafPaths.push(currentPath || keyName);
  }
  collectPaths(normalized, '', 'root');

  const schemaLeafSet = new Set(schemaLeafPaths);
  const unmatchedOldFields: JsonFieldRegex[] = [];
  if (existingFields) {
    for (const ef of existingFields) {
      if (!schemaLeafSet.has(ef.path)) {
        unmatchedOldFields.push(ef);
      }
    }
  }

  const renamedMap = new Map<string, JsonFieldRegex>();
  for (const sPath of schemaLeafPaths) {
    if (!existingMap.has(sPath) && unmatchedOldFields.length > 0) {
      const sParent = sPath.includes('.') ? sPath.slice(0, sPath.lastIndexOf('.')) : '';
      let matchIdx = unmatchedOldFields.findIndex((old) => {
        const oldParent = old.path.includes('.') ? old.path.slice(0, old.path.lastIndexOf('.')) : '';
        return oldParent === sParent;
      });
      if (matchIdx === -1 && unmatchedOldFields.length === 1) {
        matchIdx = 0;
      }
      if (matchIdx !== -1) {
        const matched = unmatchedOldFields.splice(matchIdx, 1)[0];
        renamedMap.set(sPath, matched);
      }
    }
  }

  function extract(node: any, currentPath: string, keyName: string, isRequired = true) {
    if (!node || typeof node !== 'object') return;

    const nodeType = node.type || (node.properties ? 'object' : node.items ? 'array' : 'string');

    if (nodeType === 'object' && node.properties) {
      const requiredSet = new Set<string>(Array.isArray(node.required) ? node.required : []);
      for (const [k, child] of Object.entries(node.properties)) {
        const nextPath = currentPath ? `${currentPath}.${k}` : k;
        extract(child, nextPath, k, requiredSet.has(k));
      }
      return;
    }

    if (nodeType === 'array' && node.items) {
      extract(node.items, currentPath ? `${currentPath}[0]` : `${keyName}[0]`, `${keyName}[0]`, true);
      return;
    }

    const fieldPath = currentPath || (keyName !== 'root' ? keyName : 'field');
    const existing = existingMap.get(fieldPath) || renamedMap.get(fieldPath);

    // Leaf field
    const enumValues = extractEnumValues(node) || (existing?.enumValues ? existing.enumValues : undefined);
    let sampleVal =
      node.example !== undefined
        ? node.example
        : Array.isArray(node.examples) && node.examples.length > 0
        ? node.examples[0]
        : node.default !== undefined
        ? node.default
        : existing?.sampleValue;

    if (sampleVal === undefined && enumValues && enumValues.length > 0) {
      sampleVal = enumValues[0];
    }

    let formatLabel = node.format ? `Format: ${node.format}` : existing?.formatLabel || 'Standar';

    if (enumValues && enumValues.length > 0) {
      formatLabel = `Enum (${enumValues.length} opsi: ${enumValues.slice(0, 3).join(', ')}${enumValues.length > 3 ? '...' : ''})`;
    } else if (node.pattern) {
      formatLabel = `Pola Regex (${node.pattern.slice(0, 20)}...)`;
    }

    if (sampleVal === undefined) {
      if (nodeType === 'string') {
        sampleVal = node.pattern ? 'sample_value' : (node.description || 'sample');
      } else if (nodeType === 'integer') {
        sampleVal = node.minimum !== undefined ? node.minimum : 1;
      } else if (nodeType === 'number') {
        sampleVal = node.minimum !== undefined ? node.minimum : 26.11;
      } else if (nodeType === 'boolean') {
        sampleVal = true;
      } else if (nodeType === 'null') {
        sampleVal = null;
      }
    }

    let autoRegex = node.pattern;
    if (!autoRegex && enumValues && enumValues.length > 0) {
      autoRegex = `^(${enumValues.map((e: string) => e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})$`;
    } else if (!autoRegex && existing?.regexPattern && existing.regexPattern !== '^.+$') {
      autoRegex = existing.regexPattern;
    }

    // Preserve minLength, maxLength, minValue, maxValue from existing if not specified in schema node
    const finalMinLength =
      node.minLength !== undefined
        ? node.minLength
        : existing?.minLength !== undefined
        ? existing.minLength
        : undefined;

    const finalMaxLength =
      node.maxLength !== undefined
        ? node.maxLength
        : existing?.maxLength !== undefined
        ? existing.maxLength
        : undefined;

    const finalMinValue =
      node.minimum !== undefined
        ? node.minimum
        : existing?.minValue !== undefined
        ? existing.minValue
        : undefined;

    const finalMaxValue =
      node.maximum !== undefined
        ? node.maximum
        : existing?.maxValue !== undefined
        ? existing.maxValue
        : undefined;

    fields.push({
      path: fieldPath,
      key: keyName !== 'root' ? keyName : fieldPath,
      type:
        nodeType === 'integer'
          ? 'integer'
          : nodeType === 'number'
          ? 'number'
          : nodeType === 'boolean'
          ? 'boolean'
          : nodeType === 'null'
          ? 'null'
          : 'string',
      sampleValue: sampleVal,
      regexPattern: autoRegex || (nodeType === 'string' ? (existing?.regexPattern || '^.+$') : ''),
      flags: '',
      formatLabel,
      description: node.description || existing?.description || `Field ${keyName}`,
      confidence: enumValues || node.pattern || existing?.confidence === 'custom' ? 'high' : 'general',
      schemaType: nodeType,
      isRequired: isRequired !== undefined ? isRequired : (existing?.isRequired ?? true),
      minLength: finalMinLength,
      maxLength: finalMaxLength,
      minValue: finalMinValue,
      maxValue: finalMaxValue,
      enumValues,
      typeOverride: existing?.typeOverride,
      isCustomized: true,
    });
  }

  extract(normalized, '', 'root', true);
  const samplePayload = generateSamplePayloadFromFields(fields);

  return {
    fields,
    samplePayload,
    title,
    description,
  };
}

export function getPathValue(obj: any, path: string): any {
  if (!obj || typeof obj !== 'object') return undefined;

  const rawTokens = path.split('.');
  let curr = obj;

  for (const t of rawTokens) {
    if (curr === undefined || curr === null) return undefined;
    if (t.includes('[0]')) {
      const base = t.replace('[0]', '');
      if (base) {
        curr = curr[base];
      }
      if (Array.isArray(curr) && curr.length > 0) {
        curr = curr[0];
      } else {
        return undefined;
      }
    } else {
      curr = curr[t];
    }
  }

  return curr;
}

export function syncSampleValuesFromPayload(
  payloadObj: any,
  currentFields: JsonFieldRegex[]
): JsonFieldRegex[] {
  if (!payloadObj || typeof payloadObj !== 'object') return currentFields;

  return currentFields.map((field) => {
    const val = getPathValue(payloadObj, field.path);
    if (val !== undefined) {
      return {
        ...field,
        sampleValue: val,
      };
    }
    return field;
  });
}

export function inferTypeOverride(field: JsonFieldRegex): FieldTypeOverride {
  if (field.typeOverride) return field.typeOverride;

  const pattern = field.regexPattern || '';
  const label = (field.formatLabel || '').toLowerCase();
  const key = (field.key || '').toLowerCase();

  if (
    pattern === '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$' ||
    label.includes('email') ||
    label.includes('surel') ||
    key.includes('email') ||
    key.includes('surel')
  ) {
    return 'email';
  }

  if (
    field.confidence === 'custom' ||
    (field.isCustomized && pattern && !['^.+$', '^.*$', '^-?\\d+$', '^-?\\d+(\\.\\d+)?$'].includes(pattern))
  ) {
    return 'custom_regex';
  }

  if (field.type === 'number' || field.type === 'integer') {
    return 'number';
  }

  return 'string';
}

export function applyTypeOverride(
  field: JsonFieldRegex,
  override: FieldTypeOverride,
  customPatternInput?: string
): JsonFieldRegex {
  if (override === 'string') {
    return {
      ...field,
      typeOverride: 'string',
      type: 'string',
      schemaType: 'string',
      regexPattern: '^.+$',
      formatLabel: 'Teks String Umum',
      confidence: 'general',
      isCustomized: true,
    };
  }

  if (override === 'number') {
    let sample = field.sampleValue;
    if (typeof sample === 'string') {
      const parsedNum = parseFloat(sample.replace(',', '.'));
      if (!isNaN(parsedNum)) sample = parsedNum;
    }
    return {
      ...field,
      typeOverride: 'number',
      type: 'number',
      schemaType: 'number',
      sampleValue: sample !== undefined ? sample : 0,
      regexPattern: '^-?\\d+(\\.\\d+)?$',
      formatLabel: 'Angka Numerik (Float/Int)',
      confidence: 'high',
      isCustomized: true,
    };
  }

  if (override === 'email') {
    return {
      ...field,
      typeOverride: 'email',
      type: 'string',
      schemaType: 'string',
      regexPattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
      formatLabel: 'Email (RFC 5322)',
      description: field.description || 'Format alamat email valid',
      minLength: 5,
      maxLength: 254,
      confidence: 'high',
      isCustomized: true,
    };
  }

  if (override === 'custom_regex') {
    const pattern = customPatternInput || (field.regexPattern && field.regexPattern !== '^.+$' ? field.regexPattern : '^.+$');
    return {
      ...field,
      typeOverride: 'custom_regex',
      regexPattern: pattern,
      formatLabel: 'Custom Regex Pola',
      confidence: 'custom',
      isCustomized: true,
    };
  }

  return field;
}

export function validateJsonAgainstSchema(
  payloadObj: any,
  fields: JsonFieldRegex[]
): SchemaValidationResult {
  const errors: SchemaValidationError[] = [];
  const errorMap: Record<string, SchemaValidationError[]> = {};

  if (!payloadObj || typeof payloadObj !== 'object') {
    const rootErr: SchemaValidationError = {
      path: 'root',
      key: 'root',
      rule: 'type',
      message: 'Payload JSON harus berupa object atau array yang valid.',
      actualValue: payloadObj,
      expected: 'object / array',
    };
    return {
      isValid: false,
      totalErrors: 1,
      errors: [rootErr],
      errorMap: { root: [rootErr] },
    };
  }

  function addError(err: SchemaValidationError, fieldPathKey?: string) {
    errors.push(err);
    const key = fieldPathKey || err.path;
    if (!errorMap[key]) errorMap[key] = [];
    errorMap[key].push(err);

    if (fieldPathKey && fieldPathKey !== err.path) {
      if (!errorMap[err.path]) errorMap[err.path] = [];
      errorMap[err.path].push(err);
    }
  }

  function validateValue(val: any, field: JsonFieldRegex, actualPath: string) {
    // 1. Mandatory check
    if (val === undefined) {
      if (field.isRequired) {
        addError(
          {
            path: actualPath,
            key: field.key,
            rule: 'required',
            message: `Field '${field.key}' wajib ada (mandatory), tetapi tidak ditemukan.`,
            actualValue: undefined,
            expected: 'Wajib diisi',
          },
          field.path
        );
      }
      return;
    }

    // 2. Null check
    if (val === null) {
      if (field.type !== 'null') {
        addError(
          {
            path: actualPath,
            key: field.key,
            rule: 'type',
            message: `Field bernilai null, diharapkan tipe ${field.type}.`,
            actualValue: null,
            expected: field.type,
          },
          field.path
        );
      }
      return;
    }

    // 3. Enum check
    if (field.enumValues && field.enumValues.length > 0) {
      const strVal = String(val);
      if (!field.enumValues.includes(strVal)) {
        addError(
          {
            path: actualPath,
            key: field.key,
            rule: 'enum',
            message: `Nilai "${strVal}" tidak ada dalam pilihan enum: [${field.enumValues.join(', ')}].`,
            actualValue: val,
            expected: `Salah satu dari [${field.enumValues.join(', ')}]`,
          },
          field.path
        );
        return;
      }
    }

    // 4. Type & Constraint check
    if (field.type === 'string') {
      if (typeof val !== 'string') {
        addError(
          {
            path: actualPath,
            key: field.key,
            rule: 'type',
            message: `Diharapkan string, tetapi menerima ${typeof val} (${JSON.stringify(val)}).`,
            actualValue: val,
            expected: 'string',
          },
          field.path
        );
        return;
      }

      // Min length
      if (field.minLength !== undefined && val.length < field.minLength) {
        addError(
          {
            path: actualPath,
            key: field.key,
            rule: 'min_length',
            message: `Panjang teks (${val.length} kar.) kurang dari minimum (${field.minLength} kar.).`,
            actualValue: val.length,
            expected: `>= ${field.minLength} karakter`,
          },
          field.path
        );
      }

      // Max length
      if (field.maxLength !== undefined && val.length > field.maxLength) {
        addError(
          {
            path: actualPath,
            key: field.key,
            rule: 'max_length',
            message: `Panjang teks (${val.length} kar.) melebihi maksimum (${field.maxLength} kar.).`,
            actualValue: val.length,
            expected: `<= ${field.maxLength} karakter`,
          },
          field.path
        );
      }

      // Email validation if typeOverride === 'email'
      const isEmail =
        field.typeOverride === 'email' ||
        field.regexPattern === '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$' ||
        field.formatLabel?.toLowerCase().includes('email');

      if (isEmail) {
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(val)) {
          addError(
            {
              path: actualPath,
              key: field.key,
              rule: 'regex',
              message: `Nilai "${val}" bukan format alamat email yang valid (RFC 5322).`,
              actualValue: val,
              expected: 'user@domain.tld',
            },
            field.path
          );
        }
      } else if (field.regexPattern && field.regexPattern !== '^.+$' && field.regexPattern !== '^.*$') {
        try {
          const reg = new RegExp(field.regexPattern, field.flags || '');
          if (!reg.test(val)) {
            addError(
              {
                path: actualPath,
                key: field.key,
                rule: 'regex',
                message: `Nilai "${val}" tidak cocok dengan regex: ${field.regexPattern}`,
                actualValue: val,
                expected: field.regexPattern,
              },
              field.path
            );
          }
        } catch {
          // ignore invalid regex in test
        }
      }
    } else if (field.type === 'number' || field.type === 'integer') {
      if (typeof val !== 'number' || isNaN(val)) {
        addError(
          {
            path: actualPath,
            key: field.key,
            rule: 'type',
            message: `Diharapkan angka (${field.type}), tetapi menerima ${typeof val} (${JSON.stringify(val)}).`,
            actualValue: val,
            expected: field.type,
          },
          field.path
        );
        return;
      }

      if (field.type === 'integer' && !Number.isInteger(val)) {
        addError(
          {
            path: actualPath,
            key: field.key,
            rule: 'type',
            message: `Diharapkan bilangan bulat (integer), tetapi menerima pecahan desimal (${val}).`,
            actualValue: val,
            expected: 'integer',
          },
          field.path
        );
      }

      if (field.minValue !== undefined && val < field.minValue) {
        addError(
          {
            path: actualPath,
            key: field.key,
            rule: 'min_value',
            message: `Nilai angka (${val}) lebih kecil dari batas minimum (${field.minValue}).`,
            actualValue: val,
            expected: `>= ${field.minValue}`,
          },
          field.path
        );
      }

      if (field.maxValue !== undefined && val > field.maxValue) {
        addError(
          {
            path: actualPath,
            key: field.key,
            rule: 'max_value',
            message: `Nilai angka (${val}) lebih besar dari batas maksimum (${field.maxValue}).`,
            actualValue: val,
            expected: `<= ${field.maxValue}`,
          },
          field.path
        );
      }

      if (
        field.regexPattern &&
        field.regexPattern !== '^-?\\d+$' &&
        field.regexPattern !== '^-?\\d+(\\.\\d+)?$'
      ) {
        try {
          const reg = new RegExp(field.regexPattern, field.flags || '');
          if (!reg.test(String(val))) {
            addError(
              {
                path: actualPath,
                key: field.key,
                rule: 'regex',
                message: `Nilai angka (${val}) tidak cocok dengan regex: ${field.regexPattern}`,
                actualValue: val,
                expected: field.regexPattern,
              },
              field.path
            );
          }
        } catch {
          // ignore
        }
      }
    } else if (field.type === 'boolean') {
      if (typeof val !== 'boolean') {
        addError(
          {
            path: actualPath,
            key: field.key,
            rule: 'type',
            message: `Diharapkan boolean (true/false), tetapi menerima ${typeof val}.`,
            actualValue: val,
            expected: 'boolean',
          },
          field.path
        );
      }
    } else if (field.type === 'array') {
      if (!Array.isArray(val)) {
        addError(
          {
            path: actualPath,
            key: field.key,
            rule: 'type',
            message: `Diharapkan array, tetapi menerima ${typeof val}.`,
            actualValue: val,
            expected: 'array',
          },
          field.path
        );
      } else {
        if (field.minLength !== undefined && val.length < field.minLength) {
          addError(
            {
              path: actualPath,
              key: field.key,
              rule: 'min_length',
              message: `Jumlah item array (${val.length}) kurang dari batas minimum (${field.minLength}).`,
              actualValue: val.length,
              expected: `>= ${field.minLength}`,
            },
            field.path
          );
        }
        if (field.maxLength !== undefined && val.length > field.maxLength) {
          addError(
            {
              path: actualPath,
              key: field.key,
              rule: 'max_length',
              message: `Jumlah item array (${val.length}) melebihi batas maksimum (${field.maxLength}).`,
              actualValue: val.length,
              expected: `<= ${field.maxLength}`,
            },
            field.path
          );
        }
      }
    }
  }

  for (const field of fields) {
    const isArrayItem = field.path.includes('[0]');

    if (isArrayItem) {
      const segments = field.path.split('.');
      const arraySegmentIdx = segments.findIndex((s) => s.includes('[0]'));
      if (arraySegmentIdx !== -1) {
        const arrayProp = segments[arraySegmentIdx].replace('[0]', '');
        const arrayParentPath = segments.slice(0, arraySegmentIdx).join('.');
        const parent = arrayParentPath ? getPathValue(payloadObj, arrayParentPath) : payloadObj;
        const arrayVal = parent ? parent[arrayProp] : undefined;

        if (arrayVal === undefined) {
          if (field.isRequired) {
            addError(
              {
                path: field.path,
                key: field.key,
                rule: 'required',
                message: `Array '${arrayProp}' wajib ada dalam payload.`,
                actualValue: undefined,
                expected: 'Array terdefinisi',
              },
              field.path
            );
          }
          continue;
        }

        if (!Array.isArray(arrayVal)) {
          addError(
            {
              path: field.path,
              key: field.key,
              rule: 'type',
              message: `Field '${arrayProp}' harus berupa array, tetapi menerima ${typeof arrayVal}.`,
              actualValue: arrayVal,
              expected: 'array',
            },
            field.path
          );
          continue;
        }

        if (arrayVal.length === 0 && field.isRequired) {
          addError(
            {
              path: field.path,
              key: field.key,
              rule: 'min_length',
              message: `Array '${arrayProp}' tidak boleh kosong (minimal 1 item).`,
              actualValue: 0,
              expected: 'Minimal 1 item',
            },
            field.path
          );
          continue;
        }

        const subPathSuffix = segments.slice(arraySegmentIdx + 1).join('.');
        arrayVal.forEach((item: any, idx: number) => {
          const itemVal = subPathSuffix ? getPathValue(item, subPathSuffix) : item;
          const currentItemPath = subPathSuffix
            ? `${arrayProp}[${idx}].${subPathSuffix}`
            : `${arrayProp}[${idx}]`;

          validateValue(itemVal, field, currentItemPath);
        });
      }
    } else {
      const val = getPathValue(payloadObj, field.path);
      validateValue(val, field, field.path);
    }
  }

  return {
    isValid: errors.length === 0,
    totalErrors: errors.length,
    errors,
    errorMap,
  };
}

export const DEFAULT_SAVED_SCHEMAS: SavedJsonSchema[] = [
  {
    id: 'schema-ecom-checkout',
    title: 'Order Checkout & Identitas Indonesia',
    group: 'E-Commerce',
    description: 'Skema lengkap transaksi checkout pesanan online dengan NIK, nomor HP +62, tanggal cut-off (26,11), dan mata uang Rupiah.',
    schemaJson: JSON.stringify(
      {
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        title: 'OrderCheckoutSchema',
        description: 'Skema validasi pesanan e-commerce Indonesia.',
        type: 'object',
        properties: {
          order_id: { type: 'string', pattern: '^TRX-\\d{8}-\\d{4}$', description: 'Nomor identifikasi unik pesanan (TRX-YYYYMMDD-XXXX)', example: 'TRX-20261109-8472' },
          pelanggan: {
            type: 'object',
            properties: {
              nik: { type: 'string', pattern: '^[1-9][0-9]{15}$', minLength: 16, maxLength: 16, description: 'Nomor Induk Kependudukan 16 digit KTP', example: '3201012304950001' },
              nama: { type: 'string', minLength: 3, maxLength: 100, description: 'Nama lengkap pembeli sesuai KTP', example: 'Budi Santoso' },
              email: { type: 'string', pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$', description: 'Surel aktif konfirmasi pesanan', example: 'budi.santoso@perusahaan.co.id' },
              nomor_hp: { type: 'string', pattern: '^(\\+62|62|0)8[1-9][0-9]{6,10}$', description: 'Nomor WhatsApp / Ponsel Indonesia', example: '+6281234567890' },
              kode_pos: { type: 'string', pattern: '^[1-9][0-9]{4}$', minLength: 5, maxLength: 5, description: 'Kode pos alamat pengiriman (5 digit)', example: '12190' }
            },
            required: ['nik', 'nama', 'email', 'nomor_hp', 'kode_pos']
          },
          pembayaran: {
            type: 'object',
            properties: {
              metode: { type: 'string', description: 'Metode transfer Virtual Account / QRIS', example: 'BCA_VIRTUAL_ACCOUNT' },
              total_rupiah: { type: 'string', pattern: '^Rp\\s?[0-9]{1,3}(\\.[0-9]{3})*(,[0-9]{2})?$', description: 'Nominal total pembayaran berformat Rupiah', example: 'Rp 1.450.000' },
              tanggal_cut_off: { type: 'string', pattern: '^(0[1-9]|[12]\\d|3[01])[,.](0[1-9]|1[0-2])$', minLength: 5, maxLength: 5, description: 'Tanggal singkat cut off penagihan (DD,MM contoh 26,11)', example: '26,11' },
              status_lunas: { type: 'boolean', description: 'Status pembayaran lunas atau belum', example: true }
            },
            required: ['metode', 'total_rupiah', 'tanggal_cut_off', 'status_lunas']
          }
        },
        required: ['order_id', 'pelanggan', 'pembayaran']
      },
      null,
      2
    ),
    samplePayloadJson: JSON.stringify(
      {
        order_id: 'TRX-20261109-8472',
        pelanggan: {
          nik: '3201012304950001',
          nama: 'Budi Santoso',
          email: 'budi.santoso@perusahaan.co.id',
          nomor_hp: '+6281234567890',
          kode_pos: '12190'
        },
        pembayaran: {
          metode: 'BCA_VIRTUAL_ACCOUNT',
          total_rupiah: 'Rp 1.450.000',
          tanggal_cut_off: '26,11',
          status_lunas: true
        }
      },
      null,
      2
    ),
    fieldsConfig: [
      {
        path: 'order_id',
        key: 'order_id',
        type: 'string',
        sampleValue: 'TRX-20261109-8472',
        regexPattern: '^TRX-\\d{8}-\\d{4}$',
        flags: '',
        formatLabel: 'Kode Transaksi TRX',
        description: 'Nomor identifikasi unik pesanan (TRX-YYYYMMDD-XXXX)',
        confidence: 'high',
        schemaType: 'string',
        isRequired: true,
        minLength: 17,
        maxLength: 17,
      },
      {
        path: 'pelanggan.nik',
        key: 'nik',
        type: 'string',
        sampleValue: '3201012304950001',
        regexPattern: '^[1-9][0-9]{15}$',
        flags: '',
        formatLabel: 'NIK KTP RI (16 Digit)',
        description: 'Nomor Induk Kependudukan 16 digit KTP resmi Dukcapil',
        confidence: 'high',
        schemaType: 'string',
        isRequired: true,
        minLength: 16,
        maxLength: 16,
      },
      {
        path: 'pelanggan.nama',
        key: 'nama',
        type: 'string',
        sampleValue: 'Budi Santoso',
        regexPattern: '^[a-zA-Z\\s]{3,100}$',
        flags: '',
        formatLabel: 'Nama Lengkap',
        description: 'Nama lengkap pembeli sesuai kartu identitas resmi',
        confidence: 'high',
        schemaType: 'string',
        isRequired: true,
        minLength: 3,
        maxLength: 100,
      },
      {
        path: 'pelanggan.email',
        key: 'email',
        type: 'string',
        sampleValue: 'budi.santoso@perusahaan.co.id',
        regexPattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
        flags: '',
        formatLabel: 'Email (RFC 5322)',
        description: 'Surel aktif untuk pengiriman invoice dan konfirmasi transaksi',
        confidence: 'high',
        schemaType: 'string',
        isRequired: true,
        minLength: 5,
        maxLength: 254,
      },
      {
        path: 'pelanggan.nomor_hp',
        key: 'nomor_hp',
        type: 'string',
        sampleValue: '+6281234567890',
        regexPattern: '^(\\+62|62|0)8[1-9][0-9]{6,10}$',
        flags: '',
        formatLabel: 'Nomor HP Indonesia (+62/08)',
        description: 'Nomor WhatsApp atau ponsel Indonesia untuk notifikasi kurir',
        confidence: 'high',
        schemaType: 'string',
        isRequired: true,
        minLength: 10,
        maxLength: 15,
      },
      {
        path: 'pelanggan.kode_pos',
        key: 'kode_pos',
        type: 'string',
        sampleValue: '12190',
        regexPattern: '^[1-9][0-9]{4}$',
        flags: '',
        formatLabel: 'Kode Pos Indonesia (5 Digit)',
        description: 'Kode pos alamat pengiriman (5 digit tidak diawali 0)',
        confidence: 'high',
        schemaType: 'string',
        isRequired: true,
        minLength: 5,
        maxLength: 5,
      },
      {
        path: 'pembayaran.metode',
        key: 'metode',
        type: 'string',
        sampleValue: 'BCA_VIRTUAL_ACCOUNT',
        regexPattern: '^(BCA_VIRTUAL_ACCOUNT|MANDIRI_VA|BRI_VA|QRIS|CREDIT_CARD)$',
        flags: '',
        formatLabel: 'Enum (5 opsi metode bayar)',
        description: 'Metode transfer Virtual Account / QRIS / Kartu Kredit',
        confidence: 'high',
        schemaType: 'string',
        isRequired: true,
        enumValues: ['BCA_VIRTUAL_ACCOUNT', 'MANDIRI_VA', 'BRI_VA', 'QRIS', 'CREDIT_CARD'],
        minLength: 3,
        maxLength: 30,
      },
      {
        path: 'pembayaran.total_rupiah',
        key: 'total_rupiah',
        type: 'string',
        sampleValue: 'Rp 1.450.000',
        regexPattern: '^Rp\\s?[0-9]{1,3}(\\.[0-9]{3})*(,[0-9]{2})?$',
        flags: '',
        formatLabel: 'Format Rupiah (Rp)',
        description: 'Nominal total pembayaran dengan simbol Rp dan pemisah ribuan',
        confidence: 'high',
        schemaType: 'string',
        isRequired: true,
        minLength: 4,
        maxLength: 30,
      },
      {
        path: 'pembayaran.tanggal_cut_off',
        key: 'tanggal_cut_off',
        type: 'string',
        sampleValue: '26,11',
        regexPattern: '^(0[1-9]|[12]\\d|3[01])[,.](0[1-9]|1[0-2])$',
        flags: '',
        formatLabel: 'Tanggal Singkat (DD,MM: misal 26,11)',
        description: 'Tanggal cut-off penagihan bulanan berformat hari dan bulan (26,11)',
        confidence: 'high',
        schemaType: 'string',
        isRequired: true,
        minLength: 5,
        maxLength: 5,
      },
      {
        path: 'pembayaran.status_lunas',
        key: 'status_lunas',
        type: 'boolean',
        sampleValue: true,
        regexPattern: '^(true|false)$',
        flags: '',
        formatLabel: 'Nilai Logika (Boolean)',
        description: 'Status verifikasi pembayaran apakah sudah lunas atau belum',
        confidence: 'high',
        schemaType: 'boolean',
        isRequired: true,
      },
    ],
    createdAt: 1731190000000,
    updatedAt: 1731190000000,
  },
  {
    id: 'schema-auth-kyc',
    title: 'Autentikasi Pengguna & Profil Akun',
    group: 'Autentikasi & Akun',
    description: 'Skema registrasi akun SaaS dengan UUID v4, username alfanumerik, JWT token, dan alamat IP login.',
    schemaJson: JSON.stringify(
      {
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        title: 'UserAuthSchema',
        description: 'Skema autentikasi akun pengguna dan session JWT.',
        type: 'object',
        properties: {
          user_id: { type: 'string', pattern: '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$', minLength: 36, maxLength: 36, description: 'ID pengguna format UUID v4', example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479' },
          username: { type: 'string', pattern: '^[a-zA-Z0-9_-]{3,30}$', minLength: 3, maxLength: 30, description: 'Nama pengguna alfanumerik', example: 'dev_alex_2026' },
          email: { type: 'string', pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$', description: 'Surel terdaftar pengguna', example: 'alexander@techcorp.io' },
          last_login_ip: { type: 'string', pattern: '^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$', description: 'Alamat IPv4 login terakhir', example: '192.168.1.105' },
          created_at: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?(Z|[+-]\\d{2}:\\d{2})?$', description: 'Waktu registrasi akun ISO 8601', example: '2026-01-15T08:30:00Z' }
        },
        required: ['user_id', 'username', 'email', 'last_login_ip', 'created_at']
      },
      null,
      2
    ),
    samplePayloadJson: JSON.stringify(
      {
        user_id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
        username: 'dev_alex_2026',
        email: 'alexander@techcorp.io',
        last_login_ip: '192.168.1.105',
        created_at: '2026-01-15T08:30:00Z'
      },
      null,
      2
    ),
    fieldsConfig: [
      {
        path: 'user_id',
        key: 'user_id',
        type: 'string',
        sampleValue: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
        regexPattern: '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$',
        flags: '',
        formatLabel: 'UUID v4 (36 Karakter)',
        description: 'ID pengguna unik sistem bertaraf global (UUID v4)',
        confidence: 'high',
        schemaType: 'string',
        isRequired: true,
        minLength: 36,
        maxLength: 36,
      },
      {
        path: 'username',
        key: 'username',
        type: 'string',
        sampleValue: 'dev_alex_2026',
        regexPattern: '^[a-zA-Z0-9_-]{3,30}$',
        flags: '',
        formatLabel: 'Alfanumerik Bersih',
        description: 'Nama pengguna alfanumerik 3-30 karakter',
        confidence: 'high',
        schemaType: 'string',
        isRequired: true,
        minLength: 3,
        maxLength: 30,
      },
      {
        path: 'email',
        key: 'email',
        type: 'string',
        sampleValue: 'alexander@techcorp.io',
        regexPattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
        flags: '',
        formatLabel: 'Email (RFC 5322)',
        description: 'Alamat surel verifikasi akun terdaftar',
        confidence: 'high',
        schemaType: 'string',
        isRequired: true,
        minLength: 5,
        maxLength: 254,
      },
      {
        path: 'last_login_ip',
        key: 'last_login_ip',
        type: 'string',
        sampleValue: '192.168.1.105',
        regexPattern: '^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$',
        flags: '',
        formatLabel: 'Alamat IPv4',
        description: 'Alamat protokol internet IPv4 saat aktivitas login terakhir',
        confidence: 'high',
        schemaType: 'string',
        isRequired: true,
        minLength: 7,
        maxLength: 15,
      },
      {
        path: 'created_at',
        key: 'created_at',
        type: 'string',
        sampleValue: '2026-01-15T08:30:00Z',
        regexPattern: '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?(Z|[+-]\\d{2}:\\d{2})?$',
        flags: '',
        formatLabel: 'Tanggal & Waktu ISO 8601',
        description: 'Waktu pembuatan akun berstandar UTC (ISO 8601)',
        confidence: 'high',
        schemaType: 'string',
        isRequired: true,
        minLength: 20,
        maxLength: 30,
      },
    ],
    createdAt: 1731190100000,
    updatedAt: 1731190100000,
  },
  {
    id: 'schema-fin-tax',
    title: 'Faktur Pajak & Transaksi Bank (Desimal Koma)',
    group: 'Finansial & Pembayaran',
    description: 'Skema pelaporan pajak dan transaksi perbankan dengan NPWP 16 digit, desimal koma (26,11), dan tanggal tempo.',
    schemaJson: JSON.stringify(
      {
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        title: 'TaxInvoiceSchema',
        description: 'Skema faktur pajak dan pembayaran dengan desimal koma.',
        type: 'object',
        properties: {
          nomor_faktur: { type: 'string', pattern: '^010\\.\\d{3}-\\d{2}\\.\\d{8}$', description: 'Nomor seri faktur pajak standar DJP', example: '010.900-26.11000847' },
          npwp_badan: { type: 'string', pattern: '^([0-9]{2}\\.[0-9]{3}\\.[0-9]{3}\\.[0-9]{1}-[0-9]{3}\\.[0-9]{3}|[0-9]{15,16})$', minLength: 15, maxLength: 20, description: 'NPWP perusahaan 15 atau 16 digit', example: '01.234.567.8-901.000' },
          nilai_desimal_koma: { type: 'string', pattern: '^-?\\d+([.,]\\d+)?$', minLength: 5, maxLength: 5, description: 'Nilai desimal string koma (26,11)', example: '26,11' },
          tanggal_tempo: { type: 'string', pattern: '^(0[1-9]|[12]\\d|3[01])[,.](0[1-9]|1[0-2])$', minLength: 5, maxLength: 5, description: 'Tanggal jatuh tempo hari dan bulan (26,11)', example: '26,11' },
          nilai_pokok: { type: 'number', minimum: 0, maximum: 500000000, description: 'Nilai dasar pengenaan pajak dalam angka murni', example: 2611000 }
        },
        required: ['nomor_faktur', 'npwp_badan', 'nilai_desimal_koma', 'tanggal_tempo', 'nilai_pokok']
      },
      null,
      2
    ),
    samplePayloadJson: JSON.stringify(
      {
        nomor_faktur: '010.900-26.11000847',
        npwp_badan: '01.234.567.8-901.000',
        nilai_desimal_koma: '26,11',
        tanggal_tempo: '26,11',
        nilai_pokok: 2611000
      },
      null,
      2
    ),
    fieldsConfig: [
      {
        path: 'nomor_faktur',
        key: 'nomor_faktur',
        type: 'string',
        sampleValue: '010.900-26.11000847',
        regexPattern: '^010\\.\\d{3}-\\d{2}\\.\\d{8}$',
        flags: '',
        formatLabel: 'Nomor Seri Faktur Pajak',
        description: 'Nomor seri faktur pajak standar Direktorat Jenderal Pajak RI',
        confidence: 'high',
        schemaType: 'string',
        isRequired: true,
        minLength: 19,
        maxLength: 19,
      },
      {
        path: 'npwp_badan',
        key: 'npwp_badan',
        type: 'string',
        sampleValue: '01.234.567.8-901.000',
        regexPattern: '^([0-9]{2}\\.[0-9]{3}\\.[0-9]{3}\\.[0-9]{1}-[0-9]{3}\\.[0-9]{3}|[0-9]{15,16})$',
        flags: '',
        formatLabel: 'NPWP Indonesia (15/16 Digit)',
        description: 'Nomor Pokok Wajib Pajak entitas badan usaha',
        confidence: 'high',
        schemaType: 'string',
        isRequired: true,
        minLength: 15,
        maxLength: 20,
      },
      {
        path: 'nilai_desimal_koma',
        key: 'nilai_desimal_koma',
        type: 'string',
        sampleValue: '26,11',
        regexPattern: '^-?\\d+([.,]\\d+)?$',
        flags: '',
        formatLabel: 'String Desimal Koma (misal: 26,11)',
        description: 'Nilai besaran pecahan dengan format desimal koma (26,11)',
        confidence: 'high',
        schemaType: 'string',
        isRequired: true,
        minLength: 5,
        maxLength: 5,
      },
      {
        path: 'tanggal_tempo',
        key: 'tanggal_tempo',
        type: 'string',
        sampleValue: '26,11',
        regexPattern: '^(0[1-9]|[12]\\d|3[01])[,.](0[1-9]|1[0-2])$',
        flags: '',
        formatLabel: 'Tanggal Singkat (DD,MM)',
        description: 'Tanggal jatuh tempo tagihan berformat hari dan bulan (26,11)',
        confidence: 'high',
        schemaType: 'string',
        isRequired: true,
        minLength: 5,
        maxLength: 5,
      },
      {
        path: 'nilai_pokok',
        key: 'nilai_pokok',
        type: 'number',
        sampleValue: 2611000,
        regexPattern: '^-?\\d+(\\.\\d+)?$',
        flags: '',
        formatLabel: 'Bilangan Desimal (Float)',
        description: 'Nilai dasar pengenaan pajak dalam angka numerik murni',
        confidence: 'high',
        schemaType: 'number',
        isRequired: true,
        minValue: 0,
        maxValue: 500000000,
      },
    ],
    createdAt: 1731190200000,
    updatedAt: 1731190200000,
  },
  {
    id: 'schema-iot-fleet',
    title: 'Telemetri IoT & Armada Logistik Kendaraan',
    group: 'IoT & Logistik',
    description: 'Skema pengiriman data armada kendaraan ekspedisi dengan Plat Nomor RI, IPv4 gateway, sensor suhu, dan status online.',
    schemaJson: JSON.stringify(
      {
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        title: 'FleetTelemetrySchema',
        description: 'Skema telemetri sensor armada kendaraan pengiriman.',
        type: 'object',
        properties: {
          plat_kendaraan: { type: 'string', pattern: '^[A-Z]{1,2}\\s[1-9][0-9]{0,3}\\s[A-Z]{1,3}$', minLength: 5, maxLength: 12, description: 'Plat nomor polisi kendaraan ekspedisi (misal: B 1234 ABC)', example: 'B 1234 ABC' },
          ip_gateway: { type: 'string', pattern: '^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$', description: 'Alamat IPv4 modem gateway kendaraan', example: '10.240.0.12' },
          suhu_ruang: { type: 'number', minimum: -20, maximum: 50, description: 'Suhu boks muatan berpendingin dalam derajat Celsius', example: 4.5 },
          status_online: { type: 'boolean', description: 'Indikator ketersambungan telemetry ke server pusat', example: true }
        },
        required: ['plat_kendaraan', 'ip_gateway', 'suhu_ruang', 'status_online']
      },
      null,
      2
    ),
    samplePayloadJson: JSON.stringify(
      {
        plat_kendaraan: 'B 1234 ABC',
        ip_gateway: '10.240.0.12',
        suhu_ruang: 4.5,
        status_online: true
      },
      null,
      2
    ),
    fieldsConfig: [
      {
        path: 'plat_kendaraan',
        key: 'plat_kendaraan',
        type: 'string',
        sampleValue: 'B 1234 ABC',
        regexPattern: '^[A-Z]{1,2}\\s[1-9][0-9]{0,3}\\s[A-Z]{1,3}$',
        flags: '',
        formatLabel: 'Plat Nomor Kendaraan RI',
        description: 'Plat nomor polisi kendaraan ekspedisi resmi (misal: B 1234 ABC)',
        confidence: 'high',
        schemaType: 'string',
        isRequired: true,
        minLength: 5,
        maxLength: 12,
      },
      {
        path: 'ip_gateway',
        key: 'ip_gateway',
        type: 'string',
        sampleValue: '10.240.0.12',
        regexPattern: '^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$',
        flags: '',
        formatLabel: 'Alamat IPv4',
        description: 'Alamat IPv4 modem gateway telemetry kendaraan',
        confidence: 'high',
        schemaType: 'string',
        isRequired: true,
        minLength: 7,
        maxLength: 15,
      },
      {
        path: 'suhu_ruang',
        key: 'suhu_ruang',
        type: 'number',
        sampleValue: 4.5,
        regexPattern: '^-?\\d+(\\.\\d+)?$',
        flags: '',
        formatLabel: 'Bilangan Desimal (Float)',
        description: 'Suhu boks muatan berpendingin dalam derajat Celsius',
        confidence: 'high',
        schemaType: 'number',
        isRequired: true,
        minValue: -20,
        maxValue: 50,
      },
      {
        path: 'status_online',
        key: 'status_online',
        type: 'boolean',
        sampleValue: true,
        regexPattern: '^(true|false)$',
        flags: '',
        formatLabel: 'Nilai Logika (Boolean)',
        description: 'Indikator ketersambungan data telemetri ke cloud server',
        confidence: 'high',
        schemaType: 'boolean',
        isRequired: true,
      },
    ],
    createdAt: 1731190300000,
    updatedAt: 1731190300000,
  },
];

export interface SavedSchemaCollectionBundle {
  format: 'regexstudio-schema-collection';
  version: number;
  exportedAt: string;
  totalSchemas: number;
  schemas: SavedJsonSchema[];
}

export function serializeSavedSchemasCollection(schemas: SavedJsonSchema[]): string {
  const bundle: SavedSchemaCollectionBundle = {
    format: 'regexstudio-schema-collection',
    version: 1,
    exportedAt: new Date().toISOString(),
    totalSchemas: schemas.length,
    schemas: schemas.map((s) => ({
      ...s,
      fieldsConfig: Array.isArray(s.fieldsConfig) ? s.fieldsConfig.map((f) => ({ ...f })) : [],
    })),
  };
  return JSON.stringify(bundle, null, 2);
}

export function parseSavedSchemasCollection(rawText: string): {
  schemas: SavedJsonSchema[];
  error?: string;
} {
  if (!rawText || !rawText.trim()) {
    return { schemas: [], error: 'File atau teks JSON kosong.' };
  }

  let parsed: any;
  try {
    parsed = JSON.parse(rawText);
  } catch (err: any) {
    return { schemas: [], error: `Format JSON tidak valid: ${err.message}` };
  }

  let rawItems: any[] = [];
  if (Array.isArray(parsed)) {
    rawItems = parsed;
  } else if (parsed && typeof parsed === 'object' && Array.isArray(parsed.schemas)) {
    rawItems = parsed.schemas;
  } else if (
    parsed &&
    typeof parsed === 'object' &&
    (Array.isArray(parsed.fieldsConfig) || typeof parsed.schemaJson === 'string')
  ) {
    rawItems = [parsed];
  } else {
    return {
      schemas: [],
      error:
        'Struktur file tidak dikenali. Pastikan file berasal dari fitur Export Koleksi Skema (array atau properti "schemas").',
    };
  }

  if (rawItems.length === 0) {
    return { schemas: [], error: 'Koleksi tidak berisi skema apa pun.' };
  }

  const now = Date.now();
  const normalized: SavedJsonSchema[] = [];

  for (let i = 0; i < rawItems.length; i++) {
    const item = rawItems[i];
    if (!item || typeof item !== 'object') continue;

    let fieldsConfig: JsonFieldRegex[] = [];
    if (Array.isArray(item.fieldsConfig) && item.fieldsConfig.length > 0) {
      fieldsConfig = item.fieldsConfig
        .filter((f: any) => f && typeof f === 'object' && typeof f.path === 'string')
        .map((f: any) => ({
          ...f,
          key: typeof f.key === 'string' && f.key ? f.key : f.path.split('.').pop() || f.path,
          type: f.type || 'string',
          regexPattern: typeof f.regexPattern === 'string' ? f.regexPattern : '',
          flags: typeof f.flags === 'string' ? f.flags : '',
          formatLabel: typeof f.formatLabel === 'string' ? f.formatLabel : 'Standar',
          description: typeof f.description === 'string' ? f.description : '',
          confidence: f.confidence || 'general',
          schemaType: f.schemaType || f.type || 'string',
          isRequired: typeof f.isRequired === 'boolean' ? f.isRequired : true,
        }));
    } else if (typeof item.schemaJson === 'string') {
      try {
        const schemaObj = JSON.parse(item.schemaJson);
        const extracted = parseSchemaToFieldsAndSample(schemaObj);
        fieldsConfig = extracted.fields;
      } catch {
        // skip invalid schemaJson
      }
    }

    if (fieldsConfig.length === 0) continue;

    const title =
      typeof item.title === 'string' && item.title.trim()
        ? item.title.trim()
        : `Skema Impor ${i + 1}`;
    const group =
      typeof item.group === 'string' && item.group.trim() ? item.group.trim() : 'Umum';
    const description =
      typeof item.description === 'string' ? item.description : '';
    const id =
      typeof item.id === 'string' && item.id.trim()
        ? item.id.trim()
        : `schema-import-${now}-${i}`;

    const samplePayloadJson =
      typeof item.samplePayloadJson === 'string' && item.samplePayloadJson.trim()
        ? item.samplePayloadJson
        : JSON.stringify(generateSamplePayloadFromFields(fieldsConfig), null, 2);

    const schemaJson =
      typeof item.schemaJson === 'string' && item.schemaJson.trim()
        ? item.schemaJson
        : generateJsonSchemaFromFields(fieldsConfig, title.replace(/\s+/g, '') || 'ApiPayloadSchema', description);

    normalized.push({
      id,
      title,
      group,
      description,
      schemaJson,
      samplePayloadJson,
      fieldsConfig,
      createdAt: typeof item.createdAt === 'number' ? item.createdAt : now,
      updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : now,
    });
  }

  if (normalized.length === 0) {
    return {
      schemas: [],
      error: 'Tidak ada skema valid yang dapat diimpor dari file ini.',
    };
  }

  return { schemas: normalized };
}

export function mergeSavedSchemas(
  existing: SavedJsonSchema[],
  incoming: SavedJsonSchema[],
  mode: 'merge' | 'replace'
): { merged: SavedJsonSchema[]; addedCount: number; updatedCount: number } {
  // Deduplicate incoming by id (last wins)
  const uniqueIncomingMap = new Map<string, SavedJsonSchema>();
  for (const item of incoming) {
    uniqueIncomingMap.set(item.id, item);
  }
  const uniqueIncoming = Array.from(uniqueIncomingMap.values());

  if (mode === 'replace') {
    return {
      merged: uniqueIncoming,
      addedCount: uniqueIncoming.length,
      updatedCount: 0,
    };
  }

  const existingById = new Map<string, number>();
  const result = existing.map((s, idx) => {
    existingById.set(s.id, idx);
    return s;
  });

  const newlyAdded: SavedJsonSchema[] = [];
  let updatedCount = 0;

  for (const item of uniqueIncoming) {
    const existingIdx = existingById.get(item.id);
    if (existingIdx !== undefined) {
      result[existingIdx] = item;
      updatedCount++;
    } else {
      newlyAdded.push(item);
    }
  }

  return {
    merged: [...newlyAdded, ...result],
    addedCount: newlyAdded.length,
    updatedCount,
  };
}



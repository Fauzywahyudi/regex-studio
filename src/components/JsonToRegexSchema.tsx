import React, { useState, useMemo, useRef } from 'react';
import {
  Braces,
  Copy,
  Check,
  Download,
  FileCode2,
  Table,
  ExternalLink,
  AlertCircle,
  AlertTriangle,
  FileJson,
  SlidersHorizontal,
  RotateCcw,
  CheckSquare,
  Square,
  Search,
  CheckCircle2,
  BookmarkPlus,
  Folder,
  Layers,
  Trash2,
  FileText,
  UploadCloud,
  Eye,
  Plus,
  X,
  Sparkles,
  Save,
  RefreshCw,
  Tag,
  ListFilter,
  Mail,
  Hash,
  Type,
  Code,
  ShieldCheck,
  ShieldAlert,
  CheckCheck,
  Filter,
  Pencil,
  FileUp,
} from 'lucide-react';
import {
  analyzeJsonFields,
  generateJsonSchemaFromFields,
  generateZodSchema,
  generateOpenApiSchema,
  generateSamplePayloadFromFields,
  parseSchemaToFieldsAndSample,
  syncSampleValuesFromPayload,
  setPathValue,
  renamePathInObject,
  isJsonSchemaObject,
  inferTypeOverride,
  applyTypeOverride,
  validateJsonAgainstSchema,
  serializeSavedSchemasCollection,
  parseSavedSchemasCollection,
  mergeSavedSchemas,
  REGEX_FORMAT_PRESETS,
  DEFAULT_SAVED_SCHEMAS,
} from '../utils/jsonSchemaGenerator';
import {
  JsonFieldRegex,
  SavedJsonSchema,
  FieldTypeOverride,
  SchemaValidationError,
  SchemaValidationResult,
} from '../types/regex';

interface JsonToRegexSchemaProps {
  onLoadRegexToBuilder: (pattern: string, flags: string, sampleData: string) => void;
}

const PRESET_JSON_EXAMPLES: Record<string, { label: string; data: any }> = {
  ecommerce_id: {
    label: 'E-Commerce & Pelanggan Indonesia',
    data: {
      order_id: 'TRX-20261109-8472',
      customer: {
        nik: '3201012304950001',
        nama_lengkap: 'Budi Santoso',
        email: 'budi.santoso@perusahaan.co.id',
        nomor_hp: '+6281234567890',
        kode_pos: '12190',
        npwp: '01.234.567.8-901.000',
      },
      pembayaran: {
        metode: 'BCA_VIRTUAL_ACCOUNT',
        total_rupiah: 'Rp 1.450.000',
        tanggal_cut_off: '26,11',
        diskon_desimal: '26,11',
        waktu_transaksi: '2026-11-09T20:45:00Z',
        is_paid: true,
      },
      item: [
        {
          sku: 'LAPTOP-PRO-14',
          nama_produk: 'Laptop Ultrabook 14 Inci',
          jumlah: 1,
          harga_satuan: 14500000,
        },
      ],
    },
  },
  decimal_dates: {
    label: 'Desimal (26,11) & Tanggal Singkat',
    data: {
      id_pembukuan: 'BK-2026-NOV',
      tanggal_transaksi: '26,11',
      tanggal_tempo: '26.11',
      nilai_desimal_koma: '26,11',
      persentase_pajak: '11,5',
      kurs_usd: '15.820,50',
      total_bersih: 2611000,
      catatan: 'Contoh input string desimal koma (26,11) yang dapat berfungsi sebagai tanggal hari dan bulan.',
      status_aktif: true,
    },
  },
  auth_saas: {
    label: 'Autentikasi Pengguna & Developer SaaS',
    data: {
      user_id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      username: 'dev_alex_2026',
      email: 'alexander@techcorp.io',
      role: 'SUPERADMIN',
      jwt_token:
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFsZXgiLCJpYXQiOjE1MTYyMzkwMjJ9.45c43d5236b28',
      avatar_color: '#6366f1',
      last_login_ip: '192.168.1.105',
      website_portfolio: 'https://alexander.dev/portfolio',
      created_at: '2026-01-15T08:30:00Z',
    },
  },
  iot_telemetry: {
    label: 'IoT Telemetri Sensor & Smart City',
    data: {
      device_serial: 'IOT-SMART-8821',
      server_ipv4: '10.240.0.12',
      firmware_version: 'v2.4.1',
      readings: {
        suhu_celsius: 27.5,
        kelembaban_persen: 68,
        kualitas_udara_aqi: 45,
        status_online: true,
      },
      recorded_at: '2026-11-09T20:55:00.000Z',
    },
  },
};

export const JsonToRegexSchema: React.FC<JsonToRegexSchemaProps> = ({ onLoadRegexToBuilder }) => {
  const [jsonInput, setJsonInput] = useState(() =>
    JSON.stringify(PRESET_JSON_EXAMPLES.ecommerce_id.data, null, 2)
  );
  const [outputFormat, setOutputFormat] = useState<
    'table' | 'sample' | 'jsonschema' | 'zod' | 'openapi' | 'saved'
  >('table');
  const [copied, setCopied] = useState(false);
  const [fieldSearch, setFieldSearch] = useState('');

  // Store for new enum text input per field path
  const [newEnumInputs, setNewEnumInputs] = useState<Record<string, string>>({});

  // Saved Schemas Store
  const [savedSchemas, setSavedSchemas] = useState<SavedJsonSchema[]>(() => {
    try {
      const stored = localStorage.getItem('regexstudio_saved_schemas');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return DEFAULT_SAVED_SCHEMAS;
  });

  // Track if we are editing an existing saved schema
  const [activeSavedSchemaId, setActiveSavedSchemaId] = useState<string | null>(null);

  // Current active schema metadata
  const [currentSchemaTitle, setCurrentSchemaTitle] = useState('Order Checkout Indonesia');
  const [currentSchemaGroup, setCurrentSchemaGroup] = useState('E-Commerce');
  const [currentSchemaDescription, setCurrentSchemaDescription] = useState(
    'Skema validasi API dengan aturan regex, batas per field, dan opsi enum.'
  );

  // Modals state
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importSchemaText, setImportSchemaText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  // Export / Import All Saved Schemas Collection modal state
  const [isImportCollectionModalOpen, setIsImportCollectionModalOpen] = useState(false);
  const [importCollectionText, setImportCollectionText] = useState('');
  const [importCollectionFileName, setImportCollectionFileName] = useState<string | null>(null);
  const [importCollectionMode, setImportCollectionMode] = useState<'merge' | 'replace'>('merge');
  const collectionFileInputRef = useRef<HTMLInputElement>(null);

  // Filter state for Saved Schemas Tab
  const [schemaSearch, setSchemaSearch] = useState('');
  const [selectedGroupFilter, setSelectedGroupFilter] = useState('Semua');

  // Type Override filter for the customization table: 'all' | FieldTypeOverride | 'errors'
  const [typeOverrideFilter, setTypeOverrideFilter] = useState<
    'all' | FieldTypeOverride | 'errors'
  >('all');
  const [showValidationDetails, setShowValidationDetails] = useState(false);

  // Inline field name editing state
  const [editingFieldPath, setEditingFieldPath] = useState<string | null>(null);
  const [editingFieldNameInput, setEditingFieldNameInput] = useState('');

  // Save Modal Form state
  const [saveTitle, setSaveTitle] = useState('');
  const [saveGroup, setSaveGroup] = useState('');
  const [saveNewGroupInput, setSaveNewGroupInput] = useState('');
  const [saveDescription, setSaveDescription] = useState('');
  const [saveMode, setSaveMode] = useState<'update' | 'new'>('update');
  const [saveSuccessMsg, setSaveSuccessMsg] = useState(false);

  // In-app Delete Confirmation Modal & Toast state (avoids blocked window.confirm)
  const [schemaToDelete, setSchemaToDelete] = useState<SavedJsonSchema | null>(null);
  const [deleteToast, setDeleteToast] = useState<string | null>(null);

  // Parsed JSON representation of jsonInput
  const parsedData = useMemo(() => {
    try {
      const obj = JSON.parse(jsonInput);
      return {
        isValid: true,
        obj,
        error: null,
      };
    } catch (err: any) {
      return {
        isValid: false,
        obj: null,
        error: err.message || 'JSON tidak valid',
      };
    }
  }, [jsonInput]);

  // Initial field configuration initialized once from default JSON
  const [fieldsConfig, setFieldsConfig] = useState<JsonFieldRegex[]>(() => {
    try {
      const initialObj = PRESET_JSON_EXAMPLES.ecommerce_id.data;
      const initialFields = analyzeJsonFields(initialObj);
      // add default enum options for payment method
      return initialFields.map((f) => {
        if (f.path === 'pembayaran.metode') {
          return {
            ...f,
            enumValues: ['BCA_VIRTUAL_ACCOUNT', 'MANDIRI_VA', 'BRI_VA', 'QRIS', 'CREDIT_CARD'],
            regexPattern: '^(BCA_VIRTUAL_ACCOUNT|MANDIRI_VA|BRI_VA|QRIS|CREDIT_CARD)$',
            formatLabel: 'Enum (5 opsi metode bayar)',
          };
        }
        return f;
      });
    } catch {
      return [];
    }
  });

  // Persist saved schemas to localStorage
  const persistSavedSchemas = (schemas: SavedJsonSchema[]) => {
    setSavedSchemas(schemas);
    try {
      localStorage.setItem('regexstudio_saved_schemas', JSON.stringify(schemas));
    } catch (e) {
      console.error('Gagal menyimpan schema ke localStorage', e);
    }
  };

  // Explicitly generate or refresh fields from current JSON input
  const handleGenerateSchemaFromJson = () => {
    if (!parsedData.isValid || !parsedData.obj) return;

    if (isJsonSchemaObject(parsedData.obj)) {
      handleImportDirectObject(parsedData.obj);
      return;
    }

    const generated = analyzeJsonFields(parsedData.obj, fieldsConfig);
    setFieldsConfig(generated);
    setOutputFormat('table');
    setDeleteToast(`Tabel kustomisasi diperbarui (${generated.length} field terdeteksi).`);
    setTimeout(() => setDeleteToast(null), 2500);
  };

  // Dynamically analyze fields when user edits or pastes JSON into jsonInput textarea
  const handleJsonInputChange = (val: string) => {
    setJsonInput(val);
    try {
      const parsed = JSON.parse(val);
      if (parsed && typeof parsed === 'object') {
        if (isJsonSchemaObject(parsed)) {
          // Banner will show 1-click schema extraction; do not treat schema as payload data
          return;
        }

        // Dynamically extract new fields while preserving existing customizations
        setFieldsConfig((prev) => analyzeJsonFields(parsed, prev));
      }
    } catch {
      // skip sync while JSON has syntax error during typing
    }
  };

  // Field override handlers (Direct manipulation)
  const handleUpdateField = (path: string, updates: Partial<JsonFieldRegex>) => {
    setFieldsConfig((prev) =>
      prev.map((f) => {
        if (f.path === path) {
          return {
            ...f,
            ...updates,
            isCustomized: true,
          };
        }
        return f;
      })
    );
  };

  // Field Rename Handlers (updates path and key without modifying min/max length or regex constraints)
  const handleStartRenameField = (path: string) => {
    setEditingFieldPath(path);
    setEditingFieldNameInput(path);
  };

  const handleConfirmRenameField = (oldPath: string) => {
    const trimmed = editingFieldNameInput.trim();
    if (!trimmed || trimmed === oldPath) {
      setEditingFieldPath(null);
      return;
    }

    let newPath = trimmed;
    let newKey = trimmed;
    if (oldPath.includes('.')) {
      const parent = oldPath.slice(0, oldPath.lastIndexOf('.'));
      if (!trimmed.includes('.')) {
        newPath = `${parent}.${trimmed}`;
        newKey = trimmed;
      } else {
        newPath = trimmed;
        newKey = trimmed.slice(trimmed.lastIndexOf('.') + 1);
      }
    } else {
      newPath = trimmed;
      newKey = trimmed;
    }

    // 1. Update fieldsConfig while preserving 100% of minLength, maxLength, regex, etc.
    setFieldsConfig((prev) =>
      prev.map((f) => {
        if (f.path === oldPath) {
          return {
            ...f,
            path: newPath,
            key: newKey,
            isCustomized: true,
          };
        }
        return f;
      })
    );

    // 2. Update jsonInput by renaming key in payload
    setJsonInput((prevJson) => {
      try {
        const obj = JSON.parse(prevJson);
        const renamedObj = renamePathInObject(obj, oldPath, newPath);
        return JSON.stringify(renamedObj, null, 2);
      } catch {
        return prevJson;
      }
    });

    // 3. If currently editing a saved schema, keep saved schema updated
    if (activeSavedSchemaId) {
      setSavedSchemas((prev) =>
        prev.map((s) => {
          if (s.id === activeSavedSchemaId) {
            const updatedFields = s.fieldsConfig.map((f) => {
              if (f.path === oldPath) {
                return { ...f, path: newPath, key: newKey, isCustomized: true };
              }
              return f;
            });
            let updatedPayload = s.samplePayloadJson;
            try {
              const pObj = JSON.parse(s.samplePayloadJson);
              const rObj = renamePathInObject(pObj, oldPath, newPath);
              updatedPayload = JSON.stringify(rObj, null, 2);
            } catch {
              // ignore
            }
            return {
              ...s,
              fieldsConfig: updatedFields,
              samplePayloadJson: updatedPayload,
              updatedAt: Date.now(),
            };
          }
          return s;
        })
      );
    }

    setEditingFieldPath(null);
    setDeleteToast(
      `Field "${oldPath}" berhasil diubah menjadi "${newPath}". Min/max length dan regex tetap dipertahankan.`
    );
    setTimeout(() => setDeleteToast(null), 3500);
  };

  // Manual Type Override handler (toggle between string, number, email, custom_regex)
  const handleSetTypeOverride = (path: string, override: FieldTypeOverride) => {
    setFieldsConfig((prev) =>
      prev.map((f) => {
        if (f.path === path) {
          const updated = applyTypeOverride(f, override);
          // If sampleValue needs adjustment to match new override type
          if (override === 'number' && typeof updated.sampleValue === 'string') {
            const num = parseFloat(updated.sampleValue.replace(',', '.'));
            if (!isNaN(num)) {
              updated.sampleValue = num;
            }
          } else if (override === 'string' && typeof updated.sampleValue === 'number') {
            updated.sampleValue = String(updated.sampleValue);
          } else if (override === 'email' && (!updated.sampleValue || !String(updated.sampleValue).includes('@'))) {
            updated.sampleValue = 'user@example.com';
          }
          return updated;
        }
        return f;
      })
    );
  };

  // Real-time JSON Schema validation against current input JSON payload
  const validationResult = useMemo<SchemaValidationResult>(() => {
    if (!parsedData.isValid || !parsedData.obj) {
      return {
        isValid: false,
        totalErrors: 0,
        errors: [],
        errorMap: {},
      };
    }
    return validateJsonAgainstSchema(parsedData.obj, fieldsConfig);
  }, [parsedData, fieldsConfig]);

  // Aggregate statistics for manual type overrides
  const typeOverrideStats = useMemo(() => {
    const counts: Record<FieldTypeOverride, number> = {
      string: 0,
      number: 0,
      email: 0,
      custom_regex: 0,
    };
    fieldsConfig.forEach((f) => {
      const ov = inferTypeOverride(f);
      counts[ov] = (counts[ov] || 0) + 1;
    });
    return counts;
  }, [fieldsConfig]);

  // Update sample value from table and bidirectional sync to jsonInput
  const handleUpdateSampleValue = (path: string, rawVal: any) => {
    handleUpdateField(path, { sampleValue: rawVal });
    setJsonInput((prevJson) => {
      try {
        const obj = JSON.parse(prevJson);
        setPathValue(obj, path, rawVal);
        return JSON.stringify(obj, null, 2);
      } catch {
        return prevJson;
      }
    });
  };

  // Enum management handlers
  const handleAddEnumOption = (path: string) => {
    const rawVal = newEnumInputs[path] || '';
    const trimmed = rawVal.trim();
    if (!trimmed) return;

    setFieldsConfig((prev) =>
      prev.map((f) => {
        if (f.path === path) {
          const currentEnums = f.enumValues ? [...f.enumValues] : [];
          if (currentEnums.includes(trimmed)) return f;
          const updatedEnums = [...currentEnums, trimmed];
          const pattern = `^(${updatedEnums.map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})$`;
          const newSample =
            f.sampleValue && updatedEnums.includes(String(f.sampleValue))
              ? f.sampleValue
              : updatedEnums[0];

          // Also update sample in jsonInput request payload
          setJsonInput((prevJson) => {
            try {
              const obj = JSON.parse(prevJson);
              setPathValue(obj, path, newSample);
              return JSON.stringify(obj, null, 2);
            } catch {
              return prevJson;
            }
          });

          return {
            ...f,
            enumValues: updatedEnums,
            regexPattern: pattern,
            formatLabel: `Enum (${updatedEnums.length} opsi)`,
            sampleValue: newSample,
            isCustomized: true,
          };
        }
        return f;
      })
    );

    setNewEnumInputs((prev) => ({ ...prev, [path]: '' }));
  };

  const handleRemoveEnumOption = (path: string, optToRemove: string) => {
    setFieldsConfig((prev) =>
      prev.map((f) => {
        if (f.path === path) {
          const currentEnums = f.enumValues || [];
          const updatedEnums = currentEnums.filter((v) => v !== optToRemove);
          if (updatedEnums.length === 0) {
            return {
              ...f,
              enumValues: undefined,
              formatLabel: 'Teks Bebas',
              regexPattern: '^.+$',
              isCustomized: true,
            };
          }
          const pattern = `^(${updatedEnums.map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})$`;
          const newSample = updatedEnums.includes(String(f.sampleValue))
            ? f.sampleValue
            : updatedEnums[0];

          // Also update sample in jsonInput request payload
          setJsonInput((prevJson) => {
            try {
              const obj = JSON.parse(prevJson);
              setPathValue(obj, path, newSample);
              return JSON.stringify(obj, null, 2);
            } catch {
              return prevJson;
            }
          });

          return {
            ...f,
            enumValues: updatedEnums,
            regexPattern: pattern,
            formatLabel: `Enum (${updatedEnums.length} opsi)`,
            sampleValue: newSample,
            isCustomized: true,
          };
        }
        return f;
      })
    );
  };

  const handleInitializeEnum = (path: string, initialOption?: string) => {
    setFieldsConfig((prev) =>
      prev.map((f) => {
        if (f.path === path) {
          const initial = initialOption || String(f.sampleValue || 'OPSI_1');
          const updatedEnums = [initial];
          const pattern = `^(${initial.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})$`;

          // sync to request payload
          setJsonInput((prevJson) => {
            try {
              const obj = JSON.parse(prevJson);
              setPathValue(obj, path, initial);
              return JSON.stringify(obj, null, 2);
            } catch {
              return prevJson;
            }
          });

          return {
            ...f,
            enumValues: updatedEnums,
            regexPattern: pattern,
            formatLabel: 'Enum (1 opsi)',
            sampleValue: initial,
            isCustomized: true,
          };
        }
        return f;
      })
    );
  };

  const handleToggleMandatory = (path: string) => {
    setFieldsConfig((prev) =>
      prev.map((f) => {
        if (f.path === path) {
          return {
            ...f,
            isRequired: !f.isRequired,
            isCustomized: true,
          };
        }
        return f;
      })
    );
  };

  const handleSetAllMandatory = (status: boolean) => {
    setFieldsConfig((prev) =>
      prev.map((f) => ({
        ...f,
        isRequired: status,
        isCustomized: true,
      }))
    );
  };

  const handleApplyPreset = (path: string, presetId: string) => {
    const preset = REGEX_FORMAT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;

    setFieldsConfig((prev) =>
      prev.map((f) => {
        if (f.path === path) {
          return {
            ...f,
            regexPattern: preset.pattern,
            formatLabel: preset.label,
            description: f.description || preset.description,
            type: preset.type,
            schemaType: preset.type,
            minLength: preset.defaultMin,
            maxLength: preset.defaultMax,
            enumValues: undefined,
            isCustomized: true,
          };
        }
        return f;
      })
    );
  };

  // Reset all fields to fresh inferred state from current JSON input
  const handleResetAllFields = () => {
    if (parsedData.isValid && parsedData.obj) {
      setFieldsConfig(analyzeJsonFields(parsedData.obj));
    }
  };

  // Generate Sample Payload from current fieldsConfig
  const liveSamplePayload = useMemo(() => {
    if (fieldsConfig.length === 0) return {};
    return generateSamplePayloadFromFields(fieldsConfig);
  }, [fieldsConfig]);

  const liveSamplePayloadJson = useMemo(() => {
    return JSON.stringify(liveSamplePayload, null, 2);
  }, [liveSamplePayload]);

  // Generate JSON Schema DIRECTLY from fieldsConfig so max lengths, descriptions, enums, and examples are strictly preserved
  const jsonSchemaCode = useMemo(() => {
    return generateJsonSchemaFromFields(
      fieldsConfig,
      currentSchemaTitle.replace(/\s+/g, '') || 'ApiPayloadSchema',
      currentSchemaDescription
    );
  }, [fieldsConfig, currentSchemaTitle, currentSchemaDescription]);

  const zodSchemaCode = useMemo(() => {
    if (!parsedData.isValid || !parsedData.obj) return '';
    return generateZodSchema(parsedData.obj, 'apiPayloadSchema', fieldsConfig);
  }, [parsedData, fieldsConfig]);

  const openApiSchemaCode = useMemo(() => {
    if (!parsedData.isValid || !parsedData.obj) return '';
    return generateOpenApiSchema(parsedData.obj, fieldsConfig);
  }, [parsedData, fieldsConfig]);

  const handleFormatJson = () => {
    if (parsedData.isValid && parsedData.obj) {
      setJsonInput(JSON.stringify(parsedData.obj, null, 2));
    }
  };

  const handleApplySampleAsInput = () => {
    setJsonInput(liveSamplePayloadJson);
    setOutputFormat('table');
  };

  const handleCopyCode = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadFile = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Available groups for filtering and saving
  const existingGroups = useMemo(() => {
    const set = new Set<string>();
    savedSchemas.forEach((s) => {
      if (s.group && s.group.trim()) set.add(s.group.trim());
    });
    return Array.from(set).sort();
  }, [savedSchemas]);

  // Filtered fields for the interactive table
  const filteredFields = useMemo(() => {
    let list = fieldsConfig;

    if (typeOverrideFilter !== 'all') {
      if (typeOverrideFilter === 'errors') {
        list = list.filter((f) => !!validationResult.errorMap[f.path]);
      } else {
        list = list.filter((f) => inferTypeOverride(f) === typeOverrideFilter);
      }
    }

    if (!fieldSearch.trim()) return list;
    const q = fieldSearch.toLowerCase();
    return list.filter(
      (f) =>
        f.path.toLowerCase().includes(q) ||
        f.key.toLowerCase().includes(q) ||
        f.formatLabel.toLowerCase().includes(q) ||
        (f.description && f.description.toLowerCase().includes(q)) ||
        (f.enumValues && f.enumValues.some((e) => e.toLowerCase().includes(q)))
    );
  }, [fieldsConfig, fieldSearch, typeOverrideFilter, validationResult.errorMap]);

  // Filtered saved schemas
  const filteredSavedSchemas = useMemo(() => {
    return savedSchemas.filter((schema) => {
      const matchesGroup =
        selectedGroupFilter === 'Semua' || schema.group === selectedGroupFilter;
      const q = schemaSearch.toLowerCase().trim();
      if (!q) return matchesGroup;

      const matchesSearch =
        schema.title.toLowerCase().includes(q) ||
        schema.group.toLowerCase().includes(q) ||
        schema.description.toLowerCase().includes(q) ||
        schema.fieldsConfig.some(
          (f) =>
            f.key.toLowerCase().includes(q) ||
            f.path.toLowerCase().includes(q) ||
            (f.description && f.description.toLowerCase().includes(q)) ||
            (f.enumValues && f.enumValues.some((e) => e.toLowerCase().includes(q)))
        );

      return matchesGroup && matchesSearch;
    });
  }, [savedSchemas, selectedGroupFilter, schemaSearch]);

  // Open Save Modal
  const handleOpenSaveModal = () => {
    setSaveTitle(currentSchemaTitle || 'Skema API Kustom');
    setSaveGroup(currentSchemaGroup || (existingGroups[0] || 'Umum'));
    setSaveNewGroupInput('');
    setSaveDescription(currentSchemaDescription || 'Skema validasi JSON dengan deskripsi per field.');
    setSaveMode(activeSavedSchemaId ? 'update' : 'new');
    setSaveSuccessMsg(false);
    setIsSaveModalOpen(true);
  };

  // Confirm Save or Update Schema
  const handleConfirmSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!saveTitle.trim()) return;

    const groupToUse = saveNewGroupInput.trim() ? saveNewGroupInput.trim() : saveGroup.trim() || 'Umum';

    if (activeSavedSchemaId && saveMode === 'update') {
      // Update existing schema without duplicating or breaking max lengths
      const updated = savedSchemas.map((s) => {
        if (s.id === activeSavedSchemaId) {
          return {
            ...s,
            title: saveTitle.trim(),
            group: groupToUse,
            description: saveDescription.trim(),
            schemaJson: jsonSchemaCode,
            samplePayloadJson: liveSamplePayloadJson,
            fieldsConfig: fieldsConfig.map((f) => ({ ...f })),
            updatedAt: Date.now(),
          };
        }
        return s;
      });
      persistSavedSchemas(updated);
    } else {
      // Create new saved schema
      const newId = `schema-${Date.now()}`;
      const newSchemaItem: SavedJsonSchema = {
        id: newId,
        title: saveTitle.trim(),
        group: groupToUse,
        description: saveDescription.trim(),
        schemaJson: jsonSchemaCode,
        samplePayloadJson: liveSamplePayloadJson,
        fieldsConfig: fieldsConfig.map((f) => ({ ...f })),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      const updated = [newSchemaItem, ...savedSchemas];
      persistSavedSchemas(updated);
      setActiveSavedSchemaId(newId);
    }

    setCurrentSchemaTitle(saveTitle.trim());
    setCurrentSchemaGroup(groupToUse);
    setCurrentSchemaDescription(saveDescription.trim());

    setSaveSuccessMsg(true);
    setTimeout(() => {
      setIsSaveModalOpen(false);
      setSaveSuccessMsg(false);
    }, 800);
  };

  // Load a saved schema into the active workspace AND synchronize the request payload and JSON schema samples
  const handleLoadSavedSchema = (schema: SavedJsonSchema) => {
    setActiveSavedSchemaId(schema.id);
    setCurrentSchemaTitle(schema.title);
    setCurrentSchemaGroup(schema.group);
    setCurrentSchemaDescription(schema.description);

    const clonedFields = schema.fieldsConfig.map((f) => ({ ...f }));
    let finalFields = clonedFields;

    // Synchronize sample values from saved payload so example in JSON schema matches
    if (schema.samplePayloadJson) {
      try {
        const payloadObj = JSON.parse(schema.samplePayloadJson);
        finalFields = syncSampleValuesFromPayload(payloadObj, clonedFields);
      } catch {
        // fallback
      }
    }

    setFieldsConfig(finalFields);
    setJsonInput(schema.samplePayloadJson);
    setOutputFormat('table');
  };

  // Request to delete a saved schema (opens in-app modal)
  const handleRequestDeleteSavedSchema = (schema: SavedJsonSchema, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSchemaToDelete(schema);
  };

  // Confirm delete saved schema
  const handleConfirmDeleteSavedSchema = () => {
    if (!schemaToDelete) return;
    const id = schemaToDelete.id;
    const title = schemaToDelete.title;
    const updated = savedSchemas.filter((s) => s.id !== id);
    persistSavedSchemas(updated);
    if (activeSavedSchemaId === id) {
      setActiveSavedSchemaId(null);
    }
    setSchemaToDelete(null);
    setDeleteToast(`Skema "${title}" berhasil dihapus dari penyimpanan.`);
    setTimeout(() => setDeleteToast(null), 3000);
  };

  // Exit active saved schema editing mode
  const handleExitActiveSavedSchema = () => {
    setActiveSavedSchemaId(null);
    setCurrentSchemaTitle('');
    setCurrentSchemaGroup('');
    setCurrentSchemaDescription('');
  };

  // Export all saved schemas collection as a single backup JSON file
  const handleExportAllSchemas = () => {
    if (savedSchemas.length === 0) return;
    const content = serializeSavedSchemasCollection(savedSchemas);
    const dateStamp = new Date().toISOString().slice(0, 10);
    handleDownloadFile(
      content,
      `koleksi-skema-json-${dateStamp}.json`,
      'application/json'
    );
    setDeleteToast(`Berhasil mengekspor ${savedSchemas.length} skema tersimpan ke file JSON.`);
    setTimeout(() => setDeleteToast(null), 3000);
  };

  // Live preview & validation for Import Collection modal
  const parsedCollectionPreview = useMemo(() => {
    if (!importCollectionText.trim()) {
      return { schemas: [] as SavedJsonSchema[], error: undefined as string | undefined };
    }
    return parseSavedSchemasCollection(importCollectionText);
  }, [importCollectionText]);

  const handleOpenImportCollectionModal = () => {
    setImportCollectionText('');
    setImportCollectionFileName(null);
    setImportCollectionMode('merge');
    if (collectionFileInputRef.current) {
      collectionFileInputRef.current.value = '';
    }
    setIsImportCollectionModalOpen(true);
  };

  const handleCollectionFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportCollectionFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = typeof ev.target?.result === 'string' ? ev.target.result : '';
      setImportCollectionText(text);
    };
    reader.readAsText(file);
  };

  const handleConfirmImportCollection = () => {
    const parsed = parseSavedSchemasCollection(importCollectionText);
    if (parsed.error || parsed.schemas.length === 0) return;

    const { merged, addedCount, updatedCount } = mergeSavedSchemas(
      savedSchemas,
      parsed.schemas,
      importCollectionMode
    );

    persistSavedSchemas(merged);
    if (activeSavedSchemaId && !merged.some((s) => s.id === activeSavedSchemaId)) {
      setActiveSavedSchemaId(null);
    }
    setSelectedGroupFilter('Semua');
    setIsImportCollectionModalOpen(false);
    setOutputFormat('saved');

    const msg =
      importCollectionMode === 'replace'
        ? `Koleksi diganti dengan ${addedCount} skema dari file impor.`
        : `Berhasil mengimpor koleksi (${addedCount} ditambahkan${updatedCount > 0 ? `, ${updatedCount} diperbarui` : ''}).`;
    setDeleteToast(msg);
    setTimeout(() => setDeleteToast(null), 3500);
  };

  // Direct import when user pastes a full JSON schema into the Request Payload textarea
  const handleImportDirectObject = (obj: any) => {
    try {
      const parsed = parseSchemaToFieldsAndSample(obj, fieldsConfig);
      if (parsed.fields.length > 0) {
        setActiveSavedSchemaId(null);
        setFieldsConfig(parsed.fields);
        setJsonInput(JSON.stringify(parsed.samplePayload, null, 2));
        setCurrentSchemaTitle(parsed.title || 'Skema Terdeteksi');
        setCurrentSchemaGroup('Umum');
        setCurrentSchemaDescription(parsed.description || 'Skema hasil ekstraksi JSON Schema');
        setOutputFormat('table');
      }
    } catch (err: any) {
      console.error('Gagal mengekstrak JSON Schema:', err);
    }
  };

  // Parse & Import Raw JSON Schema and synchronize the request payload and examples
  const handleImportJsonSchema = () => {
    setImportError(null);
    try {
      const obj = JSON.parse(importSchemaText);
      const parsed = parseSchemaToFieldsAndSample(obj, fieldsConfig);

      if (parsed.fields.length === 0) {
        setImportError('Tidak ditemukan properti objek yang valid dalam skema JSON ini.');
        return;
      }

      setActiveSavedSchemaId(null);
      const clonedFields = parsed.fields.map((f) => ({ ...f }));
      const payloadString = JSON.stringify(parsed.samplePayload, null, 2);

      setFieldsConfig(clonedFields);
      setJsonInput(payloadString);
      setCurrentSchemaTitle(parsed.title || 'Skema Impor');
      setCurrentSchemaGroup('Umum');
      setCurrentSchemaDescription(parsed.description || 'Skema yang diimpor dari JSON Schema');
      setIsImportModalOpen(false);
      setOutputFormat('table');
    } catch (err: any) {
      setImportError(`Gagal membaca JSON Schema: ${err.message}`);
    }
  };

  // Load preset template
  const handleLoadPresetTemplate = (key: string, item: any) => {
    setActiveSavedSchemaId(null);
    const newFields = analyzeJsonFields(item.data);
    if (key === 'ecommerce_id') {
      const enhanced = newFields.map((f) => {
        if (f.path === 'pembayaran.metode') {
          return {
            ...f,
            enumValues: ['BCA_VIRTUAL_ACCOUNT', 'MANDIRI_VA', 'BRI_VA', 'QRIS', 'CREDIT_CARD'],
            regexPattern: '^(BCA_VIRTUAL_ACCOUNT|MANDIRI_VA|BRI_VA|QRIS|CREDIT_CARD)$',
            formatLabel: 'Enum (5 opsi metode bayar)',
          };
        }
        return f;
      });
      setFieldsConfig(enhanced);
    } else {
      setFieldsConfig(newFields);
    }

    setJsonInput(JSON.stringify(item.data, null, 2));
    setCurrentSchemaTitle(item.label);
    if (key === 'ecommerce_id') setCurrentSchemaGroup('E-Commerce');
    else if (key === 'auth_saas') setCurrentSchemaGroup('Autentikasi & Akun');
    else if (key === 'decimal_dates') setCurrentSchemaGroup('Finansial & Pembayaran');
    else setCurrentSchemaGroup('IoT & Logistik');
  };

  const customizedCount = fieldsConfig.filter((f) => f.isCustomized).length;
  const mandatoryCount = fieldsConfig.filter((f) => f.isRequired).length;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs transition-colors space-y-5">
      {/* Top Header & Fast Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Braces className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span>JSON to Regex & Simpan Skema API</span>
            </h3>
            {currentSchemaGroup && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                Grup: {currentSchemaGroup}
              </span>
            )}
            {activeSavedSchemaId && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800 flex items-center gap-1">
                  <Check className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                  <span>Mode Edit: {currentSchemaTitle || 'Skema Tersimpan'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const found = savedSchemas.find((s) => s.id === activeSavedSchemaId);
                    if (found) handleRequestDeleteSavedSchema(found);
                  }}
                  className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900 hover:bg-rose-100 flex items-center gap-1 transition-colors"
                  title="Hapus skema yang sedang aktif diedit ini dari koleksi"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Hapus Skema Ini</span>
                </button>
                <button
                  type="button"
                  onClick={handleExitActiveSavedSchema}
                  className="text-[11px] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline ml-1"
                  title="Tutup mode edit dan buka workspace baru"
                >
                  Tutup
                </button>
              </div>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Impor skema atau buka & edit payload secara sinkron dengan nilai contoh (sample) dan opsi Enum yang dapat ditambahkan secara fleksibel.
          </p>
        </div>

        {/* Global Toolbar Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Button: Simpan / Perbarui Skema */}
          <button
            onClick={handleOpenSaveModal}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-all active:scale-95"
            title="Simpan JSON Schema ini dengan deskripsi, nilai sample, dan opsi enum yang tetap terjaga"
          >
            <BookmarkPlus className="w-4 h-4" />
            <span>{activeSavedSchemaId ? 'Simpan / Perbarui' : 'Simpan Skema'}</span>
          </button>

          {/* Button: Koleksi Skema Tersimpan */}
          <button
            onClick={() => setOutputFormat('saved')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
              outputFormat === 'saved'
                ? 'bg-slate-800 text-white border-slate-700 dark:bg-slate-700'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750'
            }`}
          >
            <Folder className="w-3.5 h-3.5 text-amber-500" />
            <span>Koleksi Skema ({savedSchemas.length})</span>
          </button>

          {/* Button: Impor JSON Schema Mentah */}
          <button
            onClick={() => {
              setImportSchemaText('');
              setImportError(null);
              setIsImportModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            title="Impor atau tempelkan JSON Schema langsung (termasuk enum dan sample data)"
          >
            <UploadCloud className="w-3.5 h-3.5 text-indigo-500" />
            <span>Impor Schema</span>
          </button>
        </div>
      </div>

      {/* Preset Scenarios Selector Bar */}
      <div className="flex items-center justify-between gap-2 flex-wrap bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            <span>Muat Template Cepat:</span>
          </span>
          {Object.entries(PRESET_JSON_EXAMPLES).map(([key, item]) => (
            <button
              key={key}
              onClick={() => handleLoadPresetTemplate(key, item)}
              className="px-2.5 py-1 text-xs font-medium rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-200 dark:border-indigo-800 transition-colors whitespace-nowrap shadow-2xs"
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="text-[11px] text-slate-500 dark:text-slate-400">
          Skema aktif: <span className="font-semibold text-slate-700 dark:text-slate-300">{currentSchemaTitle}</span>
        </div>
      </div>

      {/* If "saved" view is chosen, show the full Saved Schemas Explorer */}
      {outputFormat === 'saved' ? (
        <div className="space-y-4">
          {/* Saved Schemas Search & Group Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={schemaSearch}
                onChange={(e) => setSchemaSearch(e.target.value)}
                placeholder="Cari nama skema, group, nama field, atau opsi enum..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg outline-none text-slate-900 dark:text-slate-100 focus:border-indigo-500"
              />
              {schemaSearch && (
                <button
                  onClick={() => setSchemaSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Collection Actions: Export All, Import Collection, Back to Editor */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleExportAllSchemas}
                disabled={savedSchemas.length === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-40"
                title="Ekspor seluruh koleksi skema tersimpan ke satu file JSON cadangan"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Export Semua ({savedSchemas.length})</span>
              </button>

              <button
                type="button"
                onClick={handleOpenImportCollectionModal}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Impor file JSON koleksi skema tersimpan (gabungkan atau ganti)"
              >
                <FileUp className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Import Koleksi</span>
              </button>

              <button
                onClick={() => setOutputFormat('table')}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Kembali ke Editor Field</span>
              </button>
            </div>
          </div>

          {/* Group Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1 shrink-0">
              <Layers className="w-3.5 h-3.5 text-indigo-500" />
              <span>Grup:</span>
            </span>
            <button
              onClick={() => setSelectedGroupFilter('Semua')}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors shrink-0 ${
                selectedGroupFilter === 'Semua'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              Semua ({savedSchemas.length})
            </button>
            {existingGroups.map((grp) => {
              const count = savedSchemas.filter((s) => s.group === grp).length;
              return (
                <button
                  key={grp}
                  onClick={() => setSelectedGroupFilter(grp)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors shrink-0 ${
                    selectedGroupFilter === grp
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {grp} ({count})
                </button>
              );
            })}
          </div>

          {/* Saved Schemas Cards Grid */}
          {filteredSavedSchemas.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-slate-300 dark:border-slate-800 rounded-xl space-y-2">
              <Folder className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Tidak ada skema yang cocok dengan pencarian
              </p>
              <p className="text-xs text-slate-500">
                Ubah kata kunci pencarian atau filter grup di atas.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSavedSchemas.map((schema) => {
                const isCurrentActive = schema.id === activeSavedSchemaId;
                const enumFieldCount = schema.fieldsConfig.filter(
                  (f) => f.enumValues && f.enumValues.length > 0
                ).length;

                return (
                  <div
                    key={schema.id}
                    className={`bg-white dark:bg-slate-900 border rounded-xl p-4 shadow-2xs transition-all flex flex-col justify-between space-y-3 group ${
                      isCurrentActive
                        ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600'
                    }`}
                  >
                    <div className="space-y-2">
                      {/* Card Top: Group Badge & Date */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                          {schema.group}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {isCurrentActive && (
                            <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                              Aktif di Editor
                            </span>
                          )}
                          <span className="text-[10px] text-slate-400">
                            {new Date(schema.updatedAt).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                      </div>

                      {/* Title & Description */}
                      <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {schema.title}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {schema.description || 'Tidak ada deskripsi tambahan.'}
                      </p>

                      {/* Field & Enum Stats */}
                      <div className="flex items-center gap-1.5 pt-1 text-[11px] text-slate-500 flex-wrap">
                        <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded font-medium">
                          {schema.fieldsConfig.length} field
                        </span>
                        <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded font-medium">
                          {schema.fieldsConfig.filter((f) => f.isRequired).length} wajib
                        </span>
                        {enumFieldCount > 0 && (
                          <span className="bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded font-medium border border-purple-200 dark:border-purple-800">
                            {enumFieldCount} enum
                          </span>
                        )}
                      </div>

                      {/* Sample payload quick preview */}
                      <div className="bg-slate-50 dark:bg-slate-950 p-2 rounded-lg border border-slate-200/80 dark:border-slate-800 text-[10px] font-mono text-slate-600 dark:text-slate-400 max-h-20 overflow-hidden relative">
                        <div className="truncate">
                          {schema.samplePayloadJson.slice(0, 150)}...
                        </div>
                        <div className="absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-slate-50 dark:from-slate-950 to-transparent pointer-events-none" />
                      </div>
                    </div>

                    {/* Actions Bar */}
                    <div className="flex items-center justify-between gap-1 border-t border-slate-100 dark:border-slate-800 pt-3">
                      <button
                        onClick={() => handleLoadSavedSchema(schema)}
                        className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                          isCurrentActive
                            ? 'bg-indigo-600 text-white'
                            : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60'
                        }`}
                        title="Buka skema ini untuk diedit beserta sinkronisasi nilai sampel dan opsi enum"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{isCurrentActive ? 'Sedang Diedit' : 'Buka & Edit'}</span>
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleCopyCode(schema.schemaJson)}
                          className="p-1.5 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors"
                          title="Salin JSON Schema"
                        >
                          <FileCode2 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleCopyCode(schema.samplePayloadJson)}
                          className="p-1.5 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors"
                          title="Salin Sample Payload"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={(e) => handleRequestDeleteSavedSchema(schema, e)}
                          className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded transition-colors"
                          title="Hapus skema dari koleksi tersimpan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Standard Workspace: JSON Input vs Generated Output */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: JSON Input Area */}
          <div className="lg:col-span-4 space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <FileJson className="w-3.5 h-3.5 text-indigo-500" />
                <span>Input JSON (Request Payload):</span>
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleFormatJson}
                  disabled={!parsedData.isValid}
                  className="px-2 py-1 text-xs text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors disabled:opacity-40"
                  title="Rapikan format indentasi JSON"
                >
                  Rapikan
                </button>
                <button
                  type="button"
                  onClick={handleGenerateSchemaFromJson}
                  disabled={!parsedData.isValid}
                  className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition-all shadow-xs disabled:opacity-40 active:scale-95"
                  title="Ekstrak dan perbarui field di tabel kustomisasi dari input JSON saat ini"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Buat Skema dari JSON</span>
                </button>
              </div>
            </div>

            <div
              className={`border rounded-lg overflow-hidden bg-slate-50 dark:bg-slate-950 transition-colors ${
                parsedData.isValid
                  ? 'border-slate-300 dark:border-slate-800 focus-within:border-indigo-500'
                  : 'border-rose-400 dark:border-rose-900'
              }`}
            >
              <textarea
                value={jsonInput}
                onChange={(e) => handleJsonInputChange(e.target.value)}
                placeholder="Tempelkan contoh payload JSON di sini..."
                rows={17}
                className="w-full p-3 font-mono text-xs text-slate-900 dark:text-slate-100 bg-transparent outline-none resize-y leading-relaxed"
                spellCheck={false}
              />
            </div>

            {!parsedData.isValid && (
              <div className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/30 p-2.5 rounded-md border border-rose-200 dark:border-rose-900">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Kesalahan Sintaks JSON: {parsedData.error}</span>
              </div>
            )}

            {parsedData.isValid && isJsonSchemaObject(parsedData.obj) && (
              <div className="p-3 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 rounded-lg space-y-2 text-xs">
                <div className="flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-semibold text-amber-900 dark:text-amber-200">
                      Terdeteksi Format JSON Schema!
                    </span>
                    <p className="text-amber-700/90 dark:text-amber-400 text-[11px] mt-0.5 leading-relaxed">
                      Anda memasukkan spesifikasi JSON Schema ke area Request Payload. Klik tombol di bawah agar seluruh field, tipe data, dan opsi enum diekstrak secara otomatis ke editor tabel.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleImportDirectObject(parsedData.obj)}
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-md text-xs shadow-xs transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Ekstrak Semua Field & Opsi Enum ke Editor</span>
                </button>
              </div>
            )}

            {parsedData.isValid && (
              <div className="space-y-2 pt-1">
                {/* Real-time JSON Schema Validation Feedback Card */}
                <div
                  className={`p-3 rounded-lg border transition-all ${
                    validationResult.isValid
                      ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800'
                      : 'bg-rose-50/90 dark:bg-rose-950/50 border-rose-300 dark:border-rose-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      {validationResult.isValid ? (
                        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 mt-0.5 shrink-0" />
                      )}
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-xs font-bold ${
                              validationResult.isValid
                                ? 'text-emerald-900 dark:text-emerald-200'
                                : 'text-rose-900 dark:text-rose-200'
                            }`}
                          >
                            {validationResult.isValid
                              ? 'Validasi Skema: Lolos (100% Cocok)'
                              : `Validasi Skema: ${validationResult.totalErrors} Error Ditemukan`}
                          </span>
                          {!validationResult.isValid && (
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-rose-200 dark:bg-rose-900/80 text-rose-800 dark:text-rose-200">
                              Real-Time
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-[11px] mt-0.5 leading-relaxed ${
                            validationResult.isValid
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {validationResult.isValid
                            ? 'Nilai payload JSON saat ini memenuhi semua aturan tipe, format, regex, dan opsi enum.'
                            : 'Nilai payload tidak cocok dengan batasan skema / tipe override yang dikonfigurasi.'}
                        </p>
                      </div>
                    </div>

                    {!validationResult.isValid && (
                      <button
                        type="button"
                        onClick={() => setShowValidationDetails(!showValidationDetails)}
                        className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:underline shrink-0"
                      >
                        {showValidationDetails ? 'Sembunyikan' : 'Lihat Detail'}
                      </button>
                    )}
                  </div>

                  {/* Inline list of validation errors when toggled or summary */}
                  {!validationResult.isValid && (
                    <div className="mt-2.5 pt-2 border-t border-rose-200 dark:border-rose-900/60 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-rose-800 dark:text-rose-200">
                          Daftar Pelanggaran Aturan:
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setTypeOverrideFilter('errors');
                            setOutputFormat('table');
                          }}
                          className="text-[10px] font-medium text-rose-700 dark:text-rose-300 hover:text-rose-900 underline flex items-center gap-1"
                        >
                          <Filter className="w-2.5 h-2.5" />
                          <span>Saring Tabel ke Field Bermasalah</span>
                        </button>
                      </div>

                      <div className="max-h-36 overflow-y-auto space-y-1 pr-1 font-mono text-[11px]">
                        {validationResult.errors
                          .slice(0, showValidationDetails ? 15 : 3)
                          .map((err, idx) => (
                            <div
                              key={`${err.path}-${idx}`}
                              className="p-1.5 rounded bg-white/80 dark:bg-slate-900/80 border border-rose-200/80 dark:border-rose-900/50 flex flex-col gap-0.5"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-rose-700 dark:text-rose-400">
                                  {err.path}
                                </span>
                                <span className="text-[9px] uppercase px-1 rounded bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-300">
                                  {err.rule}
                                </span>
                              </div>
                              <span className="text-slate-700 dark:text-slate-300 font-sans text-[11px]">
                                {err.message}
                              </span>
                              {err.actualValue !== undefined && (
                                <div className="text-[10px] text-slate-500">
                                  Nilai saat ini:{' '}
                                  <span className="text-slate-800 dark:text-slate-200 font-bold">
                                    {String(err.actualValue)}
                                  </span>
                                </div>
                              )}
                            </div>
                          ))}
                      </div>

                      {!showValidationDetails && validationResult.errors.length > 3 && (
                        <div className="text-[10px] text-rose-600 dark:text-rose-400 text-center font-sans">
                          +{validationResult.errors.length - 3} kesalahan lainnya. Klik "Lihat Detail" untuk memeriksa seluruhnya.
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between px-1 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    {fieldsConfig.length} field terdefinisi · Sample tersinkronisasi
                  </span>
                  <span
                    className={
                      validationResult.isValid
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-rose-600 dark:text-rose-400 font-semibold'
                    }
                  >
                    {validationResult.isValid
                      ? '✓ Valid'
                      : `⚠ ${validationResult.totalErrors} Error`}
                  </span>
                </div>
              </div>
            )}

            <p className="text-[11px] text-slate-500 dark:text-slate-400 px-1 leading-normal">
              💡 <strong>Tips:</strong> Textarea ini menampilkan <em>Request Payload (Data Sample Aktif)</em>. Seluruh pilihan <strong>Opsi Enum</strong> dan <strong>Type Override Mapping</strong> dikelola pada tabel di sebelah kanan.
            </p>
          </div>

          {/* Right Column: Output Tabs */}
          <div className="lg:col-span-8 space-y-3">
            {/* Format selector buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
              <div className="flex items-center gap-1 flex-wrap">
                {/* Tab 1: Interactive Table with editable descriptions and Enum builder */}
                <button
                  onClick={() => setOutputFormat('table')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    outputFormat === 'table'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Kustomisasi Field & Enum ({fieldsConfig.length})</span>
                </button>

                {/* Tab 2: Sample Payload (Mock Data) */}
                <button
                  onClick={() => setOutputFormat('sample')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    outputFormat === 'sample'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Sample Payload</span>
                </button>

                {/* Tab 3: JSON Schema (API) */}
                <button
                  onClick={() => setOutputFormat('jsonschema')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    outputFormat === 'jsonschema'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>JSON Schema</span>
                </button>

                {/* Tab 4: Zod TS */}
                <button
                  onClick={() => setOutputFormat('zod')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    outputFormat === 'zod'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>Zod TS</span>
                </button>

                {/* Tab 5: OpenAPI 3.0 */}
                <button
                  onClick={() => setOutputFormat('openapi')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    outputFormat === 'openapi'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>OpenAPI 3.0</span>
                </button>
              </div>

              {/* Actions: Copy & Download */}
              <div className="flex items-center gap-2">
                {outputFormat === 'jsonschema' && (
                  <button
                    onClick={() =>
                      handleDownloadFile(jsonSchemaCode, 'api-schema.json', 'application/json')
                    }
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
                    title="Unduh file JSON Schema"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh .json</span>
                  </button>
                )}

                {outputFormat === 'sample' && (
                  <button
                    onClick={() =>
                      handleDownloadFile(liveSamplePayloadJson, 'sample-payload.json', 'application/json')
                    }
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
                    title="Unduh sample payload JSON"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh Sample</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    let textToCopy = '';
                    if (outputFormat === 'jsonschema') textToCopy = jsonSchemaCode;
                    else if (outputFormat === 'sample') textToCopy = liveSamplePayloadJson;
                    else if (outputFormat === 'zod') textToCopy = zodSchemaCode;
                    else if (outputFormat === 'openapi') textToCopy = openApiSchemaCode;
                    else textToCopy = JSON.stringify(fieldsConfig, null, 2);
                    handleCopyCode(textToCopy);
                  }}
                  className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Tersalin' : 'Salin Kode'}</span>
                </button>
              </div>
            </div>

            {/* View 1: Interactive Field Customization Table with Editable Descriptions & Enum Options */}
            {outputFormat === 'table' && (
              <div className="space-y-3">
                {/* Table Controls Bar with Type Override & Validation Filter */}
                <div className="space-y-2 p-2 bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-lg text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    {/* Search field */}
                    <div className="relative min-w-[180px] flex-1 max-w-xs">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={fieldSearch}
                        onChange={(e) => setFieldSearch(e.target.value)}
                        placeholder="Saring nama, deskripsi, atau opsi enum..."
                        className="w-full pl-8 pr-2.5 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md outline-none text-slate-800 dark:text-slate-200"
                      />
                    </div>

                    {/* Batch toggles */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        onClick={() => handleSetAllMandatory(true)}
                        className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded transition-colors"
                        title="Jadikan semua field wajib (mandatory)"
                      >
                        <CheckSquare className="w-3 h-3 text-indigo-500" />
                        <span>Semua Wajib</span>
                      </button>

                      <button
                        onClick={() => handleSetAllMandatory(false)}
                        className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded transition-colors"
                        title="Jadikan semua field opsional"
                      >
                        <Square className="w-3 h-3 text-slate-400" />
                        <span>Semua Opsional</span>
                      </button>

                      {customizedCount > 0 && (
                        <button
                          onClick={handleResetAllFields}
                          className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/40 border border-rose-200 dark:border-rose-900 rounded transition-colors"
                          title="Reset semua batas ke nilai inferensi bawaan"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reset ({customizedCount})</span>
                        </button>
                      )}
                    </div>

                    {/* Summary stat badge */}
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">{mandatoryCount}</span> Wajib ·{' '}
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {fieldsConfig.length - mandatoryCount}
                      </span>{' '}
                      Opsional
                    </div>
                  </div>

                  {/* Type Override Filter Pills & Error Filter */}
                  <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-slate-200/60 dark:border-slate-800/60">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1 mr-1">
                      <Filter className="w-3 h-3 text-indigo-500" />
                      <span>Filter Tipe:</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => setTypeOverrideFilter('all')}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                        typeOverrideFilter === 'all'
                          ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      Semua ({fieldsConfig.length})
                    </button>

                    <button
                      type="button"
                      onClick={() => setTypeOverrideFilter('string')}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium flex items-center gap-1 transition-colors ${
                        typeOverrideFilter === 'string'
                          ? 'bg-blue-600 text-white'
                          : 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-900/60 hover:bg-blue-50 dark:hover:bg-blue-950/40'
                      }`}
                    >
                      <Type className="w-2.5 h-2.5" />
                      <span>String ({typeOverrideStats.string})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTypeOverrideFilter('number')}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium flex items-center gap-1 transition-colors ${
                        typeOverrideFilter === 'number'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                      }`}
                    >
                      <Hash className="w-2.5 h-2.5" />
                      <span>Number ({typeOverrideStats.number})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTypeOverrideFilter('email')}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium flex items-center gap-1 transition-colors ${
                        typeOverrideFilter === 'email'
                          ? 'bg-amber-600 text-white'
                          : 'bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/60 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                      }`}
                    >
                      <Mail className="w-2.5 h-2.5" />
                      <span>Email ({typeOverrideStats.email})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTypeOverrideFilter('custom_regex')}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium flex items-center gap-1 transition-colors ${
                        typeOverrideFilter === 'custom_regex'
                          ? 'bg-purple-600 text-white'
                          : 'bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-900/60 hover:bg-purple-50 dark:hover:bg-purple-950/40'
                      }`}
                    >
                      <Code className="w-2.5 h-2.5" />
                      <span>Custom Regex ({typeOverrideStats.custom_regex})</span>
                    </button>

                    {validationResult.totalErrors > 0 && (
                      <button
                        type="button"
                        onClick={() => setTypeOverrideFilter('errors')}
                        className={`px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1 transition-colors ml-auto ${
                          typeOverrideFilter === 'errors'
                            ? 'bg-rose-600 text-white'
                            : 'bg-rose-50 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 hover:bg-rose-100'
                        }`}
                        title="Tampilkan hanya field yang melanggar aturan skema"
                      >
                        <ShieldAlert className="w-3 h-3 text-rose-500" />
                        <span>⚠ Error ({validationResult.totalErrors})</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Table Container */}
                <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto max-h-[500px] overflow-y-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10 shadow-xs">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold min-w-[170px] sticky left-0 top-0 z-30 bg-slate-100 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.12)]">
                          <span>Field & Path</span>
                        </th>
                        <th className="py-2.5 px-3 font-semibold min-w-[160px]">Deskripsi Field</th>
                        <th className="py-2.5 px-3 font-semibold min-w-[140px]">Sample / Nilai Contoh</th>
                        <th className="py-2.5 px-3 font-semibold min-w-[210px]">Opsi Enum (Nilai Pilihan)</th>
                        <th className="py-2.5 px-3 font-semibold min-w-[85px]">Mandatory</th>
                        <th className="py-2.5 px-3 font-semibold min-w-[210px]">Type Override Mapping</th>
                        <th className="py-2.5 px-3 font-semibold min-w-[110px]">Min - Max</th>
                        <th className="py-2.5 px-3 font-semibold min-w-[190px]">Pola Regex</th>
                        <th className="py-2.5 px-3 font-semibold text-right min-w-[65px]">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {filteredFields.map((field) => {
                        const isString = field.type === 'string';
                        const isNumber = field.type === 'number' || field.type === 'integer';
                        const hasEnums = field.enumValues && field.enumValues.length > 0;
                        const activeOverride = inferTypeOverride(field);
                        const fieldErrors = validationResult.errorMap[field.path] || [];

                        return (
                          <tr
                            key={field.path}
                            className={`group hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors ${
                              fieldErrors.length > 0
                                ? 'bg-rose-50/30 dark:bg-rose-950/20'
                                : field.isCustomized
                                ? 'bg-indigo-50/20 dark:bg-indigo-950/15'
                                : ''
                            }`}
                          >
                            {/* Col 1: Path & Badge & Real-Time Error Notice (Sticky horizontally so user always knows which field is being edited) */}
                            <td
                              className={`py-2 px-3 align-top sticky left-0 z-20 border-r border-slate-200 dark:border-slate-800 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)] transition-colors ${
                                fieldErrors.length > 0
                                  ? 'bg-rose-50/95 dark:bg-slate-900 group-hover:bg-rose-100/70 dark:group-hover:bg-slate-800'
                                  : field.isCustomized
                                  ? 'bg-indigo-50/95 dark:bg-slate-900 group-hover:bg-indigo-100/70 dark:group-hover:bg-slate-800'
                                  : 'bg-white dark:bg-slate-900 group-hover:bg-slate-50 dark:group-hover:bg-slate-800'
                              }`}
                            >
                              {editingFieldPath === field.path ? (
                                <div className="space-y-1 max-w-[180px]">
                                  <input
                                    type="text"
                                    value={editingFieldNameInput}
                                    onChange={(e) => setEditingFieldNameInput(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleConfirmRenameField(field.path);
                                      } else if (e.key === 'Escape') {
                                        setEditingFieldPath(null);
                                      }
                                    }}
                                    autoFocus
                                    placeholder="Nama field / path..."
                                    className="w-full px-1.5 py-0.5 text-xs font-mono bg-white dark:bg-slate-900 border border-indigo-500 rounded outline-none text-slate-900 dark:text-slate-100 shadow-2xs"
                                  />
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleConfirmRenameField(field.path)}
                                      className="px-1.5 py-0.5 text-[10px] font-semibold bg-indigo-600 text-white rounded hover:bg-indigo-700 transition-colors"
                                      title="Simpan nama field (seluruh batas min/max dan regex dipertahankan)"
                                    >
                                      Simpan
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingFieldPath(null)}
                                      className="px-1.5 py-0.5 text-[10px] text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                                    >
                                      Batal
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-100 break-all">
                                    {field.path}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleStartRenameField(field.path)}
                                    className="opacity-70 hover:opacity-100 p-0.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded transition-opacity"
                                    title="Ubah nama field ini (batas min/max length & regex tetap dipertahankan)"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                  {field.isCustomized && (
                                    <span
                                      className="text-[9px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-1 py-0.2 rounded border border-indigo-200 dark:border-indigo-800 shrink-0"
                                      title="Field telah diubah secara manual"
                                    >
                                      Kustom
                                    </span>
                                  )}
                                </div>
                              )}
                              <div className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[150px]">
                                {field.formatLabel}
                              </div>

                              {/* Real-Time Inline Validation Error Feedback */}
                              {fieldErrors.length > 0 ? (
                                <div className="mt-1 p-1 rounded bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-200 text-[10px] leading-tight flex items-start gap-1 border border-rose-300 dark:border-rose-900 max-w-[170px]">
                                  <AlertCircle className="w-3 h-3 text-rose-600 dark:text-rose-400 shrink-0 mt-0.2" />
                                  <span className="font-sans font-medium line-clamp-2">
                                    {fieldErrors[0].message}
                                  </span>
                                </div>
                              ) : (
                                <div className="mt-0.5 flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400">
                                  <Check className="w-2.5 h-2.5" />
                                  <span className="font-sans">Valid</span>
                                </div>
                              )}
                            </td>

                            {/* Col 2: Editable Description */}
                            <td className="py-2 px-3 align-top">
                              <input
                                type="text"
                                value={field.description || ''}
                                onChange={(e) =>
                                  handleUpdateField(field.path, {
                                    description: e.target.value,
                                  })
                                }
                                placeholder="Jelaskan fungsi field ini..."
                                className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200 outline-none focus:border-indigo-500"
                              />
                            </td>

                            {/* Col 3: Editable Sample Value (Bidirectionally synced to request payload & JSON schema example) */}
                            <td className="py-2 px-3 align-top">
                              {hasEnums ? (
                                <select
                                  value={String(field.sampleValue ?? '')}
                                  onChange={(e) => handleUpdateSampleValue(field.path, e.target.value)}
                                  className="w-full px-2 py-1 text-xs font-mono font-medium bg-purple-50 dark:bg-purple-950/40 border border-purple-300 dark:border-purple-700 rounded text-purple-900 dark:text-purple-200 outline-none focus:border-indigo-500"
                                  title="Pilih salah satu opsi enum sebagai contoh sample data"
                                >
                                  {field.enumValues!.map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  type="text"
                                  value={
                                    field.sampleValue !== undefined && field.sampleValue !== null
                                      ? String(field.sampleValue)
                                      : ''
                                  }
                                  onChange={(e) => {
                                    const raw = e.target.value;
                                    let parsed: any = raw;
                                    if (field.type === 'number' || field.type === 'integer') {
                                      const num = parseFloat(raw);
                                      if (!isNaN(num)) parsed = num;
                                    } else if (field.type === 'boolean') {
                                      parsed = raw === 'true';
                                    }
                                    handleUpdateSampleValue(field.path, parsed);
                                  }}
                                  placeholder="Nilai sample..."
                                  className="w-full px-2 py-1 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200 outline-none focus:border-indigo-500"
                                  title="Mengubah sample di sini akan otomatis mengupdate request payload dan example di JSON Schema"
                                />
                              )}
                            </td>

                            {/* Col 4: Enum Values Management */}
                            <td className="py-2 px-3 align-top space-y-1.5">
                              {hasEnums ? (
                                <div className="space-y-1.5">
                                  {/* Enum value chips */}
                                  <div className="flex flex-wrap items-center gap-1 max-w-[240px]">
                                    {field.enumValues!.map((opt) => (
                                      <span
                                        key={opt}
                                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-950/70 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800 text-[10px] font-mono"
                                      >
                                        <span>{opt}</span>
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveEnumOption(field.path, opt)}
                                          className="text-purple-500 hover:text-purple-700 dark:hover:text-purple-200"
                                          title={`Hapus opsi ${opt}`}
                                        >
                                          <X className="w-2.5 h-2.5" />
                                        </button>
                                      </span>
                                    ))}
                                  </div>

                                  {/* Add new enum option input */}
                                  <div className="flex items-center gap-1">
                                    <input
                                      type="text"
                                      value={newEnumInputs[field.path] || ''}
                                      onChange={(e) =>
                                        setNewEnumInputs((prev) => ({
                                          ...prev,
                                          [field.path]: e.target.value,
                                        }))
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          handleAddEnumOption(field.path);
                                        }
                                      }}
                                      placeholder="Opsi baru..."
                                      className="w-24 px-1.5 py-0.5 text-[11px] font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleAddEnumOption(field.path)}
                                      className="px-1.5 py-0.5 text-[10px] font-semibold bg-purple-600 hover:bg-purple-700 text-white rounded transition-colors flex items-center gap-0.5"
                                      title="Tambah opsi enum ini"
                                    >
                                      <Plus className="w-2.5 h-2.5" />
                                      <span>Opsi</span>
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleInitializeEnum(field.path)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/40 hover:bg-purple-100 dark:hover:bg-purple-900/40 border border-purple-200 dark:border-purple-800 rounded transition-colors"
                                  title="Jadikan field ini memiliki pilihan nilai Enum"
                                >
                                  <Tag className="w-3 h-3 text-purple-500" />
                                  <span>+ Tambah Opsi Enum</span>
                                </button>
                              )}
                            </td>

                            {/* Col 5: Mandatory Toggle */}
                            <td className="py-2 px-3 align-top">
                              <button
                                type="button"
                                onClick={() => handleToggleMandatory(field.path)}
                                className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                                  field.isRequired
                                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                                }`}
                                title={field.isRequired ? 'Ubah ke Opsional' : 'Ubah ke Wajib'}
                              >
                                {field.isRequired ? (
                                  <>
                                    <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                    <span>Wajib</span>
                                  </>
                                ) : (
                                  <span>Opsional</span>
                                )}
                              </button>
                            </td>

                            {/* Col 6: Manual Type Override Mapping (Segmented Toggle) */}
                            <td className="py-2 px-3 align-top space-y-1.5 min-w-[210px]">
                              {/* 4-Button Manual Override Segmented Group */}
                              <div className="grid grid-cols-2 gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleSetTypeOverride(field.path, 'string')}
                                  className={`px-1.5 py-1 text-[10px] font-semibold rounded flex items-center justify-center gap-1 transition-all ${
                                    activeOverride === 'string'
                                      ? 'bg-blue-600 text-white shadow-2xs ring-1 ring-blue-400'
                                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                  }`}
                                  title="Paksa tipe menjadi String teks"
                                >
                                  <Type className="w-2.5 h-2.5" />
                                  <span>String</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleSetTypeOverride(field.path, 'number')}
                                  className={`px-1.5 py-1 text-[10px] font-semibold rounded flex items-center justify-center gap-1 transition-all ${
                                    activeOverride === 'number'
                                      ? 'bg-emerald-600 text-white shadow-2xs ring-1 ring-emerald-400'
                                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                  }`}
                                  title="Paksa tipe menjadi Number / Integer"
                                >
                                  <Hash className="w-2.5 h-2.5" />
                                  <span>Number</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleSetTypeOverride(field.path, 'email')}
                                  className={`px-1.5 py-1 text-[10px] font-semibold rounded flex items-center justify-center gap-1 transition-all ${
                                    activeOverride === 'email'
                                      ? 'bg-amber-600 text-white shadow-2xs ring-1 ring-amber-400'
                                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                  }`}
                                  title="Paksa tipe menjadi Email dengan validasi RFC 5322 & format: email"
                                >
                                  <Mail className="w-2.5 h-2.5" />
                                  <span>Email</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleSetTypeOverride(field.path, 'custom_regex')}
                                  className={`px-1.5 py-1 text-[10px] font-semibold rounded flex items-center justify-center gap-1 transition-all ${
                                    activeOverride === 'custom_regex'
                                      ? 'bg-purple-600 text-white shadow-2xs ring-1 ring-purple-400'
                                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                  }`}
                                  title="Paksa tipe menjadi Custom Regex untuk menulis ekspresi reguler bebas"
                                >
                                  <Code className="w-2.5 h-2.5" />
                                  <span>Custom</span>
                                </button>
                              </div>

                              {/* Secondary raw type dropdown for non-primitive structures (boolean, array, object) */}
                              <div className="flex items-center gap-1 pt-0.5">
                                <span className="text-[9px] text-slate-400 shrink-0">Tipe Asli:</span>
                                <select
                                  value={field.type}
                                  onChange={(e: any) => {
                                    const newType = e.target.value;
                                    const updates: Partial<JsonFieldRegex> = {
                                      type: newType,
                                      schemaType: newType,
                                    };
                                    const rawVal = String(field.sampleValue ?? '').trim();
                                    if (newType === 'string') {
                                      if (/^(\d{1,2})[,.\/](\d{1,2})$/.test(rawVal)) {
                                        updates.regexPattern = '^(0[1-9]|[12]\\d|3[01])[,.](0[1-9]|1[0-2])$';
                                        updates.formatLabel = 'Tanggal Singkat (DD,MM)';
                                      }
                                    } else if (newType === 'number' || newType === 'integer') {
                                      const num = parseFloat(rawVal.replace(',', '.'));
                                      if (!isNaN(num)) {
                                        updates.regexPattern =
                                          newType === 'integer' ? '^-?\\d+$' : '^-?\\d+(\\.\\d+)?$';
                                      }
                                    }
                                    handleUpdateField(field.path, updates);
                                  }}
                                  className="w-full px-1 py-0.5 text-[10px] font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded text-slate-700 dark:text-slate-300 outline-none"
                                >
                                  <option value="string">string</option>
                                  <option value="number">number</option>
                                  <option value="integer">integer</option>
                                  <option value="boolean">boolean</option>
                                  <option value="array">array</option>
                                  <option value="object">object</option>
                                  <option value="null">null</option>
                                </select>
                              </div>
                            </td>

                            {/* Col 7: Min / Max Limits */}
                            <td className="py-2 px-3 align-top">
                              {isString && !hasEnums && (
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    min={0}
                                    value={field.minLength !== undefined ? field.minLength : ''}
                                    onChange={(e) =>
                                      handleUpdateField(field.path, {
                                        minLength: e.target.value ? parseInt(e.target.value, 10) : undefined,
                                      })
                                    }
                                    placeholder="min"
                                    className="w-11 px-1 py-1 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-center outline-none"
                                    title="Panjang karakter minimum"
                                  />
                                  <span className="text-slate-400">-</span>
                                  <input
                                    type="number"
                                    min={0}
                                    value={field.maxLength !== undefined ? field.maxLength : ''}
                                    onChange={(e) =>
                                      handleUpdateField(field.path, {
                                        maxLength: e.target.value ? parseInt(e.target.value, 10) : undefined,
                                      })
                                    }
                                    placeholder="max"
                                    className="w-12 px-1 py-1 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-center outline-none"
                                    title="Panjang karakter maksimum"
                                  />
                                </div>
                              )}

                              {isNumber && (
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    value={field.minValue !== undefined ? field.minValue : ''}
                                    onChange={(e) =>
                                      handleUpdateField(field.path, {
                                        minValue: e.target.value ? parseFloat(e.target.value) : undefined,
                                      })
                                    }
                                    placeholder="min"
                                    className="w-11 px-1 py-1 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-center outline-none"
                                    title="Nilai angka minimum"
                                  />
                                  <span className="text-slate-400">-</span>
                                  <input
                                    type="number"
                                    value={field.maxValue !== undefined ? field.maxValue : ''}
                                    onChange={(e) =>
                                      handleUpdateField(field.path, {
                                        maxValue: e.target.value ? parseFloat(e.target.value) : undefined,
                                      })
                                    }
                                    placeholder="max"
                                    className="w-12 px-1 py-1 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-center outline-none"
                                    title="Nilai angka maksimum"
                                  />
                                </div>
                              )}

                              {(!isString && !isNumber) || hasEnums ? (
                                <span className="text-slate-400 text-[11px]">-</span>
                              ) : null}
                            </td>

                            {/* Col 8: Pattern & Preset */}
                            <td className="py-2 px-3 align-top space-y-1">
                              {activeOverride === 'email' ? (
                                <div className="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-[10px] flex items-center gap-1 font-medium">
                                  <Mail className="w-2.5 h-2.5" />
                                  <span>Format Email (RFC 5322)</span>
                                </div>
                              ) : activeOverride === 'custom_regex' ? (
                                <div className="px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-900 text-purple-800 dark:text-purple-300 text-[10px] flex items-center gap-1 font-medium">
                                  <Code className="w-2.5 h-2.5" />
                                  <span>Mode Custom Regex</span>
                                </div>
                              ) : (
                                !hasEnums && (
                                  <select
                                    onChange={(e) => handleApplyPreset(field.path, e.target.value)}
                                    defaultValue=""
                                    className="w-full px-2 py-0.5 text-[11px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-700 dark:text-slate-300 outline-none"
                                  >
                                    <option value="" disabled>
                                      Pilih Preset ({field.formatLabel || 'Pola'})
                                    </option>
                                    {REGEX_FORMAT_PRESETS.map((p) => (
                                      <option key={p.id} value={p.id}>
                                        {p.label}
                                      </option>
                                    ))}
                                  </select>
                                )
                              )}

                              <input
                                type="text"
                                value={field.regexPattern || ''}
                                onChange={(e) =>
                                  handleUpdateField(field.path, {
                                    regexPattern: e.target.value,
                                    confidence: 'custom',
                                    typeOverride: 'custom_regex',
                                  })
                                }
                                placeholder="Pola regex..."
                                className={`w-full px-2 py-1 font-mono text-[11px] bg-white dark:bg-slate-900 border rounded outline-none ${
                                  activeOverride === 'custom_regex'
                                    ? 'border-purple-400 dark:border-purple-600 text-purple-600 dark:text-purple-400 ring-1 ring-purple-400/30'
                                    : activeOverride === 'email'
                                    ? 'border-amber-400 dark:border-amber-600 text-amber-700 dark:text-amber-400'
                                    : 'border-slate-300 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 focus:border-indigo-500'
                                }`}
                                spellCheck={false}
                              />
                            </td>

                            {/* Col 9: Actions */}
                            <td className="py-2 px-3 align-top text-right space-y-1">
                              <button
                                onClick={() => {
                                  const sample =
                                    typeof field.sampleValue === 'object'
                                      ? JSON.stringify(field.sampleValue)
                                      : String(field.sampleValue ?? '');
                                  onLoadRegexToBuilder(field.regexPattern, 'gm', sample);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded border border-indigo-200 dark:border-indigo-800 transition-colors whitespace-nowrap"
                                title="Buka dan uji regex ini di Builder Utama"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>Uji</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* View 2: Sample Payload (Mock Data) */}
            {outputFormat === 'sample' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-lg text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Sample Payload JSON (Mock Data)
                    </span>
                    <span className="text-slate-500">
                      — Dibuat otomatis sesuai struktur field, nilai contoh, dan aturan enum
                    </span>
                  </div>
                  <button
                    onClick={handleApplySampleAsInput}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 transition-colors"
                    title="Gunakan sample payload ini sebagai data input JSON"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Jadikan Input JSON</span>
                  </button>
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-3 bg-slate-50 dark:bg-slate-950 max-h-[440px] overflow-auto">
                  <pre className="font-mono text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre">
                    {liveSamplePayloadJson}
                  </pre>
                </div>
              </div>
            )}

            {/* View 3: JSON Schema Code */}
            {outputFormat === 'jsonschema' && (
              <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-3 bg-slate-50 dark:bg-slate-950 max-h-[460px] overflow-auto">
                <pre className="font-mono text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre">
                  {jsonSchemaCode}
                </pre>
              </div>
            )}

            {/* View 4: Zod Schema */}
            {outputFormat === 'zod' && (
              <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-3 bg-slate-50 dark:bg-slate-950 max-h-[460px] overflow-auto">
                <pre className="font-mono text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre">
                  {zodSchemaCode}
                </pre>
              </div>
            )}

            {/* View 5: OpenAPI 3.0 YAML */}
            {outputFormat === 'openapi' && (
              <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-3 bg-slate-50 dark:bg-slate-950 max-h-[460px] overflow-auto">
                <pre className="font-mono text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre">
                  {openApiSchemaCode}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Simpan / Perbarui JSON Schema ke Group */}
      {isSaveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <BookmarkPlus className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {activeSavedSchemaId ? 'Simpan / Perbarui JSON Schema' : 'Simpan JSON Schema ke Koleksi'}
                </h4>
              </div>
              <button
                onClick={() => setIsSaveModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmSave} className="space-y-4">
              {/* Option to update existing or save as new if an active schema is opened */}
              {activeSavedSchemaId && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg space-y-2">
                  <div className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                    Opsi Penyimpanan:
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <label className="flex items-center gap-1.5 cursor-pointer text-slate-800 dark:text-slate-200 font-medium">
                      <input
                        type="radio"
                        name="saveMode"
                        checked={saveMode === 'update'}
                        onChange={() => setSaveMode('update')}
                        className="text-indigo-600"
                      />
                      <span>Perbarui Skema Ini (Timpa perubahan)</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-slate-800 dark:text-slate-200 font-medium">
                      <input
                        type="radio"
                        name="saveMode"
                        checked={saveMode === 'new'}
                        onChange={() => setSaveMode('new')}
                        className="text-indigo-600"
                      />
                      <span>Simpan Sebagai Skema Baru</span>
                    </label>
                  </div>
                </div>
              )}

              {/* Schema Title */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama / Judul Skema:
                </label>
                <input
                  type="text"
                  required
                  value={saveTitle}
                  onChange={(e) => setSaveTitle(e.target.value)}
                  placeholder="Contoh: Order Checkout Indonesia V2"
                  className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg outline-none text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                />
              </div>

              {/* Group Selector & Create New Group */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Grup / Kategori:
                </label>
                <div className="space-y-2">
                  <select
                    value={saveGroup}
                    onChange={(e) => setSaveGroup(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg outline-none text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                  >
                    {existingGroups.map((grp) => (
                      <option key={grp} value={grp}>
                        {grp}
                      </option>
                    ))}
                    <option value="Umum">Umum</option>
                  </select>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400">Atau buat grup baru:</span>
                    <input
                      type="text"
                      value={saveNewGroupInput}
                      onChange={(e) => setSaveNewGroupInput(e.target.value)}
                      placeholder="Ketik nama grup baru..."
                      className="flex-1 px-2.5 py-1 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md outline-none text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Schema Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Deskripsi Ringkas Skema:
                </label>
                <textarea
                  rows={2}
                  value={saveDescription}
                  onChange={(e) => setSaveDescription(e.target.value)}
                  placeholder="Deskripsikan tujuan dan penggunaan skema payload ini..."
                  className="w-full p-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg outline-none text-slate-900 dark:text-slate-100 focus:border-indigo-500 resize-none"
                />
              </div>

              {/* Summary of What's Included */}
              <div className="p-3 bg-indigo-50/60 dark:bg-indigo-950/40 rounded-lg border border-indigo-100 dark:border-indigo-900/60 text-xs space-y-1.5 text-slate-600 dark:text-slate-300">
                <div className="font-semibold text-indigo-700 dark:text-indigo-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Jaminan Integritas Skema:</span>
                </div>
                <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                  <li>Nilai contoh (sample) tersinkronisasi penuh dengan request payload dan output JSON Schema</li>
                  <li>Opsi Enum tersimpan dan menghasilkan validasi regex otomatis</li>
                  <li>Semua batas min/max length field tersimpan sesuai nilai asli</li>
                  <li>Semua deskripsi per field tetap terjaga secara utuh</li>
                </ul>
              </div>

              {saveSuccessMsg && (
                <div className="p-2 text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 rounded-md flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Skema berhasil disimpan secara aman!</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsSaveModalOpen(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!saveTitle.trim()}
                  className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{activeSavedSchemaId && saveMode === 'update' ? 'Perbarui Skema' : 'Simpan Skema'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Impor / Tempel Mentah JSON Schema */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-xl w-full p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <UploadCloud className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Impor atau Tempel JSON Schema
                </h4>
              </div>
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tempelkan spesifikasi JSON Schema lengkap (format Draft-07, 2020-12, atau OpenAPI). Sistem otomatis mengekstrak struktur properties, deskripsi per field, opsi enum, batas min/max asli, dan men-generate request payload secara sinkron.
            </p>

            <div className="border border-slate-300 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-950 overflow-hidden">
              <textarea
                value={importSchemaText}
                onChange={(e) => setImportSchemaText(e.target.value)}
                placeholder='{\n  "title": "UserRegistration",\n  "type": "object",\n  "properties": {\n    "role": {\n      "type": "string",\n      "enum": ["ADMIN", "USER", "GUEST"],\n      "description": "Hak akses akun"\n    }\n  }\n}'
                rows={10}
                className="w-full p-3 font-mono text-xs text-slate-900 dark:text-slate-100 bg-transparent outline-none resize-y leading-relaxed"
                spellCheck={false}
              />
            </div>

            {importError && (
              <div className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/30 p-2.5 rounded-md border border-rose-200 dark:border-rose-900">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{importError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleImportJsonSchema}
                disabled={!importSchemaText.trim()}
                className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors disabled:opacity-50"
              >
                <FileCode2 className="w-3.5 h-3.5" />
                <span>Ekstrak & Muat Skema</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Impor Koleksi Skema Tersimpan (Bulk Export/Import) */}
      {isImportCollectionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-xl w-full p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <FileUp className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Import Koleksi Skema Tersimpan
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setIsImportCollectionModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Unggah file <span className="font-mono font-semibold">.json</span> hasil dari tombol <strong>Export Semua</strong> atau tempel langsung isi JSON koleksi di bawah ini.
            </p>

            {/* Hidden File Input + Upload Trigger */}
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={collectionFileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleCollectionFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => collectionFileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Pilih File JSON (.json)</span>
              </button>
              {importCollectionFileName && (
                <span className="text-xs font-mono text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 truncate max-w-[260px]">
                  {importCollectionFileName}
                </span>
              )}
              {importCollectionText && (
                <button
                  type="button"
                  onClick={() => {
                    setImportCollectionText('');
                    setImportCollectionFileName(null);
                    if (collectionFileInputRef.current) collectionFileInputRef.current.value = '';
                  }}
                  className="text-[11px] text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 underline ml-auto"
                >
                  Bersihkan
                </button>
              )}
            </div>

            {/* JSON Collection Textarea */}
            <div className="border border-slate-300 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-950 overflow-hidden">
              <textarea
                value={importCollectionText}
                onChange={(e) => setImportCollectionText(e.target.value)}
                placeholder='Tempel isi file hasil "Export Semua" di sini... (format { "schemas": [...] } atau array skema)'
                rows={7}
                className="w-full p-3 font-mono text-xs text-slate-900 dark:text-slate-100 bg-transparent outline-none resize-y leading-relaxed"
                spellCheck={false}
              />
            </div>

            {/* Live Validation & Preview */}
            {importCollectionText.trim() && parsedCollectionPreview.error && (
              <div className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/30 p-2.5 rounded-md border border-rose-200 dark:border-rose-900">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{parsedCollectionPreview.error}</span>
              </div>
            )}

            {parsedCollectionPreview.schemas.length > 0 && (
              <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>{parsedCollectionPreview.schemas.length} skema valid siap diimpor</span>
                  </span>
                  <span className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80">
                    {Array.from(new Set(parsedCollectionPreview.schemas.map((s) => s.group))).length} grup
                  </span>
                </div>
                <div className="max-h-24 overflow-y-auto space-y-1 pr-1">
                  {parsedCollectionPreview.schemas.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-2 text-[11px] bg-white/80 dark:bg-slate-900/70 px-2 py-1 rounded border border-emerald-200/70 dark:border-emerald-900/60"
                    >
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {s.title}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                        {s.group} · {s.fieldsConfig.length} field
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Import Mode Selection */}
            <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2 text-xs">
              <div className="font-semibold text-slate-700 dark:text-slate-300">
                Mode Impor Koleksi:
              </div>
              <div className="space-y-1.5">
                <label className="flex items-start gap-2 cursor-pointer text-slate-800 dark:text-slate-200">
                  <input
                    type="radio"
                    name="importCollectionMode"
                    checked={importCollectionMode === 'merge'}
                    onChange={() => setImportCollectionMode('merge')}
                    className="mt-0.5 text-indigo-600"
                  />
                  <div>
                    <div className="font-medium">Gabungkan dengan Koleksi Saat Ini (Disarankan)</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Menambahkan skema baru dan memperbarui skema yang memiliki ID sama tanpa menghapus koleksi lama.
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-2 cursor-pointer text-slate-800 dark:text-slate-200">
                  <input
                    type="radio"
                    name="importCollectionMode"
                    checked={importCollectionMode === 'replace'}
                    onChange={() => setImportCollectionMode('replace')}
                    className="mt-0.5 text-rose-600"
                  />
                  <div>
                    <div className="font-medium text-rose-700 dark:text-rose-400">
                      Ganti Semua Koleksi Saat Ini
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Menghapus seluruh {savedSchemas.length} skema tersimpan saat ini dan menggantinya dengan isi file impor.
                    </div>
                  </div>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsImportCollectionModalOpen(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmImportCollection}
                disabled={parsedCollectionPreview.schemas.length === 0 || !!parsedCollectionPreview.error}
                className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg text-white shadow-xs transition-colors disabled:opacity-40 ${
                  importCollectionMode === 'replace'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                <FileUp className="w-3.5 h-3.5" />
                <span>
                  {importCollectionMode === 'replace'
                    ? `Ganti Koleksi (${parsedCollectionPreview.schemas.length})`
                    : `Import & Gabungkan (${parsedCollectionPreview.schemas.length})`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-app Delete Confirmation Modal (100% reliable, no blocked window.confirm) */}
      {schemaToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-md w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-950/80 border border-rose-200 dark:border-rose-800 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Hapus Skema Tersimpan?
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tindakan ini tidak dapat dibatalkan.
                </p>
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800 text-xs space-y-1">
              <div className="font-semibold text-slate-800 dark:text-slate-200">
                {schemaToDelete.title}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Grup: <span className="font-medium text-slate-700 dark:text-slate-300">{schemaToDelete.group}</span> · {schemaToDelete.fieldsConfig.length} field terdefinisi
              </div>
              {schemaToDelete.description && (
                <p className="text-[11px] text-slate-400 italic line-clamp-2">
                  "{schemaToDelete.description}"
                </p>
              )}
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400">
              Skema ini akan dihapus permanen dari koleksi penyimpanan browser lokal Anda.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSchemaToDelete(null)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteSavedSchema}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Ya, Hapus Skema</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback Notification */}
      {deleteToast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-lg shadow-xl border border-slate-700 text-xs flex items-center gap-2 animate-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{deleteToast}</span>
        </div>
      )}
    </div>
  );
};

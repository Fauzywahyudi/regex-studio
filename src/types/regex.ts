export interface RegexFlags {
  g: boolean; // global
  i: boolean; // ignore case
  m: boolean; // multiline
  s: boolean; // dotAll
  u: boolean; // unicode
  y: boolean; // sticky
}

export interface MatchGroup {
  index: number;
  name?: string;
  value: string;
  start: number;
  end: number;
}

export interface MatchResult {
  fullMatch: string;
  index: number;
  length: number;
  groups: MatchGroup[];
}

export interface TestCase {
  id: string;
  label: string;
  input: string;
  expectedMatch: boolean;
  actualMatch?: boolean;
}

export interface LibraryPattern {
  id: string;
  title: string;
  category: 'id-identity' | 'web' | 'auth' | 'datetime' | 'text' | 'finance' | 'custom';
  description: string;
  pattern: string;
  flags: string;
  sampleData: string;
  testCases?: TestCase[];
  tags: string[];
  isBuiltIn?: boolean;
  isFavorite?: boolean;
  createdAt: number;
}

export interface RegexHistoryItem {
  id: string;
  timestamp: number;
  pattern: string;
  flags: string;
  matchCount: number;
  samplePreview: string;
  note?: string;
}

export interface TokenExplanation {
  id: string;
  token: string;
  label: string;
  category: 'anchor' | 'character' | 'class' | 'quantifier' | 'group' | 'lookaround' | 'escape' | 'modifier';
  description: string;
  detail: string;
  startIndex: number;
  endIndex: number;
}

export type FieldTypeOverride = 'string' | 'number' | 'email' | 'custom_regex';

export interface JsonFieldRegex {
  path: string;
  key: string;
  type: 'string' | 'number' | 'integer' | 'boolean' | 'array' | 'object' | 'null';
  sampleValue: any;
  regexPattern: string;
  flags: string;
  formatLabel: string;
  description: string;
  confidence: 'high' | 'medium' | 'general' | 'custom';
  schemaType: string;
  isRequired: boolean;
  minLength?: number;
  maxLength?: number;
  minValue?: number;
  maxValue?: number;
  enumValues?: string[];
  typeOverride?: FieldTypeOverride;
  isCustomized?: boolean;
}

export interface SchemaValidationError {
  path: string;
  key: string;
  rule: 'required' | 'type' | 'regex' | 'min_length' | 'max_length' | 'min_value' | 'max_value' | 'enum';
  message: string;
  actualValue: any;
  expected: string;
}

export interface SchemaValidationResult {
  isValid: boolean;
  totalErrors: number;
  errors: SchemaValidationError[];
  errorMap: Record<string, SchemaValidationError[]>;
}

export interface SavedJsonSchema {
  id: string;
  title: string;
  group: string;
  description: string;
  schemaJson: string;
  samplePayloadJson: string;
  fieldsConfig: JsonFieldRegex[];
  createdAt: number;
  updatedAt: number;
}

export interface InteractiveLesson {
  id: number;
  title: string;
  category: string;
  explanation: string;
  hint: string;
  sampleText: string;
  targetExplanation: string;
  initialPattern: string;
  initialFlags: string;
  solutionPattern: string;
  solutionFlags: string;
  requiredMatches: string[];
  forbiddenMatches?: string[];
}

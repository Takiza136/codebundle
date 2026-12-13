export type BundleFormat = 'xml' | 'markdown';

export interface InputFile {
  path: string;
  content: string;
}

export interface PackedFile {
  path: string;
  content: string;
  chars: number;
  lines: number;
  tokens: number;
  originalTokens: number;
  savedTokens: number;
}

export interface SkippedFile {
  path: string;
  reason: string;
}

export interface PackStats {
  fileCount: number;
  skippedCount: number;
  totalLines: number;
  totalChars: number;
  totalContentTokens: number;
  totalTokens: number;
  savedTokens: number;
}

export interface PackOptions {
  format?: BundleFormat;
  slim?: boolean;
  includeTree?: boolean;
  respectDefaultIgnores?: boolean;
  excludeTests?: boolean;
  projectName?: string;
  instruction?: string;
}

export interface PackResult {
  format: BundleFormat;
  slim: boolean;
  projectName: string;
  tree: string;
  output: string;
  files: PackedFile[];
  skipped: SkippedFile[];
  stats: PackStats;
}

export const DEFAULT_IGNORED_DIRS: Set<string>;
export const DEFAULT_IGNORED_FILES: Set<string>;
export const BINARY_EXTENSIONS: Set<string>;

export function normalizePath(filePath: string): string;
export function getExtension(filePath: string): string;
export function shouldIgnorePath(
  filePath: string,
  options?: { excludeTests?: boolean; ignoreMinified?: boolean }
): boolean;
export function isLikelyBinaryContent(content: string): boolean;
export function estimateTokens(text: string): number;
export function slimContent(
  content: string,
  options?: { trimWhitespace?: boolean; collapseBlankLines?: boolean }
): string;
export function buildDirectoryTree(paths: string[]): string;
export function packContext(inputFiles: InputFile[], options?: PackOptions): PackResult;

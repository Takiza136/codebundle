import { useMemo, useRef, useState } from 'react';
import {
  ArrowDownWideNarrow,
  ChevronDown,
  ChevronRight,
  FileCode2,
  FolderOpen,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { SkippedFile } from '../../lib/packer.mjs';

export interface WorkspaceFileItem {
  path: string;
  content: string;
  selected: boolean;
  tokens: number;
  lines: number;
  excludedByFilter: boolean;
}

interface FileSidebarProps {
  projectName: string;
  files: WorkspaceFileItem[];
  skipped: SkippedFile[];
  onPickFiles: (files: FileList) => void;
  onToggleFile: (path: string) => void;
  onRemoveFile: (path: string) => void;
  onSelectAll: () => void;
  onSelectNone: () => void;
  onClearWorkspace: () => void;
  onLoadSample: () => void;
}

export default function FileSidebar({
  projectName,
  files,
  skipped,
  onPickFiles,
  onToggleFile,
  onRemoveFile,
  onSelectAll,
  onSelectNone,
  onClearWorkspace,
  onLoadSample,
}: FileSidebarProps) {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'tokens' | 'path'>('tokens');
  const [showSkipped, setShowSkipped] = useState(false);

  const folderInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const maxTokens = useMemo(
    () => Math.max(1, ...files.map((f) => f.tokens)),
    [files]
  );

  const filteredFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? files.filter((f) => f.path.toLowerCase().includes(q))
      : [...files];

    if (sortBy === 'tokens') {
      list.sort((a, b) => b.tokens - a.tokens || a.path.localeCompare(b.path));
    } else {
      list.sort((a, b) => a.path.localeCompare(b.path));
    }
    return list;
  }, [files, query, sortBy]);

  const selectedCount = files.filter((f) => f.selected && !f.excludedByFilter).length;

  return (
    <aside className="flex flex-col border-b border-neutral-200/80 bg-neutral-50/50 lg:h-[calc(100vh-3.5rem)] lg:border-r lg:border-b-0">
      {/* Hidden native pickers */}
      <input
        ref={folderInputRef}
        type="file"
        multiple
        webkitdirectory=""
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onPickFiles(e.target.files);
          }
          e.target.value = '';
        }}
      />
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onPickFiles(e.target.files);
          }
          e.target.value = '';
        }}
      />

      {/* Top upload & project bar */}
      <div className="border-b border-neutral-200/80 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-400">
              Workspace
            </p>
            <h2 className="truncate text-[14px] font-semibold text-neutral-950">
              {files.length > 0 ? projectName : 'No folder loaded'}
            </h2>
          </div>

          {files.length > 0 && (
            <button
              type="button"
              onClick={onClearWorkspace}
              title="Clear workspace"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-200/70 hover:text-neutral-900 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => folderInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-neutral-950 px-3 py-2 text-[12.5px] font-medium text-white hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span>Open folder</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-[12.5px] font-medium text-neutral-700 hover:border-neutral-400 hover:text-neutral-950 transition-colors cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Add files</span>
          </button>
        </div>

        {files.length > 0 && (
          <div className="mt-3 space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter path..."
                className="w-full rounded-lg border border-neutral-200 bg-white py-1.5 pl-8 pr-7 text-[12.5px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear filter"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-800 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between text-[11.5px] text-neutral-500">
              <div className="flex items-center gap-2.5">
                <span className="font-medium text-neutral-700">
                  {selectedCount}/{files.length} selected
                </span>
                <button
                  type="button"
                  onClick={onSelectAll}
                  className="hover:text-neutral-950 hover:underline underline-offset-2 cursor-pointer"
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={onSelectNone}
                  className="hover:text-neutral-950 hover:underline underline-offset-2 cursor-pointer"
                >
                  None
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSortBy((s) => (s === 'tokens' ? 'path' : 'tokens'))}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-950 transition-colors cursor-pointer"
                title="Toggle sort order"
              >
                <ArrowDownWideNarrow className="h-3 w-3" />
                <span>{sortBy === 'tokens' ? 'Tokens' : 'Path'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* File list or empty drop prompt */}
      <div className="flex-1 overflow-y-auto p-3">
        {files.length === 0 ? (
          <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-white/80 p-6 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-700">
              <FileCode2 className="h-5 w-5" />
            </div>
            <p className="mt-3 text-[13.5px] font-semibold text-neutral-900">
              Drop a folder or files anywhere
            </p>
            <p className="mt-1 max-w-[230px] text-[12px] leading-relaxed text-neutral-500">
              Automatically skips <code className="text-neutral-700">node_modules</code>,{' '}
              <code className="text-neutral-700">.git</code>, lockfiles, and binary assets.
            </p>
            <button
              type="button"
              onClick={onLoadSample}
              className="mt-4 rounded-full border border-neutral-300 bg-white px-3.5 py-1.5 text-[12px] font-medium text-neutral-800 hover:border-neutral-900 hover:text-neutral-950 transition-colors cursor-pointer"
            >
              Try sample project →
            </button>
          </div>
        ) : filteredFiles.length === 0 ? (
          <p className="py-10 text-center text-[12.5px] text-neutral-400">
            No files match &ldquo;{query}&rdquo;.
          </p>
        ) : (
          <ul className="space-y-1">
            {filteredFiles.map((file) => {
              const parts = file.path.split('/');
              const fileName = parts[parts.length - 1];
              const dirPrefix = parts.length > 1 ? `${parts.slice(0, -1).join('/')}/` : '';
              const pct = Math.max(4, Math.round((file.tokens / maxTokens) * 100));
              const dimmed = !file.selected || file.excludedByFilter;

              return (
                <li
                  key={file.path}
                  className={`group rounded-xl border px-2.5 py-2 transition-colors ${
                    dimmed
                      ? 'border-transparent bg-transparent opacity-55 hover:bg-neutral-100/80'
                      : 'border-neutral-200/80 bg-white hover:border-neutral-400'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={file.selected && !file.excludedByFilter}
                      disabled={file.excludedByFilter}
                      onChange={() => onToggleFile(file.path)}
                      className="mt-0.5 h-3.5 w-3.5 rounded border-neutral-300 accent-neutral-950 cursor-pointer disabled:cursor-not-allowed"
                    />
                    <button
                      type="button"
                      onClick={() => !file.excludedByFilter && onToggleFile(file.path)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[12.5px] font-medium text-neutral-900">
                          {fileName}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-neutral-500">
                          {file.tokens.toLocaleString('en-US')}
                        </span>
                      </div>
                      {dirPrefix && (
                        <p className="truncate font-mono text-[11px] text-neutral-400">
                          {dirPrefix}
                        </p>
                      )}
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1 flex-1 overflow-hidden rounded-full bg-neutral-100">
                          <div
                            className={`h-full rounded-full transition-all ${
                              dimmed ? 'bg-neutral-300' : 'bg-neutral-800'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[10.5px] text-neutral-400">
                          {file.excludedByFilter ? 'test skipped' : `${file.lines}L`}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveFile(file.path)}
                      aria-label={`Remove ${file.path}`}
                      className="opacity-0 group-hover:opacity-100 rounded p-0.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900 transition-opacity cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Auto-skipped summary footer */}
      {skipped.length > 0 && (
        <div className="border-t border-neutral-200/80 bg-white/80 px-4 py-2.5 text-[11.5px] text-neutral-500">
          <button
            type="button"
            onClick={() => setShowSkipped((v) => !v)}
            className="flex w-full items-center justify-between text-left hover:text-neutral-900 cursor-pointer"
          >
            <span>
              {skipped.length} ignored {skipped.length === 1 ? 'item' : 'items'} auto-skipped
            </span>
            {showSkipped ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>

          {showSkipped && (
            <ul className="mt-2 max-h-28 space-y-1 overflow-y-auto border-t border-neutral-100 pt-2 font-mono text-[11px] text-neutral-400">
              {skipped.slice(0, 30).map((item, idx) => (
                <li key={`${item.path}-${idx}`} className="flex justify-between gap-2 truncate">
                  <span className="truncate">{item.path}</span>
                  <span className="shrink-0 text-neutral-300">{item.reason}</span>
                </li>
              ))}
              {skipped.length > 30 && (
                <li className="text-neutral-400">+{skipped.length - 30} more...</li>
              )}
            </ul>
          )}
        </div>
      )}
    </aside>
  );
}

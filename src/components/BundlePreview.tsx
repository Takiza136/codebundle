import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode,
  FolderTree,
  MessageSquareText,
  SlidersHorizontal,
} from 'lucide-react';
import type { BundleFormat, PackResult } from '../../lib/packer.mjs';
import { PROMPT_PRESETS, type PromptPresetId } from '../data/promptPresets';

const BUDGET_PRESETS = [
  { label: '8K', value: 8000 },
  { label: '32K', value: 32000 },
  { label: '128K', value: 128000 },
  { label: '200K', value: 200000 },
] as const;

interface BundlePreviewProps {
  result: PackResult;
  format: BundleFormat;
  compact: boolean;
  includeTree: boolean;
  excludeTests: boolean;
  budget: number;
  promptPreset: PromptPresetId;
  instruction: string;
  onFormatChange: (fmt: BundleFormat) => void;
  onCompactChange: (next: boolean) => void;
  onIncludeTreeChange: (next: boolean) => void;
  onExcludeTestsChange: (next: boolean) => void;
  onBudgetChange: (next: number) => void;
  onPromptPresetChange: (presetId: PromptPresetId) => void;
  onInstructionChange: (next: string) => void;
}

export default function BundlePreview({
  result,
  format,
  compact,
  includeTree,
  excludeTests,
  budget,
  promptPreset,
  instruction,
  onFormatChange,
  onCompactChange,
  onIncludeTreeChange,
  onExcludeTestsChange,
  onBudgetChange,
  onPromptPresetChange,
  onInstructionChange,
}: BundlePreviewProps) {
  const [activeTab, setActiveTab] = useState<'bundle' | 'tree'>('bundle');
  const [copied, setCopied] = useState(false);

  const hasFiles = result.stats.fileCount > 0;
  const ratio = budget > 0 ? result.stats.totalTokens / budget : 0;
  const pct = Math.round(ratio * 100);
  const clampedPct = Math.min(100, Math.max(hasFiles ? 2 : 0, pct));
  const isOverBudget = ratio > 1;
  const isNearBudget = !isOverBudget && ratio >= 0.8;

  const barColor = isOverBudget
    ? 'bg-rose-600'
    : isNearBudget
      ? 'bg-amber-500'
      : 'bg-neutral-950';

  const handleCopy = useCallback(async () => {
    if (!hasFiles) return;
    try {
      await navigator.clipboard.writeText(result.output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }, [hasFiles, result.output]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'c') {
        if (!hasFiles) return;
        e.preventDefault();
        void handleCopy();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCopy, hasFiles]);

  const handleDownload = () => {
    if (!hasFiles) return;
    const ext = format === 'markdown' ? 'md' : 'xml';
    const mime = format === 'markdown' ? 'text/markdown;charset=utf-8' : 'application/xml;charset=utf-8';
    const blob = new Blob([result.output], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${result.projectName || 'codebundle'}-bundle.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="flex min-w-0 flex-1 flex-col bg-white lg:h-[calc(100vh-3.5rem)]">
      {/* Top configuration + Token Budget strip */}
      <div className="border-b border-neutral-200/80 px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Format switch + toggles */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Output format"
              className="inline-flex rounded-full bg-neutral-100 p-0.5 text-[12px] font-medium"
            >
              <button
                type="button"
                onClick={() => onFormatChange('xml')}
                className={`rounded-full px-3 py-1 transition-colors cursor-pointer ${
                  format === 'xml'
                    ? 'bg-white text-neutral-950 shadow-2xs'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                XML
              </button>
              <button
                type="button"
                onClick={() => onFormatChange('markdown')}
                className={`rounded-full px-3 py-1 transition-colors cursor-pointer ${
                  format === 'markdown'
                    ? 'bg-white text-neutral-950 shadow-2xs'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                Markdown
              </button>
            </div>

            <button
              type="button"
              onClick={() => onCompactChange(!compact)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium transition-colors cursor-pointer ${
                compact
                  ? 'border-neutral-950 bg-neutral-950 text-white'
                  : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-950'
              }`}
            >
              <span>Compact</span>
              {compact && result.stats.savedTokens > 0 && (
                <span className="rounded-full bg-white/15 px-1.5 py-0.2 text-[10.5px]">
                  −{result.stats.savedTokens.toLocaleString('en-US')}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onIncludeTreeChange(!includeTree)}
              className={`rounded-full border px-3 py-1 text-[12px] font-medium transition-colors cursor-pointer ${
                includeTree
                  ? 'border-neutral-900 bg-neutral-100 text-neutral-950'
                  : 'border-neutral-200 bg-white text-neutral-500 hover:border-neutral-400 hover:text-neutral-900'
              }`}
            >
              Tree header
            </button>

            <button
              type="button"
              onClick={() => onExcludeTestsChange(!excludeTests)}
              className={`rounded-full border px-3 py-1 text-[12px] font-medium transition-colors cursor-pointer ${
                excludeTests
                  ? 'border-neutral-900 bg-neutral-100 text-neutral-950'
                  : 'border-neutral-200 bg-white text-neutral-500 hover:border-neutral-400 hover:text-neutral-900'
              }`}
            >
              Exclude tests
            </button>
          </div>

          {/* Copy & Download primary actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!hasFiles}
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-neutral-700 hover:border-neutral-400 hover:text-neutral-950 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>.{format === 'markdown' ? 'md' : 'xml'}</span>
            </button>

            <button
              type="button"
              disabled={!hasFiles}
              onClick={handleCopy}
              title="Copy bundle (Ctrl+Shift+C)"
              className="inline-flex items-center gap-1.5 rounded-full bg-neutral-950 px-4 py-1.5 text-[12.5px] font-medium text-white hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy bundle'}</span>
            </button>
          </div>
        </div>

        {/* Token Budget Bar */}
        <div className="mt-4 rounded-xl border border-neutral-200/80 bg-neutral-50/70 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-semibold text-neutral-950 font-mono">
                ~{result.stats.totalTokens.toLocaleString('en-US')} tokens
              </span>
              <span className="text-neutral-400">·</span>
              <span className="text-neutral-600">
                {result.stats.fileCount} {result.stats.fileCount === 1 ? 'file' : 'files'}
              </span>
              <span className="text-neutral-400">·</span>
              <span className="text-neutral-600">
                {result.stats.totalLines.toLocaleString('en-US')} lines
              </span>
              <span className="hidden text-neutral-400 sm:inline">·</span>
              <span className="hidden text-neutral-500 sm:inline">
                {(result.stats.totalChars / 1024).toFixed(1)} KB
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <SlidersHorizontal className="h-3 w-3 text-neutral-400" />
              <span className="text-[11.5px] text-neutral-500">Budget:</span>
              {BUDGET_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onBudgetChange(preset.value)}
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium transition-colors cursor-pointer ${
                    budget === preset.value
                      ? 'bg-neutral-950 text-white'
                      : 'text-neutral-500 hover:bg-neutral-200/80 hover:text-neutral-950'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
              <span
                className={`ml-1 font-mono text-[11.5px] font-semibold ${
                  isOverBudget
                    ? 'text-rose-600'
                    : isNearBudget
                      ? 'text-amber-600'
                      : 'text-neutral-600'
                }`}
              >
                {pct}%
              </span>
            </div>
          </div>

          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200/80">
            <div
              className={`h-full rounded-full transition-all duration-300 ${barColor}`}
              style={{ width: `${clampedPct}%` }}
            />
          </div>

          {isOverBudget && (
            <p className="mt-1.5 text-[11.5px] text-rose-600">
              Exceeds {budget.toLocaleString('en-US')} token budget — uncheck heavy files in the
              sidebar or enable Compact / Exclude tests.
            </p>
          )}
        </div>

        {/* Prompt Wrapper & Task Presets */}
        <div className="mt-3 flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
            <span className="inline-flex items-center gap-1 pr-1 font-medium text-neutral-500">
              <MessageSquareText className="h-3.5 w-3.5 text-neutral-400" />
              <span>Prompt:</span>
            </span>
            {PROMPT_PRESETS.map((preset) => {
              const active = promptPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onPromptPresetChange(preset.id)}
                  className={`rounded-full border px-2.5 py-0.5 font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-neutral-950 bg-neutral-950 text-white'
                      : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-950'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {promptPreset !== 'none' && (
            <textarea
              rows={2}
              value={instruction}
              onChange={(e) => onInstructionChange(e.target.value)}
              placeholder="Write instructions to prepend inside <instructions> / ## Prompt Instructions..."
              className="w-full resize-y rounded-xl border border-neutral-200 bg-white px-3 py-2 text-[12px] leading-relaxed text-neutral-800 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
            />
          )}
        </div>
      </div>

      {/* Preview Tabs */}
      <div className="flex items-center justify-between border-b border-neutral-200/80 px-4 sm:px-6">
        <div className="flex items-center gap-5 text-[12.5px]">
          <button
            type="button"
            onClick={() => setActiveTab('bundle')}
            className={`inline-flex items-center gap-1.5 border-b-2 py-2.5 font-medium transition-colors cursor-pointer ${
              activeTab === 'bundle'
                ? 'border-neutral-950 text-neutral-950'
                : 'border-transparent text-neutral-400 hover:text-neutral-800'
            }`}
          >
            <FileCode className="h-3.5 w-3.5" />
            <span>Bundle Output</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tree')}
            className={`inline-flex items-center gap-1.5 border-b-2 py-2.5 font-medium transition-colors cursor-pointer ${
              activeTab === 'tree'
                ? 'border-neutral-950 text-neutral-950'
                : 'border-transparent text-neutral-400 hover:text-neutral-800'
            }`}
          >
            <FolderTree className="h-3.5 w-3.5" />
            <span>Directory Tree</span>
          </button>
        </div>

        <span className="hidden font-mono text-[11px] text-neutral-400 sm:inline">
          {format === 'xml' ? '<context> XML' : 'Markdown fenced'}
        </span>
      </div>

      {/* Code preview canvas */}
      <div className="flex-1 overflow-auto bg-[#FAFAFA] p-4 sm:p-6">
        {!hasFiles ? (
          <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center">
            <p className="text-[14px] font-medium text-neutral-800">
              Your packed prompt context will appear here
            </p>
            <p className="mt-1 max-w-md text-[12.5px] leading-relaxed text-neutral-500">
              Open a folder, drag files into the window, paste a snippet, or load the sample
              project to inspect token counts and generate a clean XML/Markdown bundle.
            </p>
          </div>
        ) : activeTab === 'tree' ? (
          <pre className="whitespace-pre font-mono text-[12.5px] leading-[1.7] text-neutral-800">
            {result.tree || '(Empty tree)'}
          </pre>
        ) : (
          <pre className="whitespace-pre-wrap break-words font-mono text-[12px] leading-[1.65] text-neutral-800">
            {result.output}
          </pre>
        )}
      </div>
    </section>
  );
}

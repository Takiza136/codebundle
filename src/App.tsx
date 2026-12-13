import { useCallback, useEffect, useMemo, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import {
  estimateTokens,
  packContext,
  shouldIgnorePath,
  slimContent,
  type BundleFormat,
  type InputFile,
  type SkippedFile,
} from '../lib/packer.mjs';
import Header from './components/Header';
import FileSidebar, { type WorkspaceFileItem } from './components/FileSidebar';
import BundlePreview from './components/BundlePreview';
import PasteFileModal from './components/PasteFileModal';
import { PROMPT_PRESETS, type PromptPresetId } from './data/promptPresets';
import { SAMPLE_PROJECT_FILES, SAMPLE_PROJECT_NAME } from './data/sampleProject';
import { loadFromDataTransfer, loadFromFileList } from './utils/fileLoader';

interface StoredFile extends InputFile {
  selected: boolean;
}

export default function App() {
  const [projectName, setProjectName] = useState(SAMPLE_PROJECT_NAME);
  const [workspaceFiles, setWorkspaceFiles] = useState<StoredFile[]>(() =>
    SAMPLE_PROJECT_FILES.filter((f) => !shouldIgnorePath(f.path, { excludeTests: false })).map(
      (f) => ({ ...f, selected: true })
    )
  );
  const [autoSkipped, setAutoSkipped] = useState<SkippedFile[]>(() =>
    SAMPLE_PROJECT_FILES.filter((f) => shouldIgnorePath(f.path, { excludeTests: false })).map(
      (f) => ({ path: f.path, reason: 'ignored-pattern' })
    )
  );

  const [format, setFormat] = useState<BundleFormat>('xml');
  const [compact, setCompact] = useState(true);
  const [includeTree, setIncludeTree] = useState(true);
  const [excludeTests, setExcludeTests] = useState(false);
  const [budget, setBudget] = useState(32000);
  const [promptPreset, setPromptPreset] = useState<PromptPresetId>('none');
  const [instruction, setInstruction] = useState('');
  const [pasteOpen, setPasteOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const handleLoadSample = useCallback(() => {
    setProjectName(SAMPLE_PROJECT_NAME);
    const kept: StoredFile[] = [];
    const ignored: SkippedFile[] = [];
    for (const file of SAMPLE_PROJECT_FILES) {
      if (shouldIgnorePath(file.path, { excludeTests: false })) {
        ignored.push({ path: file.path, reason: 'ignored-pattern' });
      } else {
        kept.push({ ...file, selected: true });
      }
    }
    setWorkspaceFiles(kept);
    setAutoSkipped(ignored);
  }, []);

  const applyLoadedWorkspace = useCallback(
    (loaded: { projectName: string; files: InputFile[]; autoSkipped: SkippedFile[] }, replace: boolean) => {
      if (replace) {
        setProjectName(loaded.projectName);
        setWorkspaceFiles(loaded.files.map((f) => ({ ...f, selected: true })));
        setAutoSkipped(loaded.autoSkipped);
      } else {
        setWorkspaceFiles((prev) => {
          const map = new Map(prev.map((f) => [f.path, f]));
          for (const f of loaded.files) {
            map.set(f.path, { ...f, selected: true });
          }
          return Array.from(map.values()).sort((a, b) => a.path.localeCompare(b.path));
        });
        if (loaded.autoSkipped.length > 0) {
          setAutoSkipped((prev) => [...prev, ...loaded.autoSkipped]);
        }
      }
    },
    []
  );

  const handlePickFiles = useCallback(
    async (fileList: FileList) => {
      const loaded = await loadFromFileList(fileList);
      const isFolderPick = Array.from(fileList).some(
        (f) => Boolean((f as File & { webkitRelativePath?: string }).webkitRelativePath)
      );
      applyLoadedWorkspace(loaded, isFolderPick || workspaceFiles.length === 0);
    },
    [applyLoadedWorkspace, workspaceFiles.length]
  );

  const handleAddPastedFile = useCallback((path: string, content: string) => {
    setWorkspaceFiles((prev) => {
      const filtered = prev.filter((f) => f.path !== path);
      return [...filtered, { path, content, selected: true }].sort((a, b) =>
        a.path.localeCompare(b.path)
      );
    });
  }, []);

  // Global drag-and-drop listeners (supports dropping entire folders anywhere)
  useEffect(() => {
    let dragCounter = 0;

    const onDragEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
      dragCounter++;
      setIsDragging(true);
    };

    const onDragOver = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
    };

    const onDragLeave = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
      dragCounter = Math.max(0, dragCounter - 1);
      if (dragCounter === 0) setIsDragging(false);
    };

    const onDrop = async (e: DragEvent) => {
      e.preventDefault();
      dragCounter = 0;
      setIsDragging(false);
      if (!e.dataTransfer) return;
      const loaded = await loadFromDataTransfer(e.dataTransfer);
      if (loaded.files.length > 0 || loaded.autoSkipped.length > 0) {
        applyLoadedWorkspace(loaded, true);
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [applyLoadedWorkspace]);

  const sidebarItems: WorkspaceFileItem[] = useMemo(() => {
    return workspaceFiles.map((file) => {
      const processed = compact ? slimContent(file.content) : file.content.replace(/\r\n/g, '\n');
      const excludedByFilter = excludeTests && shouldIgnorePath(file.path, { excludeTests: true });
      return {
        path: file.path,
        content: file.content,
        selected: file.selected,
        tokens: estimateTokens(processed),
        lines: processed ? processed.split('\n').length : 0,
        excludedByFilter,
      };
    });
  }, [workspaceFiles, compact, excludeTests]);

  const handlePromptPresetChange = useCallback((nextPreset: PromptPresetId) => {
    setPromptPreset(nextPreset);
    const preset = PROMPT_PRESETS.find((p) => p.id === nextPreset);
    if (!preset) return;
    if (nextPreset === 'none') {
      setInstruction('');
    } else if (nextPreset !== 'custom') {
      setInstruction(preset.template);
    }
  }, []);

  const handleInstructionChange = useCallback((nextText: string) => {
    setInstruction(nextText);
    const matched = PROMPT_PRESETS.find(
      (p) => p.id !== 'none' && p.id !== 'custom' && p.template === nextText
    );
    if (!matched) {
      setPromptPreset('custom');
    }
  }, []);

  const packResult = useMemo(() => {
    const activeInput = workspaceFiles
      .filter((f) => f.selected)
      .map(({ path, content }) => ({ path, content }));

    return packContext(activeInput, {
      format,
      slim: compact,
      includeTree,
      respectDefaultIgnores: true,
      excludeTests,
      projectName,
      instruction: promptPreset === 'none' ? '' : instruction,
    });
  }, [workspaceFiles, format, compact, includeTree, excludeTests, projectName, promptPreset, instruction]);

  const combinedSkipped = useMemo(() => {
    const map = new Map<string, SkippedFile>();
    for (const item of [...autoSkipped, ...packResult.skipped]) {
      map.set(item.path, item);
    }
    return Array.from(map.values());
  }, [autoSkipped, packResult.skipped]);

  return (
    <div className="min-h-screen bg-white text-neutral-950">
      <Header
        onLoadSample={handleLoadSample}
        onOpenPasteModal={() => setPasteOpen(true)}
      />

      <main className="mx-auto grid max-w-[1360px] grid-cols-1 lg:grid-cols-[340px_1fr]">
        <FileSidebar
          projectName={projectName}
          files={sidebarItems}
          skipped={combinedSkipped}
          onPickFiles={handlePickFiles}
          onToggleFile={(targetPath) =>
            setWorkspaceFiles((prev) =>
              prev.map((f) => (f.path === targetPath ? { ...f, selected: !f.selected } : f))
            )
          }
          onRemoveFile={(targetPath) =>
            setWorkspaceFiles((prev) => prev.filter((f) => f.path !== targetPath))
          }
          onSelectAll={() =>
            setWorkspaceFiles((prev) => prev.map((f) => ({ ...f, selected: true })))
          }
          onSelectNone={() =>
            setWorkspaceFiles((prev) => prev.map((f) => ({ ...f, selected: false })))
          }
          onClearWorkspace={() => {
            setWorkspaceFiles([]);
            setAutoSkipped([]);
            setProjectName('workspace');
          }}
          onLoadSample={handleLoadSample}
        />

        <BundlePreview
          result={packResult}
          format={format}
          compact={compact}
          includeTree={includeTree}
          excludeTests={excludeTests}
          budget={budget}
          promptPreset={promptPreset}
          instruction={instruction}
          onFormatChange={setFormat}
          onCompactChange={setCompact}
          onIncludeTreeChange={setIncludeTree}
          onExcludeTestsChange={setExcludeTests}
          onBudgetChange={setBudget}
          onPromptPresetChange={handlePromptPresetChange}
          onInstructionChange={handleInstructionChange}
        />
      </main>

      <PasteFileModal
        open={pasteOpen}
        onClose={() => setPasteOpen(false)}
        onAddFile={handleAddPastedFile}
      />

      {/* Full-window drag-and-drop overlay */}
      {isDragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-white/85 p-6 backdrop-blur-xs">
          <div className="flex flex-col items-center rounded-3xl border-2 border-dashed border-neutral-950 bg-white px-12 py-10 text-center shadow-xl">
            <UploadCloud className="h-9 w-9 text-neutral-950" />
            <p className="mt-3 text-[16px] font-semibold tracking-[-0.02em] text-neutral-950">
              Drop folder or source files
            </p>
            <p className="mt-1 text-[12.5px] text-neutral-500">
              Processed locally in your browser — nothing is uploaded
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

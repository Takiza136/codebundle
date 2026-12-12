import {
  DEFAULT_IGNORED_DIRS,
  isLikelyBinaryContent,
  normalizePath,
  shouldIgnorePath,
  type InputFile,
  type SkippedFile,
} from '../../lib/packer.mjs';

const MAX_FILE_BYTES = 256 * 1024; // 256 KB per file safety guard

export interface LoadedWorkspace {
  projectName: string;
  files: InputFile[];
  autoSkipped: SkippedFile[];
}

interface WebkitFileEntry {
  isFile: boolean;
  isDirectory: boolean;
  name: string;
  fullPath?: string;
  file?: (success: (file: File) => void, error?: (err: unknown) => void) => void;
  createReader?: () => {
    readEntries: (success: (entries: WebkitFileEntry[]) => void, error?: (err: unknown) => void) => void;
  };
}

function readAllDirectoryEntries(entry: WebkitFileEntry): Promise<WebkitFileEntry[]> {
  return new Promise((resolve) => {
    if (!entry.createReader) {
      resolve([]);
      return;
    }
    const reader = entry.createReader();
    const collected: WebkitFileEntry[] = [];

    const readBatch = () => {
      reader.readEntries(
        (batch) => {
          if (batch.length === 0) {
            resolve(collected);
          } else {
            collected.push(...batch);
            readBatch();
          }
        },
        () => resolve(collected)
      );
    };

    readBatch();
  });
}

function entryToFile(entry: WebkitFileEntry): Promise<File | null> {
  return new Promise((resolve) => {
    if (!entry.file) {
      resolve(null);
      return;
    }
    entry.file(
      (f) => resolve(f),
      () => resolve(null)
    );
  });
}

/**
 * Strip shared top-level folder prefix if all files come from a single dropped/selected directory.
 */
function inferProjectNameAndStripRoot(rawItems: Array<{ path: string; file: File }>) {
  if (rawItems.length === 0) {
    return { projectName: 'workspace', items: rawItems };
  }

  const firstSegments = new Set(
    rawItems
      .map((item) => normalizePath(item.path).split('/'))
      .filter((parts) => parts.length > 1)
      .map((parts) => parts[0])
  );

  if (firstSegments.size === 1 && rawItems.every((item) => normalizePath(item.path).includes('/'))) {
    const rootName = Array.from(firstSegments)[0];
    const prefix = `${rootName}/`;
    return {
      projectName: rootName,
      items: rawItems.map((item) => ({
        path: normalizePath(item.path).slice(prefix.length),
        file: item.file,
      })),
    };
  }

  return {
    projectName: 'workspace',
    items: rawItems.map((item) => ({
      path: normalizePath(item.path),
      file: item.file,
    })),
  };
}

async function processFilePairs(rawPairs: Array<{ path: string; file: File }>): Promise<LoadedWorkspace> {
  const { projectName, items } = inferProjectNameAndStripRoot(rawPairs);
  const files: InputFile[] = [];
  const autoSkipped: SkippedFile[] = [];

  for (const { path, file } of items) {
    if (!path) continue;

    if (shouldIgnorePath(path, { excludeTests: false })) {
      autoSkipped.push({ path, reason: 'ignored-pattern' });
      continue;
    }

    if (file.size > MAX_FILE_BYTES) {
      autoSkipped.push({ path, reason: 'exceeds-256kb' });
      continue;
    }

    try {
      const content = await file.text();
      if (isLikelyBinaryContent(content)) {
        autoSkipped.push({ path, reason: 'binary-content' });
        continue;
      }
      files.push({ path, content });
    } catch {
      autoSkipped.push({ path, reason: 'unreadable' });
    }
  }

  files.sort((a, b) => a.path.localeCompare(b.path));
  return { projectName, files, autoSkipped };
}

/**
 * Load files from a standard `<input type="file">` or `<input webkitdirectory>` FileList.
 */
export async function loadFromFileList(fileList: FileList | File[]): Promise<LoadedWorkspace> {
  const list = Array.from(fileList);
  const rawPairs: Array<{ path: string; file: File }> = [];
  const earlySkipped: SkippedFile[] = [];

  for (const file of list) {
    const rawPath = normalizePath(
      (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name
    );
    const segments = rawPath.split('/');
    // Skip ignored directories immediately without touching disk content
    if (segments.slice(0, -1).some((seg) => DEFAULT_IGNORED_DIRS.has(seg))) {
      earlySkipped.push({ path: rawPath, reason: 'ignored-dir' });
      continue;
    }
    rawPairs.push({ path: rawPath, file });
  }

  const result = await processFilePairs(rawPairs);
  return {
    ...result,
    autoSkipped: [...earlySkipped, ...result.autoSkipped],
  };
}

/**
 * Load files recursively from Drag-and-Drop DataTransfer (supports dropping entire folders).
 */
export async function loadFromDataTransfer(dataTransfer: DataTransfer): Promise<LoadedWorkspace> {
  const items = Array.from(dataTransfer.items || []);
  const rawPairs: Array<{ path: string; file: File }> = [];
  const earlySkipped: SkippedFile[] = [];

  const entries: WebkitFileEntry[] = [];
  for (const item of items) {
    if (item.kind !== 'file') continue;
    const getEntry = (item as DataTransferItem & { webkitGetAsEntry?: () => WebkitFileEntry | null })
      .webkitGetAsEntry;
    const entry = typeof getEntry === 'function' ? getEntry.call(item) : null;
    if (entry) {
      entries.push(entry);
    }
  }

  if (entries.length === 0) {
    return loadFromFileList(dataTransfer.files);
  }

  async function walkEntry(entry: WebkitFileEntry, parentPath: string) {
    const relPath = parentPath ? `${parentPath}/${entry.name}` : entry.name;

    if (entry.isDirectory) {
      if (DEFAULT_IGNORED_DIRS.has(entry.name)) {
        earlySkipped.push({ path: `${relPath}/`, reason: 'ignored-dir' });
        return;
      }
      const children = await readAllDirectoryEntries(entry);
      for (const child of children) {
        await walkEntry(child, relPath);
      }
      return;
    }

    if (entry.isFile) {
      if (shouldIgnorePath(relPath, { excludeTests: false })) {
        earlySkipped.push({ path: relPath, reason: 'ignored-pattern' });
        return;
      }
      const file = await entryToFile(entry);
      if (file) {
        rawPairs.push({ path: relPath, file });
      }
    }
  }

  for (const entry of entries) {
    await walkEntry(entry, '');
  }

  const result = await processFilePairs(rawPairs);
  return {
    ...result,
    autoSkipped: [...earlySkipped, ...result.autoSkipped],
  };
}

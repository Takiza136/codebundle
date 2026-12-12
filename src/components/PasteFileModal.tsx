import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { normalizePath } from '../../lib/packer.mjs';

interface PasteFileModalProps {
  open: boolean;
  onClose: () => void;
  onAddFile: (path: string, content: string) => void;
}

export default function PasteFileModal({ open, onClose, onAddFile }: PasteFileModalProps) {
  const [filePath, setFilePath] = useState('src/snippet.ts');
  const [content, setContent] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizePath(filePath.trim());
    if (!clean || !content.trim()) return;
    onAddFile(clean, content);
    setFilePath('src/snippet.ts');
    setContent('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="paste-file-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
          <h2 id="paste-file-title" className="text-[15px] font-semibold text-neutral-950">
            Paste file into workspace
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label
              htmlFor="paste-path-input"
              className="block text-[12px] font-medium text-neutral-600"
            >
              Relative path
            </label>
            <input
              id="paste-path-input"
              type="text"
              value={filePath}
              onChange={(e) => setFilePath(e.target.value)}
              placeholder="src/components/Button.tsx"
              required
              className="mt-1 w-full rounded-xl border border-neutral-200 px-3 py-2 font-mono text-[12.5px] text-neutral-950 focus:border-neutral-950 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="paste-content-input"
              className="block text-[12px] font-medium text-neutral-600"
            >
              File content
            </label>
            <textarea
              id="paste-content-input"
              rows={9}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  handleSubmit(e);
                }
              }}
              placeholder="Paste source code or markdown..."
              required
              className="mt-1 w-full rounded-xl border border-neutral-200 p-3 font-mono text-[12px] leading-relaxed text-neutral-900 focus:border-neutral-950 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-neutral-200 px-4 py-1.5 text-[12.5px] font-medium text-neutral-600 hover:border-neutral-400 hover:text-neutral-950 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-neutral-950 px-4 py-1.5 text-[12.5px] font-medium text-white hover:bg-neutral-800 cursor-pointer"
            >
              Add to bundle
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

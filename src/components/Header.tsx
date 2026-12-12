import { FilePlus2, FolderCode, Github } from 'lucide-react';

interface HeaderProps {
  onLoadSample: () => void;
  onOpenPasteModal: () => void;
}

export default function Header({ onLoadSample, onOpenPasteModal }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-neutral-950 text-white">
            <svg viewBox="0 0 32 32" fill="none" className="h-4 w-4" aria-hidden="true">
              <path
                d="M10.5 11.5L7.2 16l3.3 4.5"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M21.5 11.5L24.8 16l-3.3 4.5"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M13.5 13h5M13.5 16h5M13.5 19h3.5"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <span className="text-[15px] font-semibold tracking-[-0.025em] text-neutral-950">
            codebundle
          </span>
          <span className="hidden rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-0.5 text-[11px] font-medium text-neutral-500 sm:inline-block">
            100% client-side
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-[12.5px] font-medium text-neutral-700 hover:border-neutral-400 hover:text-neutral-950 transition-colors cursor-pointer"
          >
            <FolderCode className="h-3.5 w-3.5" />
            <span>Load sample</span>
          </button>

          <button
            type="button"
            onClick={onOpenPasteModal}
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-[12.5px] font-medium text-neutral-700 hover:border-neutral-400 hover:text-neutral-950 transition-colors cursor-pointer"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Paste file</span>
          </button>

          <a
            href="https://github.com/Takiza136/codebundle"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1.5 text-[12.5px] font-medium text-neutral-700 hover:bg-neutral-200/80 hover:text-neutral-950 transition-colors"
          >
            <Github className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">GitHub</span>
          </a>
        </div>
      </div>
    </header>
  );
}

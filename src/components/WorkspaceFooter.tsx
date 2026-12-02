interface WorkspaceFooterProps {
  onOpenAbout: () => void;
  onOpenPrivacy: () => void;
}

export function WorkspaceFooter({ onOpenAbout, onOpenPrivacy }: WorkspaceFooterProps) {
  return (
    <footer className="border-t border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1221]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#475569] dark:text-slate-400">
        <span className="flex flex-wrap items-center gap-2">
          <span>
            Made with &lt;3 by{' '}
            <button
              type="button"
              onClick={onOpenAbout}
              className="font-medium underline underline-offset-2 text-[#0A2240] dark:text-slate-200 hover:text-[#003380] dark:hover:text-blue-400 transition-colors"
            >
              Marco
            </button>
          </span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="underline underline-offset-2 hover:text-[#0A2240] dark:hover:text-slate-200 transition-colors"
          >
            Privacy &amp; Terms
          </button>
        </span>
        <span>
          Curriculum data sourced from{' '}
          <a
            href="https://account-uan.addu.edu.ph/current-curriculum"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-[#0A2240] dark:hover:text-slate-200"
          >
            account-uan.addu.edu.ph
          </a>
        </span>
      </div>
    </footer>
  );
}

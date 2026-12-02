import { useState } from 'react';
import type { User } from 'firebase/auth';
import { ModalShell } from '../ModalShell';

interface EraseDataModalProps {
  user: User | null;
  onClose: () => void;
  onBack?: (() => void) | null;
  onEraseAllLocalData: () => Promise<void>;
}

export function EraseDataModal({
  user,
  onClose,
  onBack,
  onEraseAllLocalData,
}: EraseDataModalProps) {
  const [erasing, setErasing] = useState(false);

  return (
    <ModalShell
      title="Erase all information on this device?"
      labelledBy="erase-modal-title"
      onClose={onClose}
      onBack={onBack}
    >
      <div className="space-y-4">
        <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
          This will permanently wipe all locally saved AdDUssistant information on this browser—including your entered grades, custom roadmap edits, class schedule, tardiness tracker counts, backlogs, and prerequisite overrides.
        </p>

        {user && (
          <p className="text-xs text-[#475569] dark:text-slate-400 p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700">
            You are currently signed in. Clearing this device will also sign you out here so your saved Google Cloud backup is not overwritten.
          </p>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 text-xs font-medium text-[#475569] dark:text-slate-300 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={erasing}
            onClick={async () => {
              setErasing(true);
              try {
                await onEraseAllLocalData();
                onClose();
              } finally {
                setErasing(false);
              }
            }}
            className="h-10 px-4 text-xs font-semibold text-white bg-[#DC2626] hover:bg-red-700 disabled:opacity-60 rounded-lg transition-colors"
          >
            {erasing ? 'Erasing…' : 'Yes, erase all information'}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

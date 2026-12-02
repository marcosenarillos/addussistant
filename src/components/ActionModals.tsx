import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { ProgramTemplate, RoadmapState } from '../types/qpi';
import { ModalShell } from './ModalShell';

interface ProgramSwitchModalProps {
  pendingProgram: ProgramTemplate | null;
  onConfirm: (preserveGrades: boolean) => void;
  onCancel: () => void;
}

export function ProgramSwitchModal({
  pendingProgram,
  onConfirm,
  onCancel,
}: ProgramSwitchModalProps) {
  if (!pendingProgram) return null;

  return (
    <ModalShell
      title={`Switch to ${pendingProgram.code}?`}
      labelledBy="switch-program-title"
      onClose={onCancel}
      maxWidthClass="max-w-md"
      bodySpacingClass="space-y-4"
    >
      <p className="text-sm text-[#475569] dark:text-slate-400 leading-relaxed">
        You already have letter grades entered. Would you like to keep grades for matching AdDU course codes when loading{' '}
        <strong className="text-[#0A2240] dark:text-slate-100">{pendingProgram.description}</strong>?
      </p>
      <div className="flex flex-col sm:flex-row sm:justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-3.5 py-2 text-xs font-medium text-[#475569] dark:text-slate-300 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onConfirm(false)}
          className="px-3.5 py-2 text-xs font-medium text-[#0A2240] dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
        >
          Reset All Grades
        </button>
        <button
          type="button"
          onClick={() => onConfirm(true)}
          className="px-4 py-2 text-xs font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500"
        >
          Keep Matching Grades
        </button>
      </div>
    </ModalShell>
  );
}

interface ShareSnapshotModalProps {
  open: boolean;
  snapshotUrl: string;
  onClose: () => void;
}

export function ShareSnapshotModal({ open, snapshotUrl, onClose }: ShareSnapshotModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(snapshotUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback selection
    }
  }

  return (
    <ModalShell
      title="Share Read-Only Snapshot"
      labelledBy="share-snapshot-title"
      onClose={onClose}
      maxWidthClass="max-w-lg"
      bodySpacingClass="space-y-4"
    >
      <p className="text-sm text-[#475569] dark:text-slate-400 leading-relaxed">
        Anyone with this link can view a read-only copy of your current courses, grades, and QPI breakdown—and optionally save a copy into their own workspace.
      </p>

      <div className="flex items-center gap-2">
        <input
          type="text"
          readOnly
          value={snapshotUrl}
          onFocus={(e) => e.target.select()}
          className="flex-1 px-3 py-2 text-xs font-mono bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none"
        />
        <button
          type="button"
          onClick={handleCopy}
          className="px-4 py-2 text-xs font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Copy Link</span>
            </>
          )}
        </button>
      </div>
    </ModalShell>
  );
}

interface SyncConflictModalProps {
  open: boolean;
  localRoadmap: RoadmapState;
  cloudRoadmap: RoadmapState | null;
  onUseCloud: () => void;
  onKeepLocal: () => void;
  onCancel: () => void;
}

export function SyncConflictModal({
  open,
  localRoadmap,
  cloudRoadmap,
  onUseCloud,
  onKeepLocal,
  onCancel,
}: SyncConflictModalProps) {
  if (!open || !cloudRoadmap) return null;

  return (
    <ModalShell
      title="Choose Roadmap to Sync"
      labelledBy="sync-conflict-title"
      onClose={onCancel}
      maxWidthClass="max-w-lg"
      bodySpacingClass="space-y-4"
    >
      <p className="text-sm text-[#475569] dark:text-slate-400 leading-relaxed">
        Your Google account already has a saved roadmap in the cloud, and this browser also has local changes. Which version should AdDUssistant keep active?
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800">
          <div className="font-semibold text-[#0A2240] dark:text-slate-100">This Device (Local)</div>
          <div className="mt-1 text-[#475569] dark:text-slate-400 truncate">
            {localRoadmap.programCode}
          </div>
          <div className="text-[#475569] dark:text-slate-400 tabular-nums">
            {localRoadmap.semesters.length} terms
          </div>
        </div>
        <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800">
          <div className="font-semibold text-[#0A2240] dark:text-slate-100">Google Cloud Save</div>
          <div className="mt-1 text-[#475569] dark:text-slate-400 truncate">
            {cloudRoadmap.programCode}
          </div>
          <div className="text-[#475569] dark:text-slate-400 tabular-nums">
            {cloudRoadmap.semesters.length} terms
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onKeepLocal}
          className="px-4 py-2 text-xs font-medium text-[#0A2240] dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
        >
          Keep Local &amp; Upload
        </button>
        <button
          type="button"
          onClick={onUseCloud}
          className="px-4 py-2 text-xs font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500"
        >
          Load Google Cloud Save
        </button>
      </div>
    </ModalShell>
  );
}

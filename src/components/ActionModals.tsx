import { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import type { ProgramTemplate, RoadmapState } from '../types/qpi';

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
    <div className="fixed inset-0 z-50 bg-[#0A2240]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="switch-program-title"
        className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-xl shadow-xl p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="switch-program-title" className="text-lg font-semibold text-[#0A2240]">
            Switch to {pendingProgram.code}?
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close modal"
            className="text-[#475569] hover:text-[#0A2240] p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm text-[#475569] leading-relaxed">
          You already have letter grades entered. Would you like to keep grades for matching AdDU course codes when loading{' '}
          <strong className="text-[#0A2240]">{pendingProgram.description}</strong>?
        </p>
        <div className="flex flex-col sm:flex-row sm:justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 text-xs font-medium text-[#475569] border border-[#E2E8F0] rounded-lg hover:bg-[#F8FAFC]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(false)}
            className="px-3.5 py-2 text-xs font-medium text-[#0A2240] border border-[#E2E8F0] rounded-lg hover:bg-[#F8FAFC]"
          >
            Reset All Grades
          </button>
          <button
            type="button"
            onClick={() => onConfirm(true)}
            className="px-4 py-2 text-xs font-medium text-white bg-[#0A2240] rounded-lg hover:bg-[#003380]"
          >
            Keep Matching Grades
          </button>
        </div>
      </div>
    </div>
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
    <div className="fixed inset-0 z-50 bg-[#0A2240]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-snapshot-title"
        className="max-w-lg w-full bg-white border border-[#E2E8F0] rounded-xl shadow-xl p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="share-snapshot-title" className="text-lg font-semibold text-[#0A2240]">
            Share Read-Only Snapshot
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-[#475569] hover:text-[#0A2240] p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm text-[#475569] leading-relaxed">
          Anyone with this link can view a read-only copy of your current courses, grades, and QPI breakdown—and optionally save a copy into their own workspace.
        </p>

        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={snapshotUrl}
            onFocus={(e) => e.target.select()}
            className="flex-1 px-3 py-2 text-xs font-mono bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#0A2240] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="px-4 py-2 text-xs font-medium text-white bg-[#0A2240] rounded-lg hover:bg-[#003380] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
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
      </div>
    </div>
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
    <div className="fixed inset-0 z-50 bg-[#0A2240]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sync-conflict-title"
        className="max-w-lg w-full bg-white border border-[#E2E8F0] rounded-xl shadow-xl p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="sync-conflict-title" className="text-lg font-semibold text-[#0A2240]">
            Choose Roadmap to Sync
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close modal"
            className="text-[#475569] hover:text-[#0A2240] p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm text-[#475569] leading-relaxed">
          Your Google account already has a saved roadmap in the cloud, and this browser also has local changes. Which version should AdDUssistant keep active?
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
            <div className="font-semibold text-[#0A2240]">This Device (Local)</div>
            <div className="mt-1 text-[#475569] truncate">{localRoadmap.programCode}</div>
            <div className="text-[#475569] tabular-nums">
              {localRoadmap.semesters.length} terms
            </div>
          </div>
          <div className="p-3.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
            <div className="font-semibold text-[#0A2240]">Google Cloud Save</div>
            <div className="mt-1 text-[#475569] truncate">{cloudRoadmap.programCode}</div>
            <div className="text-[#475569] tabular-nums">
              {cloudRoadmap.semesters.length} terms
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onKeepLocal}
            className="px-4 py-2 text-xs font-medium text-[#0A2240] border border-[#E2E8F0] rounded-lg hover:bg-[#F8FAFC]"
          >
            Keep Local &amp; Upload
          </button>
          <button
            type="button"
            onClick={onUseCloud}
            className="px-4 py-2 text-xs font-medium text-white bg-[#0A2240] rounded-lg hover:bg-[#003380]"
          >
            Load Google Cloud Save
          </button>
        </div>
      </div>
    </div>
  );
}

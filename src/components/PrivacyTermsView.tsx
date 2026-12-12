import type { User } from 'firebase/auth';
import type { CloudSyncStatus } from '../types/qpi';
import { PrivacyTermsContent } from './PrivacyTermsContent';

interface PrivacyTermsViewProps {
  user: User | null;
  syncStatus: CloudSyncStatus;
  authBusy: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenEraseDeviceModal: () => void;
  onDeleteAccountAndCloudData: () => Promise<void>;
  onGoToPlanner: () => void;
}

export function PrivacyTermsView({
  user,
  syncStatus,
  authBusy,
  onSignIn,
  onSignOut,
  onOpenEraseDeviceModal,
  onDeleteAccountAndCloudData,
  onGoToPlanner,
}: PrivacyTermsViewProps) {
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E8F0] dark:border-slate-800 pb-6">
        <div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0A2240] dark:text-slate-100 text-balance">
            Privacy &amp; Terms
          </h1>
          <p className="mt-1.5 text-sm text-[#475569] dark:text-slate-400 max-w-2xl">
          AdDUssistant · Independent Student Project
        </p>
        </div>
        <button
          type="button"
          onClick={onGoToPlanner}
          className="px-4 py-2 text-xs font-medium text-[#0A2240] dark:text-slate-200 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
        >
          Back to Planner
        </button>
      </div>

      <PrivacyTermsContent
        mode="page"
        user={user}
        syncStatus={syncStatus}
        authBusy={authBusy}
        onSignIn={onSignIn}
        onSignOut={onSignOut}
        onOpenEraseDeviceModal={onOpenEraseDeviceModal}
        onDeleteAccountAndCloudData={onDeleteAccountAndCloudData}
      />
    </div>
  );
}

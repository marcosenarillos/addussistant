import type { User } from 'firebase/auth';
import type { ThemeMode } from '../hooks/useTheme';
import type { CloudSyncStatus } from '../types/qpi';
import { AboutModal } from './modals/AboutModal';
import { AccountModal } from './modals/AccountModal';
import { EraseDataModal } from './modals/EraseDataModal';
import { HelpModal } from './modals/HelpModal';
import { SettingsModal } from './modals/SettingsModal';
import { ModalShell } from './ModalShell';
import { PrivacyTermsContent } from './PrivacyTermsContent';
import type { UtilityModalType } from './TopBar';

interface UtilityModalsProps {
  activeModal: UtilityModalType;
  previousModal: UtilityModalType;
  onNavigateModal: (next: UtilityModalType, trackBack?: boolean) => void;
  onBack: () => void;
  onClose: () => void;
  theme: ThemeMode;
  onSetTheme: (theme: ThemeMode) => void;
  user: User | null;
  syncStatus: CloudSyncStatus;
  authBusy: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onForceSync: () => Promise<void>;
  onEraseAllLocalData: () => Promise<void>;
  onDeleteAccountAndCloudData: () => Promise<void>;
  onOpenFullPrivacyPage: () => void;
}

export function UtilityModals({
  activeModal,
  previousModal,
  onNavigateModal,
  onBack,
  onClose,
  theme,
  onSetTheme,
  user,
  syncStatus,
  authBusy,
  onSignIn,
  onSignOut,
  onForceSync,
  onEraseAllLocalData,
  onDeleteAccountAndCloudData,
  onOpenFullPrivacyPage,
}: UtilityModalsProps) {
  if (!activeModal) return null;

  const backHandler = previousModal ? onBack : null;

  if (activeModal === 'help') {
    return (
      <HelpModal
        onClose={onClose}
        onNavigateModal={onNavigateModal}
        user={user}
        syncStatus={syncStatus}
        authBusy={authBusy}
        onSignIn={onSignIn}
        onForceSync={onForceSync}
        onSignOut={onSignOut}
      />
    );
  }

  if (activeModal === 'account') {
    return (
      <AccountModal
        onClose={onClose}
        onNavigateModal={onNavigateModal}
        user={user}
        syncStatus={syncStatus}
        authBusy={authBusy}
        onSignIn={onSignIn}
        onForceSync={onForceSync}
        onSignOut={onSignOut}
      />
    );
  }

  if (activeModal === 'settings') {
    return (
      <SettingsModal
        onClose={onClose}
        onNavigateModal={onNavigateModal}
        theme={theme}
        onSetTheme={onSetTheme}
        user={user}
        syncStatus={syncStatus}
        authBusy={authBusy}
        onSignIn={onSignIn}
        onForceSync={onForceSync}
        onSignOut={onSignOut}
      />
    );
  }

  if (activeModal === 'privacy') {
    return (
      <ModalShell
        title="Privacy & Terms"
        labelledBy="privacy-modal-title"
        onClose={onClose}
        onBack={backHandler}
        maxWidthClass="max-w-2xl"
      >
        <PrivacyTermsContent
          mode="modal"
          user={user}
          syncStatus={syncStatus}
          authBusy={authBusy}
          onSignIn={onSignIn}
          onSignOut={onSignOut}
          onOpenEraseDeviceModal={() => onNavigateModal('erase', true)}
          onDeleteAccountAndCloudData={async () => {
            await onDeleteAccountAndCloudData();
            onClose();
          }}
          onOpenFullPage={() => {
            onClose();
            onOpenFullPrivacyPage();
          }}
        />
      </ModalShell>
    );
  }

  if (activeModal === 'about') {
    return <AboutModal onClose={onClose} onBack={backHandler} />;
  }

  return (
    <EraseDataModal
      user={user}
      onClose={onClose}
      onBack={backHandler}
      onEraseAllLocalData={onEraseAllLocalData}
    />
  );
}

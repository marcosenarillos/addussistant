import { useCallback, useEffect, useRef, useState } from 'react';
import type { Dispatch, MutableRefObject, RefObject, SetStateAction } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { findProgramByCode } from '../lib/curriculumCatalog';
import {
  auth,
  deleteCloudUserAndData,
  loadCloudRoadmap,
  loadCloudSuite,
  saveCloudRoadmap,
  saveCloudSuite,
  signInWithGoogle,
  signOutUser,
} from '../lib/firebase';
import {
  buildRoadmapFromProgram,
  createBlankRoadmap,
  hasAnyEnteredGrades,
  reconcileRoadmapWithProgram,
} from '../lib/qpiEngine';
import { clearLocalRoadmap, saveLocalRoadmap } from '../lib/storage';
import { createInitialSuiteState } from '../lib/suiteEngine';
import { clearLocalSuite, saveLocalSuite } from '../lib/suiteStorage';
import type { CloudSyncStatus, ProgramTemplate, RoadmapState } from '../types/qpi';
import type { SuiteState } from '../types/suite';

const CLOUD_SYNC_DEBOUNCE_MS = 850;

function hasAnySuiteData(suite: SuiteState): boolean {
  return (
    suite.scheduleItems.length > 0 ||
    suite.attendanceCourses.length > 0 ||
    suite.deliverables.length > 0 ||
    suite.prerequisiteOverrides.length > 0
  );
}

function buildStarterRoadmap(catalog: ProgramTemplate[]): RoadmapState {
  const starter = findProgramByCode(catalog, 'BS-COMPSC') ?? catalog[0];
  return starter ? buildRoadmapFromProgram(starter) : createBlankRoadmap();
}

function useDebouncedCloudSave<T>(
  data: T,
  user: User | null,
  saveLocal: (value: T) => void,
  saveCloud: (uid: string, value: T) => Promise<void>,
  skipNextRef: MutableRefObject<boolean>,
  timerRef: MutableRefObject<number | null>,
  setSyncStatus: Dispatch<SetStateAction<CloudSyncStatus>>,
  errorLabel: string,
) {
  useEffect(() => {
    saveLocal(data);

    if (!user) return;
    if (skipNextRef.current) {
      skipNextRef.current = false;
      return;
    }

    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }

    setSyncStatus('syncing');
    timerRef.current = window.setTimeout(async () => {
      try {
        await saveCloud(user.uid, data);
        setSyncStatus('synced');
      } catch (error) {
        console.error(`${errorLabel}:`, error);
        setSyncStatus('error');
      }
    }, CLOUD_SYNC_DEBOUNCE_MS);

    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [data, user, saveLocal, saveCloud, skipNextRef, timerRef, setSyncStatus, errorLabel]);
}

interface UseWorkspaceSyncOptions {
  catalog: ProgramTemplate[];
  roadmap: RoadmapState;
  suite: SuiteState;
  roadmapRef: RefObject<RoadmapState>;
  suiteRef: RefObject<SuiteState>;
  setRoadmap: Dispatch<SetStateAction<RoadmapState>>;
  setSuite: Dispatch<SetStateAction<SuiteState>>;
  clearUndoHistory: () => void;
  showToast: (message: string, options?: { canUndo?: boolean; duration?: number }) => void;
}

export function useWorkspaceSync({
  catalog,
  roadmap,
  suite,
  roadmapRef,
  suiteRef,
  setRoadmap,
  setSuite,
  clearUndoHistory,
  showToast,
}: UseWorkspaceSyncOptions) {
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('local');
  const [conflictCloudRoadmap, setConflictCloudRoadmap] = useState<RoadmapState | null>(null);
  const [conflictCloudSuite, setConflictCloudSuite] = useState<SuiteState | null>(null);

  const cloudSyncTimerRef = useRef<number | null>(null);
  const suiteCloudSyncTimerRef = useRef<number | null>(null);
  const skipNextCloudSaveRef = useRef(false);
  const skipNextSuiteCloudSaveRef = useRef(false);

  const cancelPendingCloudTimers = useCallback(() => {
    if (cloudSyncTimerRef.current) {
      window.clearTimeout(cloudSyncTimerRef.current);
      cloudSyncTimerRef.current = null;
    }
    if (suiteCloudSyncTimerRef.current) {
      window.clearTimeout(suiteCloudSyncTimerRef.current);
      suiteCloudSyncTimerRef.current = null;
    }
  }, []);

  const resetLocalWorkspaceState = useCallback(() => {
    skipNextCloudSaveRef.current = true;
    skipNextSuiteCloudSaveRef.current = true;
    clearLocalRoadmap();
    clearLocalSuite();
    clearUndoHistory();
    setRoadmap(buildStarterRoadmap(catalog));
    setSuite(createInitialSuiteState());
  }, [catalog, clearUndoHistory, setRoadmap, setSuite]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setSyncStatus('local');
      }
    });
    return () => unsubscribe();
  }, []);

  useDebouncedCloudSave(
    roadmap,
    user,
    saveLocalRoadmap,
    saveCloudRoadmap,
    skipNextCloudSaveRef,
    cloudSyncTimerRef,
    setSyncStatus,
    'Cloud save error',
  );

  useDebouncedCloudSave(
    suite,
    user,
    saveLocalSuite,
    saveCloudSuite,
    skipNextSuiteCloudSaveRef,
    suiteCloudSyncTimerRef,
    setSyncStatus,
    'Suite cloud save error',
  );

  const authBusyRef = useRef(false);

  const handleSignIn = useCallback(async () => {
    if (authBusyRef.current) return;
    authBusyRef.current = true;
    setAuthBusy(true);
    try {
      let signedInUser: User;
      try {
        signedInUser = await signInWithGoogle();
      } catch (error) {
        const code = (error as { code?: string })?.code ?? '';
        console.error('Google Sign-In failed:', code || error, error);
        setSyncStatus('error');

        if (code === 'auth/unauthorized-domain') {
          const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
          showToast(
            `Google Sign-In is not enabled for "${host}". Add it under Firebase Console → Authentication → Authorized domains.`,
            { duration: 9000 },
          );
        } else if (code === 'auth/popup-blocked') {
          showToast('Popup was blocked by your browser. Allow popups for this site and try again.', {
            duration: 7000,
          });
        } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          showToast('Google Sign-In popup closed before completing.');
        } else if (code === 'auth/operation-not-allowed') {
          showToast('Google Sign-In provider is not enabled in Firebase Authentication.', {
            duration: 7000,
          });
        } else {
          showToast(
            code ? `Google Sign-In failed (${code}).` : 'Google Sign-In was cancelled or failed.',
          );
        }
        return;
      }

      setSyncStatus('syncing');
      const [cloudData, cloudSuiteData] = await Promise.all([
        loadCloudRoadmap(signedInUser.uid),
        loadCloudSuite(signedInUser.uid),
      ]);
      const localData = roadmapRef.current;
      const localSuite = suiteRef.current;

      const syncSuiteSilently = async () => {
        if (!cloudSuiteData) {
          await saveCloudSuite(signedInUser.uid, localSuite);
        } else if (!hasAnySuiteData(localSuite)) {
          skipNextSuiteCloudSaveRef.current = true;
          setSuite(cloudSuiteData);
        }
      };

      if (!cloudData) {
        await Promise.all([
          saveCloudRoadmap(signedInUser.uid, localData),
          cloudSuiteData ? Promise.resolve() : saveCloudSuite(signedInUser.uid, localSuite),
        ]);
        if (cloudSuiteData && !hasAnySuiteData(localSuite)) {
          skipNextSuiteCloudSaveRef.current = true;
          setSuite(cloudSuiteData);
        }
        setSyncStatus('synced');
        showToast('Signed in and backed up your AdDUssistant workspace to Google Cloud.');
      } else {
        const reconciledCloud = reconcileRoadmapWithProgram(
          cloudData,
          findProgramByCode(catalog, cloudData.programCode),
        );
        const cloudWasUpgraded = reconciledCloud !== cloudData;
        const localHasGrades = hasAnyEnteredGrades(localData);
        const cloudSerialized = JSON.stringify(reconciledCloud.semesters);
        const localSerialized = JSON.stringify(localData.semesters);

        if (
          cloudSerialized === localSerialized &&
          reconciledCloud.programCode === localData.programCode
        ) {
          await syncSuiteSilently();
          setSyncStatus('synced');
          showToast('Signed in. Your workspace is in sync.');
        } else if (!localHasGrades) {
          if (!cloudWasUpgraded) {
            skipNextCloudSaveRef.current = true;
          }
          setRoadmap(reconciledCloud);
          await syncSuiteSilently();
          setSyncStatus('synced');
          showToast(`Loaded your saved ${reconciledCloud.programCode} workspace from Google Cloud.`);
        } else {
          setConflictCloudRoadmap(reconciledCloud);
          setConflictCloudSuite(cloudSuiteData);
        }
      }
    } catch (error) {
      console.error('Cloud workspace sync failed after sign-in:', error);
      setSyncStatus('error');
      showToast('Signed in, but could not load your Google Cloud save right now.');
    } finally {
      authBusyRef.current = false;
      setAuthBusy(false);
    }
  }, [catalog, roadmapRef, suiteRef, setRoadmap, setSuite, showToast]);

  const handleSignOut = useCallback(async () => {
    await signOutUser();
    setSyncStatus('local');
    showToast('Signed out. Changes continue saving locally on this browser.');
  }, [showToast]);

  const handleForceSync = useCallback(async () => {
    if (!user) return;
    setSyncStatus('syncing');
    try {
      await Promise.all([
        saveCloudRoadmap(user.uid, roadmap),
        saveCloudSuite(user.uid, suite),
      ]);
      setSyncStatus('synced');
      showToast('Saved latest roadmap and suite tools to Google Cloud.');
    } catch (error) {
      console.error(error);
      setSyncStatus('error');
      showToast('Unable to sync right now.');
    }
  }, [user, roadmap, suite, showToast]);

  const resolveConflictUseCloud = useCallback(() => {
    if (conflictCloudRoadmap) {
      const reconciledCloud = reconcileRoadmapWithProgram(
        conflictCloudRoadmap,
        findProgramByCode(catalog, conflictCloudRoadmap.programCode),
      );
      if (reconciledCloud === conflictCloudRoadmap) {
        skipNextCloudSaveRef.current = true;
      }
      setRoadmap(reconciledCloud);
      if (conflictCloudSuite) {
        skipNextSuiteCloudSaveRef.current = true;
        setSuite(conflictCloudSuite);
      }
      setSyncStatus('synced');
      showToast('Loaded your Google Cloud workspace.');
    }
    setConflictCloudRoadmap(null);
    setConflictCloudSuite(null);
  }, [catalog, conflictCloudRoadmap, conflictCloudSuite, setRoadmap, setSuite, showToast]);

  const resolveConflictKeepLocal = useCallback(async () => {
    setConflictCloudRoadmap(null);
    setConflictCloudSuite(null);
    if (user) {
      setSyncStatus('syncing');
      await Promise.all([
        saveCloudRoadmap(user.uid, roadmap),
        saveCloudSuite(user.uid, suite),
      ]);
      setSyncStatus('synced');
      showToast('Uploaded local workspace to Google Cloud.');
    }
  }, [user, roadmap, suite, showToast]);

  const dismissConflict = useCallback(() => {
    setConflictCloudRoadmap(null);
    setConflictCloudSuite(null);
  }, []);

  const handleEraseAllLocalData = useCallback(async () => {
    cancelPendingCloudTimers();
    if (user) {
      await signOutUser();
      setSyncStatus('local');
    }
    resetLocalWorkspaceState();
    showToast('Erased all local AdDUssistant information on this device.');
  }, [cancelPendingCloudTimers, resetLocalWorkspaceState, showToast, user]);

  const handleDeleteAccountAndCloudData = useCallback(async () => {
    cancelPendingCloudTimers();
    await deleteCloudUserAndData();
    resetLocalWorkspaceState();
    setSyncStatus('local');
    showToast('Deleted your AdDUssistant account and all cloud and local data.');
  }, [cancelPendingCloudTimers, resetLocalWorkspaceState, showToast]);

  return {
    user,
    authBusy,
    syncStatus,
    conflictCloudRoadmap,
    handleSignIn,
    handleSignOut,
    handleForceSync,
    resolveConflictUseCloud,
    resolveConflictKeepLocal,
    dismissConflict,
    handleEraseAllLocalData,
    handleDeleteAccountAndCloudData,
  };
}

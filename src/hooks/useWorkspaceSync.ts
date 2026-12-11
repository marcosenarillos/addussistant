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
  subscribeCloudRoadmap,
  subscribeCloudSuite,
} from '../lib/firebase';
import {
  buildRoadmapFromProgram,
  createBlankRoadmap,
  EPOCH_ISO,
  hasAnyEnteredGrades,
  reconcileRoadmapWithProgram,
  serializeRoadmapContent,
} from '../lib/qpiEngine';
import {
  clearLocalRoadmap,
  clearSyncMeta,
  loadSyncMeta,
  saveLocalRoadmap,
  saveSyncMeta,
} from '../lib/storage';
import { createInitialSuiteState, serializeSuiteContent } from '../lib/suiteEngine';
import { clearLocalSuite, saveLocalSuite } from '../lib/suiteStorage';
import type { CloudSyncStatus, ProgramTemplate, RoadmapState } from '../types/qpi';
import type { SuiteState } from '../types/suite';

const CLOUD_SYNC_DEBOUNCE_MS = 850;

type SyncOutcome = 'unchanged' | 'pushed' | 'pulled';

function parseTimestampMs(iso: string | undefined): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function updateSyncMeta(
  uid: string,
  patch: { roadmapHash?: string; suiteHash?: string },
): void {
  const existing = loadSyncMeta(uid);
  saveSyncMeta({
    uid,
    roadmapHash: patch.roadmapHash ?? existing?.roadmapHash ?? '',
    suiteHash: patch.suiteHash ?? existing?.suiteHash ?? '',
  });
}

function buildStarterRoadmap(catalog: ProgramTemplate[]): RoadmapState {
  const starter = findProgramByCode(catalog, 'BS-COMPSC') ?? catalog[0];
  return starter
    ? buildRoadmapFromProgram(starter, undefined, EPOCH_ISO)
    : createBlankRoadmap(EPOCH_ISO);
}

function useDebouncedCloudSave<T>(
  data: T,
  user: User | null,
  saveLocal: (value: T) => void,
  saveCloud: (uid: string, value: T) => Promise<void>,
  onCloudSaved: (uid: string, value: T) => void,
  skipNextRef: MutableRefObject<boolean>,
  timerRef: MutableRefObject<number | null>,
  setSyncStatus: Dispatch<SetStateAction<CloudSyncStatus>>,
  errorLabel: string,
) {
  const prevDataRef = useRef<T>(data);

  useEffect(() => {
    const dataChanged = prevDataRef.current !== data;
    prevDataRef.current = data;

    saveLocal(data);

    if (!dataChanged) return;
    if (!user) return;
    if (skipNextRef.current) {
      skipNextRef.current = false;
      return;
    }

    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }

    const uid = user.uid;
    setSyncStatus('syncing');
    timerRef.current = window.setTimeout(async () => {
      try {
        await saveCloud(uid, data);
        onCloudSaved(uid, data);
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
  }, [data, user, saveLocal, saveCloud, onCloudSaved, skipNextRef, timerRef, setSyncStatus, errorLabel]);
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
  const authBusyRef = useRef(false);
  const syncInFlightRef = useRef(false);
  const conflictActiveRef = useRef(false);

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

  const handleRoadmapCloudSaved = useCallback((uid: string, savedRoadmap: RoadmapState) => {
    updateSyncMeta(uid, { roadmapHash: serializeRoadmapContent(savedRoadmap) });
  }, []);

  const handleSuiteCloudSaved = useCallback((uid: string, savedSuite: SuiteState) => {
    updateSyncMeta(uid, { suiteHash: serializeSuiteContent(savedSuite) });
  }, []);

  const resetLocalWorkspaceState = useCallback(() => {
    skipNextCloudSaveRef.current = true;
    skipNextSuiteCloudSaveRef.current = true;
    clearLocalRoadmap();
    clearLocalSuite();
    clearSyncMeta();
    clearUndoHistory();
    setRoadmap(buildStarterRoadmap(catalog));
    setSuite(createInitialSuiteState());
  }, [catalog, clearUndoHistory, setRoadmap, setSuite]);

  const syncAllWithCloud = useCallback(
    async (targetUser: User, { silent }: { silent: boolean }) => {
      if (syncInFlightRef.current || conflictActiveRef.current) return;
      syncInFlightRef.current = true;
      cancelPendingCloudTimers();
      setSyncStatus('syncing');

      const uid = targetUser.uid;
      try {
        const [rawCloudRoadmap, rawCloudSuite] = await Promise.all([
          loadCloudRoadmap(uid),
          loadCloudSuite(uid),
        ]);

        if (auth.currentUser?.uid !== uid || conflictActiveRef.current) {
          return;
        }

        const localRoadmap = roadmapRef.current;
        const localSuite = suiteRef.current;
        const localRoadmapHash = serializeRoadmapContent(localRoadmap);
        const localSuiteHash = serializeSuiteContent(localSuite);
        const syncMeta = loadSyncMeta(uid);

        const isRoadmapDirty = !syncMeta || syncMeta.roadmapHash !== localRoadmapHash;
        const isSuiteDirty = !syncMeta || syncMeta.suiteHash !== localSuiteHash;

        let roadmapOutcome: SyncOutcome = 'unchanged';
        let suiteOutcome: SyncOutcome = 'unchanged';
        let finalRoadmapHash = localRoadmapHash;
        let finalSuiteHash = localSuiteHash;
        const writeTasks: Promise<void>[] = [];

        // Reconcile Roadmap independently by dirty state & most recent timestamp
        if (!rawCloudRoadmap) {
          writeTasks.push(saveCloudRoadmap(uid, localRoadmap));
          roadmapOutcome = 'pushed';
        } else {
          const reconciledCloud = reconcileRoadmapWithProgram(
            rawCloudRoadmap,
            findProgramByCode(catalog, rawCloudRoadmap.programCode),
          );
          const cloudWasUpgraded = reconciledCloud !== rawCloudRoadmap;
          const cloudRoadmapHash = serializeRoadmapContent(reconciledCloud);

          if (cloudRoadmapHash === localRoadmapHash) {
            finalRoadmapHash = cloudRoadmapHash;
            if (cloudWasUpgraded) {
              writeTasks.push(saveCloudRoadmap(uid, reconciledCloud));
            }
          } else if (
            !isRoadmapDirty ||
            parseTimestampMs(reconciledCloud.updatedAt) >= parseTimestampMs(localRoadmap.updatedAt)
          ) {
            skipNextCloudSaveRef.current = true;
            setRoadmap(reconciledCloud);
            finalRoadmapHash = cloudRoadmapHash;
            roadmapOutcome = 'pulled';
            if (cloudWasUpgraded) {
              writeTasks.push(saveCloudRoadmap(uid, reconciledCloud));
            }
          } else {
            writeTasks.push(saveCloudRoadmap(uid, localRoadmap));
            finalRoadmapHash = localRoadmapHash;
            roadmapOutcome = 'pushed';
          }
        }

        // Reconcile Suite (schedule, cuts, backlogs, prereq overrides) independently
        if (!rawCloudSuite) {
          writeTasks.push(saveCloudSuite(uid, localSuite));
          suiteOutcome = 'pushed';
        } else {
          const cloudSuiteHash = serializeSuiteContent(rawCloudSuite);

          if (cloudSuiteHash === localSuiteHash) {
            finalSuiteHash = cloudSuiteHash;
          } else if (
            !isSuiteDirty ||
            parseTimestampMs(rawCloudSuite.updatedAt) >= parseTimestampMs(localSuite.updatedAt)
          ) {
            skipNextSuiteCloudSaveRef.current = true;
            setSuite(rawCloudSuite);
            finalSuiteHash = cloudSuiteHash;
            suiteOutcome = 'pulled';
          } else {
            writeTasks.push(saveCloudSuite(uid, localSuite));
            finalSuiteHash = localSuiteHash;
            suiteOutcome = 'pushed';
          }
        }

        if (writeTasks.length > 0) {
          await Promise.all(writeTasks);
        }

        saveSyncMeta({
          uid,
          roadmapHash: finalRoadmapHash,
          suiteHash: finalSuiteHash,
        });
        setSyncStatus('synced');

        if (!silent) {
          const didPush = roadmapOutcome === 'pushed' || suiteOutcome === 'pushed';
          const didPull = roadmapOutcome === 'pulled' || suiteOutcome === 'pulled';
          if (didPush && didPull) {
            showToast('Synced latest roadmap and suite changes across your devices.');
          } else if (didPull) {
            showToast('Synced latest changes from Google Cloud.');
          } else if (didPush) {
            showToast('Uploaded latest changes to Google Cloud.');
          } else {
            showToast('Everything is already up to date across your devices.');
          }
        }
      } catch (error) {
        console.error('Cross-device sync error:', error);
        setSyncStatus('error');
        if (!silent) {
          showToast('Unable to sync right now.');
        }
      } finally {
        syncInFlightRef.current = false;
      }
    },
    [cancelPendingCloudTimers, catalog, roadmapRef, setRoadmap, setSuite, showToast, suiteRef],
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setSyncStatus('local');
        return;
      }
      if (!authBusyRef.current && !conflictActiveRef.current) {
        void syncAllWithCloud(nextUser, { silent: true });
      }
    });
    return () => unsubscribe();
  }, [syncAllWithCloud]);

  // Live cross-device listener when another signed-in device saves newer changes
  const activeUid = user?.uid ?? null;
  useEffect(() => {
    if (!activeUid) return;

    const unsubscribeRoadmap = subscribeCloudRoadmap(activeUid, (cloudData) => {
      if (
        !cloudData ||
        auth.currentUser?.uid !== activeUid ||
        syncInFlightRef.current ||
        authBusyRef.current ||
        conflictActiveRef.current
      ) {
        return;
      }

      const reconciledCloud = reconcileRoadmapWithProgram(
        cloudData,
        findProgramByCode(catalog, cloudData.programCode),
      );
      const cloudHash = serializeRoadmapContent(reconciledCloud);
      const localRoadmap = roadmapRef.current;
      const localHash = serializeRoadmapContent(localRoadmap);

      if (cloudHash === localHash) {
        updateSyncMeta(activeUid, { roadmapHash: cloudHash });
        setSyncStatus('synced');
        return;
      }

      const syncMeta = loadSyncMeta(activeUid);
      const isDirty = !syncMeta || syncMeta.roadmapHash !== localHash;
      const cloudTs = parseTimestampMs(reconciledCloud.updatedAt);
      const localTs = parseTimestampMs(localRoadmap.updatedAt);

      if (!isDirty || cloudTs >= localTs) {
        if (cloudSyncTimerRef.current) {
          window.clearTimeout(cloudSyncTimerRef.current);
          cloudSyncTimerRef.current = null;
        }
        skipNextCloudSaveRef.current = true;
        updateSyncMeta(activeUid, { roadmapHash: cloudHash });
        setRoadmap(reconciledCloud);
        setSyncStatus('synced');
      }
    });

    const unsubscribeSuite = subscribeCloudSuite(activeUid, (cloudSuiteData) => {
      if (
        !cloudSuiteData ||
        auth.currentUser?.uid !== activeUid ||
        syncInFlightRef.current ||
        authBusyRef.current ||
        conflictActiveRef.current
      ) {
        return;
      }

      const cloudHash = serializeSuiteContent(cloudSuiteData);
      const localSuite = suiteRef.current;
      const localHash = serializeSuiteContent(localSuite);

      if (cloudHash === localHash) {
        updateSyncMeta(activeUid, { suiteHash: cloudHash });
        setSyncStatus('synced');
        return;
      }

      const syncMeta = loadSyncMeta(activeUid);
      const isDirty = !syncMeta || syncMeta.suiteHash !== localHash;
      const cloudTs = parseTimestampMs(cloudSuiteData.updatedAt);
      const localTs = parseTimestampMs(localSuite.updatedAt);

      if (!isDirty || cloudTs >= localTs) {
        if (suiteCloudSyncTimerRef.current) {
          window.clearTimeout(suiteCloudSyncTimerRef.current);
          suiteCloudSyncTimerRef.current = null;
        }
        skipNextSuiteCloudSaveRef.current = true;
        updateSyncMeta(activeUid, { suiteHash: cloudHash });
        setSuite(cloudSuiteData);
        setSyncStatus('synced');
      }
    });

    return () => {
      unsubscribeRoadmap();
      unsubscribeSuite();
    };
  }, [activeUid, catalog, roadmapRef, suiteRef, setRoadmap, setSuite]);

  useDebouncedCloudSave(
    roadmap,
    user,
    saveLocalRoadmap,
    saveCloudRoadmap,
    handleRoadmapCloudSaved,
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
    handleSuiteCloudSaved,
    skipNextSuiteCloudSaveRef,
    suiteCloudSyncTimerRef,
    setSyncStatus,
    'Suite cloud save error',
  );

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

      const uid = signedInUser.uid;
      cancelPendingCloudTimers();
      setSyncStatus('syncing');

      const [cloudData, cloudSuiteData] = await Promise.all([
        loadCloudRoadmap(uid),
        loadCloudSuite(uid),
      ]);
      const localData = roadmapRef.current;
      const localSuite = suiteRef.current;
      const localRoadmapHash = serializeRoadmapContent(localData);
      const localSuiteHash = serializeSuiteContent(localSuite);

      const syncSuiteByTimestamp = async (): Promise<string> => {
        if (!cloudSuiteData) {
          await saveCloudSuite(uid, localSuite);
          return localSuiteHash;
        }
        const cloudSuiteHash = serializeSuiteContent(cloudSuiteData);
        if (cloudSuiteHash === localSuiteHash) {
          return cloudSuiteHash;
        }
        const syncMeta = loadSyncMeta(uid);
        const isSuiteDirty = !syncMeta || syncMeta.suiteHash !== localSuiteHash;
        if (
          !isSuiteDirty ||
          parseTimestampMs(cloudSuiteData.updatedAt) >= parseTimestampMs(localSuite.updatedAt)
        ) {
          skipNextSuiteCloudSaveRef.current = true;
          setSuite(cloudSuiteData);
          return cloudSuiteHash;
        }
        await saveCloudSuite(uid, localSuite);
        return localSuiteHash;
      };

      if (!cloudData) {
        const finalSuiteHash = await (async () => {
          await saveCloudRoadmap(uid, localData);
          return syncSuiteByTimestamp();
        })();
        saveSyncMeta({
          uid,
          roadmapHash: localRoadmapHash,
          suiteHash: finalSuiteHash,
        });
        setSyncStatus('synced');
        showToast('Signed in and backed up your AdDUssistant workspace to Google Cloud.');
      } else {
        const reconciledCloud = reconcileRoadmapWithProgram(
          cloudData,
          findProgramByCode(catalog, cloudData.programCode),
        );
        const cloudWasUpgraded = reconciledCloud !== cloudData;
        const cloudRoadmapHash = serializeRoadmapContent(reconciledCloud);
        const localHasGrades = hasAnyEnteredGrades(localData);

        if (cloudRoadmapHash === localRoadmapHash) {
          if (cloudWasUpgraded) {
            await saveCloudRoadmap(uid, reconciledCloud);
          }
          const finalSuiteHash = await syncSuiteByTimestamp();
          saveSyncMeta({
            uid,
            roadmapHash: cloudRoadmapHash,
            suiteHash: finalSuiteHash,
          });
          setSyncStatus('synced');
          showToast('Signed in. Your workspace is in sync.');
        } else if (!localHasGrades) {
          skipNextCloudSaveRef.current = true;
          setRoadmap(reconciledCloud);
          if (cloudWasUpgraded) {
            await saveCloudRoadmap(uid, reconciledCloud);
          }
          const finalSuiteHash = await syncSuiteByTimestamp();
          saveSyncMeta({
            uid,
            roadmapHash: cloudRoadmapHash,
            suiteHash: finalSuiteHash,
          });
          setSyncStatus('synced');
          showToast(`Loaded your saved ${reconciledCloud.programCode} workspace from Google Cloud.`);
        } else {
          conflictActiveRef.current = true;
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
  }, [cancelPendingCloudTimers, catalog, roadmapRef, suiteRef, setRoadmap, setSuite, showToast]);

  const handleSignOut = useCallback(async () => {
    cancelPendingCloudTimers();
    conflictActiveRef.current = false;
    setConflictCloudRoadmap(null);
    setConflictCloudSuite(null);
    await signOutUser();
    setSyncStatus('local');
    showToast('Signed out. Changes continue saving locally on this browser.');
  }, [cancelPendingCloudTimers, showToast]);

  const handleForceSync = useCallback(async () => {
    if (!user) return;
    await syncAllWithCloud(user, { silent: false });
  }, [user, syncAllWithCloud]);

  const resolveConflictUseCloud = useCallback(async () => {
    conflictActiveRef.current = false;
    const targetRoadmap = conflictCloudRoadmap;
    const targetSuite = conflictCloudSuite;
    setConflictCloudRoadmap(null);
    setConflictCloudSuite(null);

    if (targetRoadmap) {
      cancelPendingCloudTimers();
      const reconciledCloud = reconcileRoadmapWithProgram(
        targetRoadmap,
        findProgramByCode(catalog, targetRoadmap.programCode),
      );
      const cloudWasUpgraded = reconciledCloud !== targetRoadmap;

      skipNextCloudSaveRef.current = true;
      setRoadmap(reconciledCloud);
      if (targetSuite) {
        skipNextSuiteCloudSaveRef.current = true;
        setSuite(targetSuite);
      }

      const activeUser = user ?? auth.currentUser;
      if (activeUser) {
        if (cloudWasUpgraded) {
          await saveCloudRoadmap(activeUser.uid, reconciledCloud);
        }
        saveSyncMeta({
          uid: activeUser.uid,
          roadmapHash: serializeRoadmapContent(reconciledCloud),
          suiteHash: serializeSuiteContent(targetSuite ?? suiteRef.current),
        });
      }

      setSyncStatus('synced');
      showToast('Loaded your Google Cloud workspace.');
    }
  }, [
    cancelPendingCloudTimers,
    catalog,
    conflictCloudRoadmap,
    conflictCloudSuite,
    setRoadmap,
    setSuite,
    showToast,
    suiteRef,
    user,
  ]);

  const resolveConflictKeepLocal = useCallback(async () => {
    conflictActiveRef.current = false;
    setConflictCloudRoadmap(null);
    setConflictCloudSuite(null);
    const activeUser = user ?? auth.currentUser;
    if (activeUser) {
      cancelPendingCloudTimers();
      setSyncStatus('syncing');
      const currentRoadmap = roadmapRef.current;
      const currentSuite = suiteRef.current;
      try {
        await Promise.all([
          saveCloudRoadmap(activeUser.uid, currentRoadmap),
          saveCloudSuite(activeUser.uid, currentSuite),
        ]);
        saveSyncMeta({
          uid: activeUser.uid,
          roadmapHash: serializeRoadmapContent(currentRoadmap),
          suiteHash: serializeSuiteContent(currentSuite),
        });
        setSyncStatus('synced');
        showToast('Uploaded local workspace to Google Cloud.');
      } catch (error) {
        console.error('Failed to keep local workspace during conflict resolution:', error);
        setSyncStatus('error');
        showToast('Unable to upload local changes right now.');
      }
    }
  }, [cancelPendingCloudTimers, roadmapRef, showToast, suiteRef, user]);

  const dismissConflict = useCallback(() => {
    conflictActiveRef.current = false;
    setConflictCloudRoadmap(null);
    setConflictCloudSuite(null);
  }, []);

  const handleEraseAllLocalData = useCallback(async () => {
    cancelPendingCloudTimers();
    conflictActiveRef.current = false;
    setConflictCloudRoadmap(null);
    setConflictCloudSuite(null);
    if (user) {
      await signOutUser();
      setSyncStatus('local');
    }
    resetLocalWorkspaceState();
    showToast('Erased all local AdDUssistant information on this device.');
  }, [cancelPendingCloudTimers, resetLocalWorkspaceState, showToast, user]);

  const handleDeleteAccountAndCloudData = useCallback(async () => {
    cancelPendingCloudTimers();
    conflictActiveRef.current = false;
    setConflictCloudRoadmap(null);
    setConflictCloudSuite(null);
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

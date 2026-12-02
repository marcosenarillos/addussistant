import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ChevronsDownUp,
  ChevronsUpDown,
  Eraser,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  ProgramSwitchModal,
  ShareSnapshotModal,
  SyncConflictModal,
} from './components/ActionModals';
import { CampusHubView } from './components/CampusHubView';
import { CurriculumBrowserView } from './components/CurriculumBrowserView';
import { CutTrackerView } from './components/CutTrackerView';
import { DeliverablesView } from './components/DeliverablesView';
import { FlowchartView } from './components/FlowchartView';
import { GuideView } from './components/GuideView';
import { HonorsCalculatorView } from './components/HonorsCalculatorView';
import { HonorsRail } from './components/HonorsRail';
import { PrivacyTermsView } from './components/PrivacyTermsView';
import { ProgramDropdown } from './components/ProgramDropdown';
import { ScheduleBuilderView } from './components/ScheduleBuilderView';
import { SemesterLedger } from './components/SemesterLedger';
import { Sidebar } from './components/Sidebar';
import { TopBar, type UtilityModalType } from './components/TopBar';
import { UtilityModals } from './components/UtilityModals';
import { useTheme } from './hooks/useTheme';
import {
  fetchLiveAdduCatalog,
  fetchProgramPrerequisites,
  findProgramByCode,
  getBundledCatalog,
} from './lib/curriculumCatalog';
import {
  auth,
  deleteCloudUserAndData,
  loadCloudRoadmap,
  loadCloudSuite,
  saveCloudRoadmap,
  saveCloudSuite,
  signInWithGoogle,
  signOutUser,
} from './lib/firebase';
import {
  buildRoadmapFromProgram,
  calculateRoadmapSummary,
  collectGradesByCourseCode,
  createBlankRoadmap,
  createClientId,
  formatQpi,
  formatSemesterTitle,
  hasAnyEnteredGrades,
  sortSemestersChronologically,
} from './lib/qpiEngine';
import {
  clearLocalRoadmap,
  decodeSnapshotFromHash,
  encodeSnapshotUrl,
  loadLocalRoadmap,
  saveLocalRoadmap,
  validateAndSanitizeRoadmap,
} from './lib/storage';
import { createInitialSuiteState, normalizeCourseCode } from './lib/suiteEngine';
import { clearLocalSuite, loadLocalSuite, saveLocalSuite } from './lib/suiteStorage';
import type {
  AdduGrade,
  CloudSyncStatus,
  ProgramTemplate,
  RoadmapState,
  TermCode,
  WorkspaceView,
} from './types/qpi';
import type {
  AttendanceCourse,
  DeliverableItem,
  ScheduleItem,
  SuiteState,
} from './types/suite';

function hasAnySuiteData(suite: SuiteState): boolean {
  return (
    suite.scheduleItems.length > 0 ||
    suite.attendanceCourses.length > 0 ||
    suite.deliverables.length > 0 ||
    suite.prerequisiteOverrides.length > 0
  );
}

function createInitialRoadmap(catalog: ProgramTemplate[]): RoadmapState {
  const local = loadLocalRoadmap();
  if (local) return local;
  const starter = findProgramByCode(catalog, 'BS-COMPSC') ?? catalog[0];
  return starter ? buildRoadmapFromProgram(starter) : createBlankRoadmap();
}

export default function App() {
  const [catalog, setCatalog] = useState<ProgramTemplate[]>(() => getBundledCatalog());
  const [roadmap, setRoadmap] = useState<RoadmapState>(() =>
    createInitialRoadmap(getBundledCatalog()),
  );
  const [snapshotPreview, setSnapshotPreview] = useState<RoadmapState | null>(() =>
    typeof window !== 'undefined' ? decodeSnapshotFromHash(window.location.hash) : null,
  );

  const { theme, setTheme } = useTheme();
  const [activeView, setActiveView] = useState<WorkspaceView>('planner');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [activeUtilityModal, setActiveUtilityModal] = useState<UtilityModalType>(null);
  const [previousUtilityModal, setPreviousUtilityModal] = useState<UtilityModalType>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('local');
  const [refreshingCatalog, setRefreshingCatalog] = useState(false);

  const [suite, setSuite] = useState<SuiteState>(() => loadLocalSuite());
  const [syncingPrerequisites, setSyncingPrerequisites] = useState(false);

  const [pendingProgramSwitch, setPendingProgramSwitch] = useState<ProgramTemplate | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [conflictCloudRoadmap, setConflictCloudRoadmap] = useState<RoadmapState | null>(null);
  const [conflictCloudSuite, setConflictCloudSuite] = useState<SuiteState | null>(null);

  const [addingTerm, setAddingTerm] = useState(false);
  const [newTermYear, setNewTermYear] = useState<number>(1);
  const [newTermCode, setNewTermCode] = useState<TermCode>('1');
  const [toast, setToast] = useState<{ message: string; canUndo?: boolean } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cloudSyncTimerRef = useRef<number | null>(null);
  const suiteCloudSyncTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const skipNextCloudSaveRef = useRef(false);
  const skipNextSuiteCloudSaveRef = useRef(false);
  const roadmapRef = useRef(roadmap);
  roadmapRef.current = roadmap;
  const suiteRef = useRef(suite);
  suiteRef.current = suite;
  const undoStackRef = useRef<
    (
      | { kind: 'roadmap'; snapshot: RoadmapState; description: string }
      | { kind: 'suite'; snapshot: SuiteState; description: string }
    )[]
  >([]);

  const showToast = useCallback(
    (message: string, options?: { canUndo?: boolean; duration?: number }) => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ message, canUndo: options?.canUndo });
      const duration = options?.duration ?? 3200;
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, duration);
    },
    [],
  );

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  // Listen to URL hash changes for shared snapshots
  useEffect(() => {
    function handleHashChange() {
      setSnapshotPreview(decodeSnapshotFromHash(window.location.hash));
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setSyncStatus('local');
      }
    });
    return () => unsubscribe();
  }, []);

  // Save localStorage on every roadmap update + debounced cloud sync if signed in
  useEffect(() => {
    saveLocalRoadmap(roadmap);

    if (!user) return;
    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return;
    }

    if (cloudSyncTimerRef.current) {
      window.clearTimeout(cloudSyncTimerRef.current);
    }

    setSyncStatus('syncing');
    cloudSyncTimerRef.current = window.setTimeout(async () => {
      try {
        await saveCloudRoadmap(user.uid, roadmap);
        setSyncStatus('synced');
      } catch (error) {
        console.error('Cloud save error:', error);
        setSyncStatus('error');
      }
    }, 850);

    return () => {
      if (cloudSyncTimerRef.current) {
        window.clearTimeout(cloudSyncTimerRef.current);
      }
    };
  }, [roadmap, user]);

  // Save localStorage on every suite update + debounced cloud sync if signed in
  useEffect(() => {
    saveLocalSuite(suite);

    if (!user) return;
    if (skipNextSuiteCloudSaveRef.current) {
      skipNextSuiteCloudSaveRef.current = false;
      return;
    }

    if (suiteCloudSyncTimerRef.current) {
      window.clearTimeout(suiteCloudSyncTimerRef.current);
    }

    setSyncStatus('syncing');
    suiteCloudSyncTimerRef.current = window.setTimeout(async () => {
      try {
        await saveCloudSuite(user.uid, suite);
        setSyncStatus('synced');
      } catch (error) {
        console.error('Suite cloud save error:', error);
        setSyncStatus('error');
      }
    }, 850);

    return () => {
      if (suiteCloudSyncTimerRef.current) {
        window.clearTimeout(suiteCloudSyncTimerRef.current);
      }
    };
  }, [suite, user]);

  const activeRoadmap = snapshotPreview ?? roadmap;
  const summary = useMemo(() => calculateRoadmapSummary(activeRoadmap), [activeRoadmap]);
  const activeProgramTemplate = useMemo(
    () => findProgramByCode(catalog, activeRoadmap.programCode),
    [catalog, activeRoadmap.programCode],
  );

  // Google Sign-In & Cloud Reconciliation
  const handleSignIn = async () => {
    setAuthBusy(true);
    try {
      const signedInUser = await signInWithGoogle();
      setSyncStatus('syncing');
      const [cloudData, cloudSuiteData] = await Promise.all([
        loadCloudRoadmap(signedInUser.uid),
        loadCloudSuite(signedInUser.uid),
      ]);
      const localData = roadmapRef.current;
      const localSuite = suiteRef.current;

      // Reconcile suite doc when no roadmap conflict forces modal choice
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
        const localHasGrades = hasAnyEnteredGrades(localData);
        const cloudSerialized = JSON.stringify(cloudData.semesters);
        const localSerialized = JSON.stringify(localData.semesters);

        if (cloudSerialized === localSerialized && cloudData.programCode === localData.programCode) {
          await syncSuiteSilently();
          setSyncStatus('synced');
          showToast('Signed in. Your workspace is in sync.');
        } else if (!localHasGrades) {
          skipNextCloudSaveRef.current = true;
          setRoadmap(cloudData);
          await syncSuiteSilently();
          setSyncStatus('synced');
          showToast(`Loaded your saved ${cloudData.programCode} workspace from Google Cloud.`);
        } else {
          setConflictCloudRoadmap(cloudData);
          setConflictCloudSuite(cloudSuiteData);
        }
      }
    } catch (error) {
      console.error('Sign in failed:', error);
      setSyncStatus('error');
      showToast('Google Sign-In was cancelled or failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setSyncStatus('local');
    showToast('Signed out. Changes continue saving locally on this browser.');
  };

  const handleForceSync = async () => {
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
  };

  // Program selection & switching
  const applyProgramSelection = (program: ProgramTemplate, preserveGrades: boolean) => {
    undoStackRef.current = [
      ...undoStackRef.current.slice(-29),
      { kind: 'roadmap', snapshot: roadmapRef.current, description: `Switch to ${program.code}` },
    ];
    const preserved = preserveGrades ? collectGradesByCourseCode(roadmap) : undefined;
    const next = buildRoadmapFromProgram(program, preserved);
    setRoadmap(next);
    setActiveView('planner');
    showToast(`Loaded ${program.code} (${next.semesters.length} terms).`);
  };

  const handleSelectProgram = (program: ProgramTemplate) => {
    if (program.code === roadmap.programCode) return;
    if (hasAnyEnteredGrades(roadmap)) {
      setPendingProgramSwitch(program);
    } else {
      applyProgramSelection(program, false);
    }
  };

  const handleSelectCustom = () => {
    undoStackRef.current = [
      ...undoStackRef.current.slice(-29),
      { kind: 'roadmap', snapshot: roadmapRef.current, description: 'Switch to custom plan' },
    ];
    setRoadmap(createBlankRoadmap());
    showToast('Switched to a custom academic plan.');
  };

  const handleRefreshCatalog = async () => {
    setRefreshingCatalog(true);
    try {
      const fresh = await fetchLiveAdduCatalog();
      setCatalog(fresh);
      showToast(`Synced ${fresh.length} programs from account-uan.addu.edu.ph.`);
    } catch (error) {
      console.error(error);
      showToast('Using bundled AdDU catalog (live feed unreachable).');
    } finally {
      setRefreshingCatalog(false);
    }
  };

  const handleSyncLivePrerequisites = async (programCode: string) => {
    setSyncingPrerequisites(true);
    try {
      const prereqMap = await fetchProgramPrerequisites(programCode);
      setCatalog((prev) =>
        prev.map((prog) => {
          if (prog.code.toLowerCase() !== programCode.toLowerCase()) return prog;
          return {
            ...prog,
            subjects: prog.subjects.map((s) => {
              const livePrereqs = prereqMap[s.subjNo.trim().toUpperCase()];
              return livePrereqs ? { ...s, prerequisites: livePrereqs } : s;
            }),
          };
        }),
      );
      showToast(
        `Synced ${Object.keys(prereqMap).length} prerequisite courses for ${programCode}.`,
      );
    } catch (error) {
      console.error(error);
      showToast('Could not reach AdDU prerequisite feed; using bundled data.');
    } finally {
      setSyncingPrerequisites(false);
    }
  };

  // Course & Semester Mutations
  const mutateRoadmap = useCallback(
    (updater: (prev: RoadmapState) => RoadmapState, undoDescription?: string) => {
      if (undoDescription) {
        undoStackRef.current = [
          ...undoStackRef.current.slice(-29),
          { kind: 'roadmap', snapshot: roadmapRef.current, description: undoDescription },
        ];
      }
      setRoadmap((prev) => ({
        ...updater(prev),
        updatedAt: new Date().toISOString(),
      }));
    },
    [],
  );

  const mutateSuite = useCallback(
    (updater: (prev: SuiteState) => SuiteState, undoDescription?: string) => {
      if (undoDescription) {
        undoStackRef.current = [
          ...undoStackRef.current.slice(-29),
          { kind: 'suite', snapshot: suiteRef.current, description: undoDescription },
        ];
      }
      setSuite((prev) => ({
        ...updater(prev),
        updatedAt: new Date().toISOString(),
      }));
    },
    [],
  );

  const handleUndo = useCallback(() => {
    if (snapshotPreview) return;
    const stack = undoStackRef.current;
    if (stack.length === 0) return;
    const last = stack[stack.length - 1];
    undoStackRef.current = stack.slice(0, -1);
    if (last.kind === 'roadmap') {
      setRoadmap({
        ...last.snapshot,
        updatedAt: new Date().toISOString(),
      });
    } else {
      setSuite({
        ...last.snapshot,
        updatedAt: new Date().toISOString(),
      });
    }
    const restoredMsg =
      last.description.startsWith('Removed ') || last.description.startsWith('Cleared ')
        ? `Restored ${last.description.slice(8)}`
        : `Undid ${last.description.charAt(0).toLowerCase()}${last.description.slice(1)}`;
    showToast(restoredMsg, { duration: 2400 });
  }, [snapshotPreview, showToast]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const isUndoShortcut =
        (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z';
      if (!isUndoShortcut) return;

      const target = e.target as HTMLElement | null;
      const isTextEditing =
        target &&
        (target.tagName === 'TEXTAREA' ||
          (target.tagName === 'INPUT' &&
            !['button', 'checkbox', 'radio', 'submit'].includes(
              (target as HTMLInputElement).type,
            )) ||
          target.isContentEditable);
      if (isTextEditing) return;

      if (snapshotPreview || undoStackRef.current.length === 0) return;
      e.preventDefault();
      handleUndo();
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, snapshotPreview]);

  const handleToggleCollapse = (semesterId: string) => {
    if (snapshotPreview) {
      setSnapshotPreview((prev) =>
        prev
          ? {
              ...prev,
              semesters: prev.semesters.map((s) =>
                s.id === semesterId ? { ...s, collapsed: !s.collapsed } : s,
              ),
            }
          : null,
      );
      return;
    }
    mutateRoadmap((prev) => ({
      ...prev,
      semesters: prev.semesters.map((s) =>
        s.id === semesterId ? { ...s, collapsed: !s.collapsed } : s,
      ),
    }));
  };

  const handleSetAllCollapsed = (collapsed: boolean) => {
    mutateRoadmap((prev) => ({
      ...prev,
      semesters: prev.semesters.map((s) => ({ ...s, collapsed })),
    }));
  };

  const handleUpdateCourseGrade = (
    semesterId: string,
    courseId: string,
    grade: AdduGrade | null,
  ) => {
    const sem = roadmapRef.current.semesters.find((s) => s.id === semesterId);
    const course = sem?.courses.find((c) => c.id === courseId);
    mutateRoadmap(
      (prev) => ({
        ...prev,
        semesters: prev.semesters.map((s) =>
          s.id === semesterId
            ? {
                ...s,
                courses: s.courses.map((c) => (c.id === courseId ? { ...c, grade } : c)),
              }
            : s,
        ),
      }),
      `Grade change on ${course?.code ?? 'course'}`,
    );
  };

  const handleToggleCourseQpi = (semesterId: string, courseId: string) => {
    const sem = roadmapRef.current.semesters.find((s) => s.id === semesterId);
    const course = sem?.courses.find((c) => c.id === courseId);
    mutateRoadmap(
      (prev) => ({
        ...prev,
        semesters: prev.semesters.map((s) =>
          s.id === semesterId
            ? {
                ...s,
                courses: s.courses.map((c) =>
                  c.id === courseId ? { ...c, includeInQpi: !c.includeInQpi } : c,
                ),
              }
            : s,
        ),
      }),
      `QPI toggle on ${course?.code ?? 'course'}`,
    );
  };

  const handleUpdateCourseUnits = (semesterId: string, courseId: string, units: number) => {
    const sem = roadmapRef.current.semesters.find((s) => s.id === semesterId);
    const course = sem?.courses.find((c) => c.id === courseId);
    mutateRoadmap(
      (prev) => ({
        ...prev,
        semesters: prev.semesters.map((s) =>
          s.id === semesterId
            ? {
                ...s,
                courses: s.courses.map((c) => (c.id === courseId ? { ...c, units } : c)),
              }
            : s,
        ),
      }),
      `Units update on ${course?.code ?? 'course'}`,
    );
  };

  const handleDeleteCourse = (semesterId: string, courseId: string) => {
    const sem = roadmapRef.current.semesters.find((s) => s.id === semesterId);
    const deleted = sem?.courses.find((c) => c.id === courseId);
    const label = deleted?.code?.trim() || deleted?.title?.trim() || 'course';

    mutateRoadmap(
      (prev) => ({
        ...prev,
        semesters: prev.semesters.map((s) =>
          s.id === semesterId
            ? { ...s, courses: s.courses.filter((c) => c.id !== courseId) }
            : s,
        ),
      }),
      `Removed ${label}`,
    );

    showToast(`Removed ${label}`, { canUndo: true, duration: 6000 });
  };

  const handleAddCourse = (
    semesterId: string,
    course: { code: string; title: string; units: number; includeInQpi: boolean },
  ) => {
    mutateRoadmap(
      (prev) => ({
        ...prev,
        semesters: prev.semesters.map((s) =>
          s.id === semesterId
            ? {
                ...s,
                courses: [
                  ...s.courses,
                  {
                    id: createClientId('crs'),
                    code: course.code,
                    title: course.title,
                    units: course.units,
                    grade: null,
                    includeInQpi: course.includeInQpi,
                  },
                ],
              }
            : s,
        ),
      }),
      `Added ${course.code}`,
    );
  };

  const handleClearSemesterGrades = (semesterId: string) => {
    const sem = roadmapRef.current.semesters.find((s) => s.id === semesterId);
    const label = sem?.label ?? 'term';
    mutateRoadmap(
      (prev) => ({
        ...prev,
        semesters: prev.semesters.map((s) =>
          s.id === semesterId
            ? { ...s, courses: s.courses.map((c) => ({ ...c, grade: null })) }
            : s,
        ),
      }),
      `Cleared grades in ${label}`,
    );
    showToast(`Cleared grades in ${label}`, { canUndo: true, duration: 6000 });
  };

  const handleDeleteSemester = (semesterId: string) => {
    const sem = roadmapRef.current.semesters.find((s) => s.id === semesterId);
    const label = sem?.label ?? 'semester';
    mutateRoadmap(
      (prev) => ({
        ...prev,
        semesters: prev.semesters.filter((s) => s.id !== semesterId),
      }),
      `Removed ${label}`,
    );
    showToast(`Removed ${label}`, { canUndo: true, duration: 6000 });
  };

  const handleAddSemester = (e: React.FormEvent) => {
    e.preventDefault();
    const label = formatSemesterTitle(newTermYear, newTermCode);
    mutateRoadmap(
      (prev) => ({
        ...prev,
        semesters: sortSemestersChronologically([
          ...prev.semesters,
          {
            id: createClientId('sem'),
            yearLevel: newTermYear,
            termCode: newTermCode,
            label,
            collapsed: false,
            courses: [],
          },
        ]),
      }),
      `Added ${label}`,
    );
    setAddingTerm(false);
    showToast(`Added ${label}.`);
  };

  const handleClearAllGrades = () => {
    mutateRoadmap(
      (prev) => ({
        ...prev,
        semesters: prev.semesters.map((s) => ({
          ...s,
          courses: s.courses.map((c) => ({ ...c, grade: null })),
        })),
      }),
      'Cleared all letter grades',
    );
    showToast('Cleared all letter grades', { canUndo: true, duration: 6000 });
  };

  // Share & JSON Export/Import
  const handleOpenShareModal = () => {
    setShareUrl(encodeSnapshotUrl(activeRoadmap));
    setShareModalOpen(true);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(activeRoadmap, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const slug = activeRoadmap.programCode.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `addussistant-${slug}-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Exported JSON roadmap backup.');
  };

  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? ''));
        const validated = validateAndSanitizeRoadmap(parsed);
        if (!validated) {
          showToast('Invalid AdDUssistant JSON file.');
          return;
        }
        setRoadmap(validated);
        setSnapshotPreview(null);
        if (window.location.hash.startsWith('#snapshot=')) {
          window.history.replaceState(null, '', window.location.pathname);
        }
        showToast(`Imported ${validated.programCode} (${validated.semesters.length} terms).`);
      } catch {
        showToast('Could not parse JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSaveSnapshotToWorkspace = () => {
    if (!snapshotPreview) return;
    setRoadmap({ ...snapshotPreview, updatedAt: new Date().toISOString() });
    setSnapshotPreview(null);
    window.history.replaceState(null, '', window.location.pathname);
    showToast('Saved snapshot into your editable workspace.');
  };

  const handleExitSnapshot = () => {
    setSnapshotPreview(null);
    window.history.replaceState(null, '', window.location.pathname);
  };

  // Suite Tool Mutations
  const handleAddScheduleItem = (item: ScheduleItem) => {
    mutateSuite(
      (prev) => ({ ...prev, scheduleItems: [...prev.scheduleItems, item] }),
      `Added ${item.courseCode} to schedule`,
    );
    showToast(`Added ${item.courseCode} to timetable.`);
  };

  const handleDeleteScheduleItem = (id: string) => {
    const target = suiteRef.current.scheduleItems.find((s) => s.id === id);
    const label = target?.courseCode || 'class';
    mutateSuite(
      (prev) => ({
        ...prev,
        scheduleItems: prev.scheduleItems.filter((s) => s.id !== id),
      }),
      `Removed ${label}`,
    );
    showToast(`Removed ${label}`, { canUndo: true, duration: 6000 });
  };

  const handleBulkImportScheduleItems = (items: ScheduleItem[], label: string) => {
    mutateSuite(
      (prev) => ({ ...prev, scheduleItems: [...prev.scheduleItems, ...items] }),
      `Imported ${label} schedule`,
    );
    showToast(`Imported ${items.length} classes from ${label}.`);
  };

  const handleAddAttendanceCourse = (course: AttendanceCourse) => {
    mutateSuite(
      (prev) => ({ ...prev, attendanceCourses: [...prev.attendanceCourses, course] }),
      `Added ${course.courseCode} tracker`,
    );
  };

  const handleAdjustAbsences = (id: string, delta: number) => {
    const target = suiteRef.current.attendanceCourses.find((c) => c.id === id);
    mutateSuite(
      (prev) => ({
        ...prev,
        attendanceCourses: prev.attendanceCourses.map((c) =>
          c.id === id
            ? { ...c, absences: Math.max(0, Math.min(120, c.absences + delta)) }
            : c,
        ),
      }),
      `Absence update on ${target?.courseCode ?? 'course'}`,
    );
  };

  const handleAdjustLates = (id: string, delta: number) => {
    const target = suiteRef.current.attendanceCourses.find((c) => c.id === id);
    mutateSuite(
      (prev) => ({
        ...prev,
        attendanceCourses: prev.attendanceCourses.map((c) =>
          c.id === id
            ? { ...c, lates: Math.max(0, Math.min(360, (c.lates || 0) + delta)) }
            : c,
        ),
      }),
      `Late update on ${target?.courseCode ?? 'course'}`,
    );
  };

  const handleDeleteAttendanceCourse = (id: string) => {
    const target = suiteRef.current.attendanceCourses.find((c) => c.id === id);
    const label = target?.courseCode || 'tracker';
    mutateSuite(
      (prev) => ({
        ...prev,
        attendanceCourses: prev.attendanceCourses.filter((c) => c.id !== id),
      }),
      `Removed ${label}`,
    );
    showToast(`Removed ${label}`, { canUndo: true, duration: 6000 });
  };

  const handleBulkImportAttendance = (courses: AttendanceCourse[], label: string) => {
    mutateSuite(
      (prev) => ({ ...prev, attendanceCourses: [...prev.attendanceCourses, ...courses] }),
      `Imported tardiness trackers from ${label}`,
    );
    showToast(`Added ${courses.length} tardiness trackers from ${label}.`);
  };

  const handleAddDeliverable = (item: DeliverableItem) => {
    mutateSuite(
      (prev) => ({ ...prev, deliverables: [...prev.deliverables, item] }),
      `Added ${item.title}`,
    );
  };

  const handleToggleDeliverable = (id: string) => {
    mutateSuite((prev) => ({
      ...prev,
      deliverables: prev.deliverables.map((d) =>
        d.id === id ? { ...d, completed: !d.completed } : d,
      ),
    }));
  };

  const handleDeleteDeliverable = (id: string) => {
    const target = suiteRef.current.deliverables.find((d) => d.id === id);
    const label = target?.title || 'backlog';
    mutateSuite(
      (prev) => ({
        ...prev,
        deliverables: prev.deliverables.filter((d) => d.id !== id),
      }),
      `Removed ${label}`,
    );
    showToast(`Removed ${label}`, { canUndo: true, duration: 6000 });
  };

  const handleCycleDeliverablePriority = (id: string) => {
    mutateSuite((prev) => ({
      ...prev,
      deliverables: prev.deliverables.map((d) => {
        if (d.id !== id) return d;
        const curr = d.priority ?? 'Normal';
        const next = curr === 'Normal' ? 'High' : curr === 'High' ? 'Low' : 'Normal';
        return { ...d, priority: next };
      }),
    }));
  };

  const handleClearCompletedDeliverables = () => {
    const completedCount = suiteRef.current.deliverables.filter((d) => d.completed).length;
    if (completedCount === 0) return;
    mutateSuite(
      (prev) => ({
        ...prev,
        deliverables: prev.deliverables.filter((d) => !d.completed),
      }),
      'Cleared completed backlogs',
    );
    showToast(`Cleared ${completedCount} completed backlog(s).`, {
      canUndo: true,
      duration: 6000,
    });
  };

  const handleBulkAddDeliverables = (items: DeliverableItem[], label: string) => {
    mutateSuite(
      (prev) => ({ ...prev, deliverables: [...prev.deliverables, ...items] }),
      `Seeded ${label}`,
    );
    showToast(`Added ${items.length} backlogs from ${label}.`);
  };

  const handleSetPrerequisiteOverride = (courseCode: string, prerequisites: string[]) => {
    const norm = normalizeCourseCode(courseCode);
    mutateSuite(
      (prev) => ({
        ...prev,
        prerequisiteOverrides: [
          ...prev.prerequisiteOverrides.filter(
            (ov) => normalizeCourseCode(ov.courseCode) !== norm,
          ),
          { courseCode: norm, prerequisites },
        ],
      }),
      `Updated prerequisites for ${norm}`,
    );
    showToast(`Saved custom prerequisites for ${norm}.`);
  };

  const handleResetPrerequisiteOverride = (courseCode: string) => {
    const norm = normalizeCourseCode(courseCode);
    mutateSuite(
      (prev) => ({
        ...prev,
        prerequisiteOverrides: prev.prerequisiteOverrides.filter(
          (ov) => normalizeCourseCode(ov.courseCode) !== norm,
        ),
      }),
      `Reset ${norm} prerequisites`,
    );
    showToast(`Restored official AdDU prerequisites for ${norm}.`);
  };

  const handleOpenUtilityModal = useCallback((modal: Exclude<UtilityModalType, null>) => {
    setPreviousUtilityModal(null);
    setActiveUtilityModal(modal);
  }, []);

  const handleNavigateUtilityModal = useCallback(
    (next: UtilityModalType, trackBack = false) => {
      if (trackBack && activeUtilityModal) {
        setPreviousUtilityModal(activeUtilityModal);
      } else {
        setPreviousUtilityModal(null);
      }
      setActiveUtilityModal(next);
    },
    [activeUtilityModal],
  );

  const handleBackUtilityModal = useCallback(() => {
    if (previousUtilityModal) {
      setActiveUtilityModal(previousUtilityModal);
      setPreviousUtilityModal(null);
    } else {
      setActiveUtilityModal(null);
    }
  }, [previousUtilityModal]);

  const handleCloseUtilityModal = useCallback(() => {
    setActiveUtilityModal(null);
    setPreviousUtilityModal(null);
  }, []);

  const handleEraseAllLocalData = useCallback(async () => {
    if (cloudSyncTimerRef.current) {
      window.clearTimeout(cloudSyncTimerRef.current);
      cloudSyncTimerRef.current = null;
    }
    if (suiteCloudSyncTimerRef.current) {
      window.clearTimeout(suiteCloudSyncTimerRef.current);
      suiteCloudSyncTimerRef.current = null;
    }

    if (user) {
      await signOutUser();
      setSyncStatus('local');
    }

    skipNextCloudSaveRef.current = true;
    skipNextSuiteCloudSaveRef.current = true;
    clearLocalRoadmap();
    clearLocalSuite();
    undoStackRef.current = [];

    const starter = findProgramByCode(catalog, 'BS-COMPSC') ?? catalog[0];
    setRoadmap(starter ? buildRoadmapFromProgram(starter) : createBlankRoadmap());
    setSuite(createInitialSuiteState());
    showToast('Erased all local AdDUssistant information on this device.');
  }, [catalog, showToast, user]);

  const handleDeleteAccountAndCloudData = useCallback(async () => {
    if (cloudSyncTimerRef.current) {
      window.clearTimeout(cloudSyncTimerRef.current);
      cloudSyncTimerRef.current = null;
    }
    if (suiteCloudSyncTimerRef.current) {
      window.clearTimeout(suiteCloudSyncTimerRef.current);
      suiteCloudSyncTimerRef.current = null;
    }

    await deleteCloudUserAndData();

    skipNextCloudSaveRef.current = true;
    skipNextSuiteCloudSaveRef.current = true;
    clearLocalRoadmap();
    clearLocalSuite();
    undoStackRef.current = [];
    setSyncStatus('local');

    const starter = findProgramByCode(catalog, 'BS-COMPSC') ?? catalog[0];
    setRoadmap(starter ? buildRoadmapFromProgram(starter) : createBlankRoadmap());
    setSuite(createInitialSuiteState());
    showToast('Deleted your AdDUssistant account and all cloud and local data.');
  }, [catalog, showToast]);

  const handleOpenFullPrivacyPage = useCallback(() => {
    setActiveView('privacy');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const allCollapsed =
    activeRoadmap.semesters.length > 0 && activeRoadmap.semesters.every((s) => s.collapsed);

  return (
    <div className="min-h-screen flex bg-white dark:bg-[#090F1C] text-[#0A2240] dark:text-slate-100">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        activeProgramCode={activeRoadmap.programCode}
        cumulativeQpiLabel={formatQpi(summary.cumulativeQpi, 3)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeView={activeView}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          user={user}
          syncStatus={syncStatus}
          onOpenUtilityModal={handleOpenUtilityModal}
        />

        {/* Shared Snapshot Read-Only Banner */}
        {snapshotPreview && (
          <div className="bg-[#F8FAFC] dark:bg-slate-900 border-b border-[#E2E8F0] dark:border-slate-800">
            <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-[#0A2240] dark:text-slate-100">
                Viewing shared read-only snapshot for{' '}
                <strong className="font-semibold">{snapshotPreview.programCode}</strong>.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExitSnapshot}
                  className="px-3 py-1.5 text-xs font-medium text-[#475569] dark:text-slate-300 border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg hover:text-[#0A2240] dark:hover:text-slate-100"
                >
                  Return to My Plan
                </button>
                <button
                  type="button"
                  onClick={handleSaveSnapshotToWorkspace}
                  className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500"
                >
                  Save Copy to My Workspace
                </button>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-8 py-8 sm:py-10">
        {activeView === 'planner' && (
          <div className="space-y-8">
            {/* Editorial Workspace Header */}
            <div className="space-y-5 border-b border-[#E2E8F0] dark:border-slate-800 pb-7">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#475569] dark:text-slate-400">
                    Ateneo de Davao University · 4.0 QPI Scale
                  </p>
                  <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0A2240] dark:text-slate-100 text-balance">
                    Course Roadmap &amp; QPI Planner
                  </h1>
                </div>
                <p className="text-xs text-[#475569] dark:text-slate-400">
                  {user
                    ? syncStatus === 'synced'
                      ? 'Synced to Google account'
                      : syncStatus === 'syncing'
                        ? 'Syncing to Google Cloud…'
                        : 'Local changes ready'
                    : 'Saved locally in your browser · No login required'}
                </p>
              </div>

              <ProgramDropdown
                catalog={catalog}
                selectedProgramCode={activeRoadmap.programCode}
                selectedProgramName={activeRoadmap.programName}
                onSelectProgram={handleSelectProgram}
                onSelectCustom={handleSelectCustom}
                onRefreshLive={handleRefreshCatalog}
                refreshingCatalog={refreshingCatalog}
                disabled={Boolean(snapshotPreview)}
              />

              {/* Compact Workspace Toolbar */}
              {!snapshotPreview && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSetAllCollapsed(!allCollapsed)}
                      className="px-3 py-1.5 text-xs font-medium text-[#475569] dark:text-slate-300 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:text-[#0A2240] dark:hover:text-slate-100 transition-colors inline-flex items-center gap-1.5"
                    >
                      {allCollapsed ? (
                        <>
                          <ChevronsUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Expand All Terms</span>
                        </>
                      ) : (
                        <>
                          <ChevronsDownUp className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Collapse All Terms</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setAddingTerm((prev) => !prev)}
                      className="px-3 py-1.5 text-xs font-medium text-[#0A2240] dark:text-slate-100 bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:border-[#0A2240]/40 dark:hover:border-slate-500 transition-colors inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add Semester</span>
                    </button>
                  </div>

                  {hasAnyEnteredGrades(roadmap) && (
                    <button
                      type="button"
                      onClick={handleClearAllGrades}
                      className="px-3 py-1.5 text-xs font-medium text-[#475569] dark:text-slate-400 hover:text-[#DC2626] dark:hover:text-rose-400 transition-colors inline-flex items-center gap-1.5"
                    >
                      <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Clear All Grades</span>
                    </button>
                  )}
                </div>
              )}

              {/* Inline Add Semester Bar */}
              {addingTerm && !snapshotPreview && (
                <form
                  onSubmit={handleAddSemester}
                  className="p-4 bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl flex flex-wrap items-center gap-3"
                >
                  <span className="text-xs font-medium text-[#0A2240] dark:text-slate-100">
                    New Term:
                  </span>
                  <select
                    aria-label="Year Level"
                    value={newTermYear}
                    onChange={(e) => setNewTermYear(Number(e.target.value))}
                    className="px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
                  >
                    <option value={1}>1st Year</option>
                    <option value={2}>2nd Year</option>
                    <option value={3}>3rd Year</option>
                    <option value={4}>4th Year</option>
                    <option value={5}>5th Year</option>
                  </select>

                  <select
                    aria-label="Semester"
                    value={newTermCode}
                    onChange={(e) => setNewTermCode(e.target.value as TermCode)}
                    className="px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
                  >
                    <option value="1">1st Semester</option>
                    <option value="2">2nd Semester</option>
                    <option value="3">Intersession</option>
                  </select>

                  <button
                    type="submit"
                    className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500"
                  >
                    Add Term
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddingTerm(false)}
                    className="px-3 py-1.5 text-xs text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-100"
                  >
                    Cancel
                  </button>
                </form>
              )}
            </div>

            {/* Two-Column Main Workspace */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
              <div className="xl:col-span-8 space-y-5">
                {activeRoadmap.semesters.length === 0 ? (
                  <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-12 text-center bg-[#F8FAFC] dark:bg-slate-900">
                    <p className="text-sm text-[#475569] dark:text-slate-400">
                      Your curriculum currently has no terms. Select an AdDU program above or add a semester to begin.
                    </p>
                  </div>
                ) : (
                  activeRoadmap.semesters.map((sem) => (
                    <SemesterLedger
                      key={sem.id}
                      semester={sem}
                      summary={summary.semesterSummaries[sem.id]}
                      readOnly={Boolean(snapshotPreview)}
                      onToggleCollapse={handleToggleCollapse}
                      onUpdateCourseGrade={handleUpdateCourseGrade}
                      onToggleCourseQpi={handleToggleCourseQpi}
                      onUpdateCourseUnits={handleUpdateCourseUnits}
                      onDeleteCourse={handleDeleteCourse}
                      onAddCourse={handleAddCourse}
                      onClearSemesterGrades={handleClearSemesterGrades}
                      onDeleteSemester={handleDeleteSemester}
                    />
                  ))
                )}
              </div>

              <div className="xl:col-span-4">
                <HonorsRail
                  roadmap={activeRoadmap}
                  summary={summary}
                  onOpenShareModal={handleOpenShareModal}
                  onExportJson={handleExportJson}
                  onTriggerImportJson={() => fileInputRef.current?.click()}
                  onOpenHonorsView={() => setActiveView('honors')}
                />
              </div>
            </div>
          </div>
        )}

        {activeView === 'honors' && (
          <HonorsCalculatorView
            summary={summary}
            onGoToPlanner={() => setActiveView('planner')}
          />
        )}

        {activeView === 'flowchart' && (
          <FlowchartView
            roadmap={activeRoadmap}
            programTemplate={activeProgramTemplate}
            prerequisiteOverrides={suite.prerequisiteOverrides}
            onSetPrerequisiteOverride={handleSetPrerequisiteOverride}
            onResetPrerequisiteOverride={handleResetPrerequisiteOverride}
            onSyncLivePrerequisites={handleSyncLivePrerequisites}
            syncingPrerequisites={syncingPrerequisites}
          />
        )}

        {activeView === 'curricula' && (
          <CurriculumBrowserView
            catalog={catalog}
            activeProgramCode={activeRoadmap.programCode}
            onLoadProgram={handleSelectProgram}
            onRefreshLive={handleRefreshCatalog}
            refreshingCatalog={refreshingCatalog}
          />
        )}

        {activeView === 'guide' && (
          <GuideView onGoToPlanner={() => setActiveView('planner')} />
        )}

        {activeView === 'schedule' && (
          <ScheduleBuilderView
            roadmap={activeRoadmap}
            scheduleItems={suite.scheduleItems}
            onAddScheduleItem={handleAddScheduleItem}
            onDeleteScheduleItem={handleDeleteScheduleItem}
            onBulkImportScheduleItems={handleBulkImportScheduleItems}
          />
        )}

        {activeView === 'attendance' && (
          <CutTrackerView
            roadmap={activeRoadmap}
            scheduleItems={suite.scheduleItems}
            attendanceCourses={suite.attendanceCourses}
            onAddAttendanceCourse={handleAddAttendanceCourse}
            onAdjustAbsences={handleAdjustAbsences}
            onAdjustLates={handleAdjustLates}
            onDeleteAttendanceCourse={handleDeleteAttendanceCourse}
            onBulkImportAttendance={handleBulkImportAttendance}
          />
        )}

        {activeView === 'deliverables' && (
          <DeliverablesView
            roadmap={activeRoadmap}
            scheduleItems={suite.scheduleItems}
            deliverables={suite.deliverables}
            onAddDeliverable={handleAddDeliverable}
            onToggleDeliverable={handleToggleDeliverable}
            onCyclePriority={handleCycleDeliverablePriority}
            onDeleteDeliverable={handleDeleteDeliverable}
            onClearCompleted={handleClearCompletedDeliverables}
            onBulkAddDeliverables={handleBulkAddDeliverables}
          />
        )}

        {activeView === 'campus' && <CampusHubView />}

        {activeView === 'privacy' && (
          <PrivacyTermsView
            user={user}
            syncStatus={syncStatus}
            authBusy={authBusy}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onOpenEraseDeviceModal={() => handleOpenUtilityModal('erase')}
            onDeleteAccountAndCloudData={handleDeleteAccountAndCloudData}
            onGoToPlanner={() => setActiveView('planner')}
          />
        )}
        </main>

        <footer className="border-t border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1221]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#475569] dark:text-slate-400">
            <span className="flex flex-wrap items-center gap-2">
              <span>
                Made with &lt;3 by{' '}
                <button
                  type="button"
                  onClick={() => handleOpenUtilityModal('about')}
                  className="font-medium underline underline-offset-2 text-[#0A2240] dark:text-slate-200 hover:text-[#003380] dark:hover:text-blue-400 transition-colors"
                >
                  Marco
                </button>
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={handleOpenFullPrivacyPage}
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
      </div>

      {/* Hidden JSON Import Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleImportJsonFile}
        className="hidden"
      />

      {/* Modals */}
      <ProgramSwitchModal
        pendingProgram={pendingProgramSwitch}
        onConfirm={(preserveGrades) => {
          if (pendingProgramSwitch) {
            applyProgramSelection(pendingProgramSwitch, preserveGrades);
          }
          setPendingProgramSwitch(null);
        }}
        onCancel={() => setPendingProgramSwitch(null)}
      />

      <ShareSnapshotModal
        open={shareModalOpen}
        snapshotUrl={shareUrl}
        onClose={() => setShareModalOpen(false)}
      />

      <SyncConflictModal
        open={Boolean(conflictCloudRoadmap)}
        localRoadmap={roadmap}
        cloudRoadmap={conflictCloudRoadmap}
        onUseCloud={() => {
          if (conflictCloudRoadmap) {
            skipNextCloudSaveRef.current = true;
            setRoadmap(conflictCloudRoadmap);
            if (conflictCloudSuite) {
              skipNextSuiteCloudSaveRef.current = true;
              setSuite(conflictCloudSuite);
            }
            setSyncStatus('synced');
            showToast('Loaded your Google Cloud workspace.');
          }
          setConflictCloudRoadmap(null);
          setConflictCloudSuite(null);
        }}
        onKeepLocal={async () => {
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
        }}
        onCancel={() => {
          setConflictCloudRoadmap(null);
          setConflictCloudSuite(null);
        }}
      />

      <UtilityModals
        activeModal={activeUtilityModal}
        previousModal={previousUtilityModal}
        onNavigateModal={handleNavigateUtilityModal}
        onBack={handleBackUtilityModal}
        onClose={handleCloseUtilityModal}
        theme={theme}
        onSetTheme={setTheme}
        user={user}
        syncStatus={syncStatus}
        authBusy={authBusy}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onForceSync={handleForceSync}
        onEraseAllLocalData={handleEraseAllLocalData}
        onDeleteAccountAndCloudData={handleDeleteAccountAndCloudData}
        onOpenFullPrivacyPage={handleOpenFullPrivacyPage}
      />

      {/* Bottom Notification / Undo Popup */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 w-[min(360px,calc(100vw-2.5rem))] h-12 flex items-center justify-between gap-3 px-4 bg-[#0A2240] dark:bg-slate-800 dark:border dark:border-slate-700 text-white dark:text-slate-100 text-xs font-medium rounded-xl shadow-lg"
        >
          <span className="flex-1 min-w-0 truncate">{toast.message}</span>
          <div className="flex items-center gap-2 shrink-0">
            {toast.canUndo && (
              <button
                type="button"
                onClick={handleUndo}
                title="Undo (Ctrl+Z)"
                className="h-7 px-2.5 bg-white dark:bg-blue-600 text-[#0A2240] dark:text-white rounded-md font-semibold hover:bg-slate-100 dark:hover:bg-blue-500 transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Undo</span>
              </button>
            )}
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="w-7 h-7 inline-flex items-center justify-center text-white/70 hover:text-white rounded-md transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

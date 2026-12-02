import { useCallback, useEffect, useRef } from 'react';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import type { RoadmapState } from '../types/qpi';
import type { SuiteState } from '../types/suite';

const MAX_UNDO_HISTORY = 30;
const UNDO_TOAST_DURATION_MS = 2400;

type UndoEntry =
  | { kind: 'roadmap'; snapshot: RoadmapState; description: string }
  | { kind: 'suite'; snapshot: SuiteState; description: string };

interface UseUndoHistoryOptions {
  snapshotPreview: RoadmapState | null;
  roadmapRef: RefObject<RoadmapState>;
  suiteRef: RefObject<SuiteState>;
  setRoadmap: Dispatch<SetStateAction<RoadmapState>>;
  setSuite: Dispatch<SetStateAction<SuiteState>>;
  showToast: (message: string, options?: { canUndo?: boolean; duration?: number }) => void;
}

export function useUndoHistory({
  snapshotPreview,
  roadmapRef,
  suiteRef,
  setRoadmap,
  setSuite,
  showToast,
}: UseUndoHistoryOptions) {
  const undoStackRef = useRef<UndoEntry[]>([]);

  const pushRoadmapUndo = useCallback(
    (description: string) => {
      undoStackRef.current = [
        ...undoStackRef.current.slice(-(MAX_UNDO_HISTORY - 1)),
        { kind: 'roadmap', snapshot: roadmapRef.current, description },
      ];
    },
    [roadmapRef],
  );

  const pushSuiteUndo = useCallback(
    (description: string) => {
      undoStackRef.current = [
        ...undoStackRef.current.slice(-(MAX_UNDO_HISTORY - 1)),
        { kind: 'suite', snapshot: suiteRef.current, description },
      ];
    },
    [suiteRef],
  );

  const clearUndoHistory = useCallback(() => {
    undoStackRef.current = [];
  }, []);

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
    showToast(restoredMsg, { duration: UNDO_TOAST_DURATION_MS });
  }, [snapshotPreview, setRoadmap, setSuite, showToast]);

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

  return {
    pushRoadmapUndo,
    pushSuiteUndo,
    clearUndoHistory,
    handleUndo,
  };
}

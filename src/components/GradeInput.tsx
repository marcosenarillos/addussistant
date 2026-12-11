import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { ADDU_GRADE_OPTIONS, ADDU_GRADE_POINTS } from '../lib/qpiEngine';
import type { AdduGrade } from '../types/qpi';

interface GradeInputProps {
  value: AdduGrade | null;
  courseCode: string;
  readOnly?: boolean;
  onChange: (grade: AdduGrade | null) => void;
}

const NUMERIC_TO_GRADE: Record<string, AdduGrade> = {
  '4': 'A',
  '4.0': 'A',
  '4.00': 'A',
  '3.5': 'B+',
  '3.50': 'B+',
  '3': 'B',
  '3.0': 'B',
  '3.00': 'B',
  '2.5': 'C+',
  '2.50': 'C+',
  '2': 'C',
  '2.0': 'C',
  '2.00': 'C',
  '1': 'D',
  '1.0': 'D',
  '1.00': 'D',
  '0': 'F',
  '0.0': 'F',
  '0.00': 'F',
};

function formatGradeDisplay(grade: AdduGrade | null): string {
  if (!grade) return '';
  const opt = ADDU_GRADE_OPTIONS.find((o) => o.value === grade);
  return opt ? `${opt.label} (${opt.pointsLabel})` : grade;
}

function parseGradeInput(raw: string): { matched: true; grade: AdduGrade | null } | { matched: false } {
  const trimmed = raw.trim().toUpperCase();
  if (!trimmed || trimmed === '—' || trimmed === '-' || trimmed === 'NONE' || trimmed === 'CLEAR') {
    return { matched: true, grade: null };
  }

  // Strip optional trailing "(4.0)" if present, and collapse spaces ("B +" -> "B+")
  const normalized = trimmed
    .replace(/\s*\([^)]*\)\s*$/, '')
    .replace(/\bPLUS\b/g, '+')
    .replace(/\s+/g, '');

  if (normalized in ADDU_GRADE_POINTS) {
    return { matched: true, grade: normalized as AdduGrade };
  }

  if (normalized in NUMERIC_TO_GRADE) {
    return { matched: true, grade: NUMERIC_TO_GRADE[normalized] };
  }

  return { matched: false };
}

export function GradeInput({ value, courseCode, readOnly = false, onChange }: GradeInputProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const skipNextBlurCommitRef = useRef(false);

  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [draftText, setDraftText] = useState(() => formatGradeDisplay(value));
  const [hasTypedFilter, setHasTypedFilter] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const [menuPosition, setMenuPosition] = useState<{
    top: number;
    left: number;
    width: number;
    openAbove: boolean;
  } | null>(null);

  // Keep closed display synced with external grade prop
  useEffect(() => {
    if (!focused) {
      setDraftText(formatGradeDisplay(value));
    }
  }, [value, focused]);

  const allOptions = useMemo(
    () => [
      { value: null as AdduGrade | null, label: '—', pointsLabel: 'Clear' },
      ...ADDU_GRADE_OPTIONS.map((opt) => ({
        value: opt.value as AdduGrade | null,
        label: opt.label,
        pointsLabel: opt.pointsLabel,
      })),
    ],
    [],
  );

  const visibleOptions = useMemo(() => {
    if (!hasTypedFilter) return allOptions;
    const query = draftText.trim().toUpperCase().replace(/\s+/g, '');
    if (!query) return allOptions;

    const matches = allOptions.filter((opt) => {
      if (opt.value === null) return query === '-' || query === '—' || 'CLEAR'.startsWith(query);
      const compactOpt = opt.label.toUpperCase();
      return (
        compactOpt.startsWith(query) ||
        opt.pointsLabel.startsWith(query) ||
        `${compactOpt}(${opt.pointsLabel})`.startsWith(query)
      );
    });

    return matches.length > 0 ? matches : allOptions;
  }, [allOptions, draftText, hasTypedFilter]);

  useEffect(() => {
    if (highlightedIdx >= visibleOptions.length) {
      setHighlightedIdx(0);
    }
  }, [highlightedIdx, visibleOptions.length]);

  const updateMenuPosition = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const estimatedMenuHeight = 252;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openAbove = spaceBelow < estimatedMenuHeight && rect.top > spaceBelow;

    setMenuPosition({
      top: openAbove ? rect.top - 4 : rect.bottom + 4,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - Math.max(rect.width, 136) - 8)),
      width: Math.max(rect.width, 136),
      openAbove,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updateMenuPosition();

    const handleReposition = () => updateMenuPosition();
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);
    return () => {
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [open, updateMenuPosition]);

  useEffect(() => {
    if (!open) return;
    function handleOutsideMouseDown(e: MouseEvent) {
      const target = e.target as Node;
      if (
        containerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }
    document.addEventListener('mousedown', handleOutsideMouseDown);
    return () => document.removeEventListener('mousedown', handleOutsideMouseDown);
  }, [open]);

  const commitGrade = useCallback(
    (nextGrade: AdduGrade | null) => {
      if (nextGrade !== value) {
        onChange(nextGrade);
      }
      setDraftText(formatGradeDisplay(nextGrade));
      setHasTypedFilter(false);
      setOpen(false);
    },
    [onChange, value],
  );

  const commitDraftText = useCallback(
    (raw: string) => {
      const parsed = parseGradeInput(raw);
      if (parsed.matched) {
        commitGrade(parsed.grade);
        return;
      }
      // If user typed a unique prefix while menu was filtered (e.g. "WP" or "W"), keep previous if invalid
      setDraftText(formatGradeDisplay(value));
      setHasTypedFilter(false);
      setOpen(false);
    },
    [commitGrade, value],
  );

  const isFailure = value === 'F' || value === 'FD';

  if (readOnly) {
    return (
      <span
        className={`w-[104px] h-8 inline-flex items-center justify-center font-mono text-xs font-medium rounded-lg border px-2 ${
          isFailure
            ? 'border-[#DC2626]/40 dark:border-rose-500/50 bg-red-50 dark:bg-rose-950/50 text-[#DC2626] dark:text-rose-300'
            : value
              ? 'border-[#0A2240]/30 dark:border-blue-500/40 bg-white dark:bg-slate-800 text-[#0A2240] dark:text-slate-100'
              : 'border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/70 text-[#475569] dark:text-slate-400'
        }`}
      >
        {value ? formatGradeDisplay(value) : '—'}
      </span>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative inline-flex items-center w-[104px] h-8 rounded-lg border transition-colors focus-within:border-[#003380] dark:focus-within:border-blue-500 ${
        isFailure
          ? 'border-[#DC2626]/40 dark:border-rose-500/50 bg-red-50 dark:bg-rose-950/50 text-[#DC2626] dark:text-rose-300 hover:bg-red-100 dark:hover:bg-rose-900/70'
          : value
            ? 'border-[#0A2240]/30 dark:border-blue-500/40 bg-white dark:bg-slate-800 text-[#0A2240] dark:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-700'
            : 'border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/70 text-[#475569] dark:text-slate-400 hover:bg-slate-200/75 dark:hover:bg-slate-700 hover:text-[#0A2240] dark:hover:text-slate-200'
      }`}
    >
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        aria-label={`Grade for ${courseCode}`}
        placeholder="—"
        value={draftText}
        onFocus={(e) => {
          setFocused(true);
          setHasTypedFilter(false);
          setOpen(true);
          const currentIdx = allOptions.findIndex((o) => o.value === value);
          setHighlightedIdx(currentIdx >= 0 ? currentIdx : 0);
          e.currentTarget.select();
        }}
        onClick={() => {
          if (!open) {
            setOpen(true);
            setHasTypedFilter(false);
          }
        }}
        onChange={(e) => {
          setDraftText(e.target.value);
          setHasTypedFilter(true);
          setHighlightedIdx(0);
          if (!open) setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (!open) setOpen(true);
            setHighlightedIdx((prev) => (prev + 1) % visibleOptions.length);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (!open) setOpen(true);
            setHighlightedIdx((prev) => (prev - 1 + visibleOptions.length) % visibleOptions.length);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            skipNextBlurCommitRef.current = true;
            const parsed = parseGradeInput(draftText);
            if (parsed.matched) {
              commitGrade(parsed.grade);
            } else if (open && visibleOptions[highlightedIdx]) {
              commitGrade(visibleOptions[highlightedIdx].value);
            } else {
              commitDraftText(draftText);
            }
            inputRef.current?.blur();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            skipNextBlurCommitRef.current = true;
            setDraftText(formatGradeDisplay(value));
            setHasTypedFilter(false);
            setOpen(false);
            inputRef.current?.blur();
          } else if (e.key === 'Tab') {
            setOpen(false);
          }
        }}
        onBlur={() => {
          setFocused(false);
          if (skipNextBlurCommitRef.current) {
            skipNextBlurCommitRef.current = false;
            return;
          }
          commitDraftText(draftText);
        }}
        className="w-full h-full bg-transparent pl-2.5 pr-1 font-mono text-xs font-medium text-inherit placeholder:text-[#475569]/70 dark:placeholder:text-slate-400 focus:outline-none min-w-0"
      />

      <button
        type="button"
        tabIndex={-1}
        aria-label={`Open grade options for ${courseCode}`}
        onMouseDown={(e) => {
          e.preventDefault();
          if (open) {
            setOpen(false);
          } else {
            setHasTypedFilter(false);
            setOpen(true);
            const currentIdx = allOptions.findIndex((o) => o.value === value);
            setHighlightedIdx(currentIdx >= 0 ? currentIdx : 0);
            inputRef.current?.focus();
            inputRef.current?.select();
          }
        }}
        className="w-6 h-full flex items-center justify-center shrink-0 text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-100 rounded-r-lg transition-colors"
      >
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open &&
        menuPosition &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label={`Grade options for ${courseCode}`}
            style={{
              position: 'fixed',
              left: `${menuPosition.left}px`,
              top: menuPosition.openAbove ? undefined : `${menuPosition.top}px`,
              bottom: menuPosition.openAbove
                ? `${window.innerHeight - menuPosition.top}px`
                : undefined,
              width: `${menuPosition.width}px`,
            }}
            className="z-50 max-h-60 overflow-y-auto bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg shadow-lg py-1"
          >
            {visibleOptions.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === highlightedIdx;
              return (
                <button
                  key={opt.value ?? 'CLEAR'}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    skipNextBlurCommitRef.current = true;
                    commitGrade(opt.value);
                    inputRef.current?.blur();
                  }}
                  onMouseEnter={() => setHighlightedIdx(idx)}
                  className={`w-full px-2.5 py-1.5 text-left font-mono text-xs flex items-center justify-between gap-2 transition-colors ${
                    isSelected
                      ? 'bg-slate-200/90 dark:bg-slate-800 font-semibold text-[#0A2240] dark:text-slate-100'
                      : isHighlighted
                        ? 'bg-slate-100 dark:bg-slate-800/85 text-[#0A2240] dark:text-slate-100'
                        : 'text-[#475569] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/85'
                  }`}
                >
                  <span className="tabular-nums">
                    {opt.value ? `${opt.label} (${opt.pointsLabel})` : '— Clear'}
                  </span>
                  {isSelected && (
                    <Check
                      className="w-3.5 h-3.5 text-[#003380] dark:text-blue-400 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>,
          document.body,
        )}
    </div>
  );
}

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  GitFork,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Unlock,
  X,
} from 'lucide-react';
import {
  buildFlowchartGraph,
  normalizeCourseCode,
  type FlowchartNode,
} from '../lib/suiteEngine';
import type { ProgramTemplate, RoadmapState } from '../types/qpi';
import type { PrerequisiteOverride } from '../types/suite';

interface FlowchartViewProps {
  roadmap: RoadmapState;
  programTemplate: ProgramTemplate | undefined;
  prerequisiteOverrides: PrerequisiteOverride[];
  onSetPrerequisiteOverride: (courseCode: string, prerequisites: string[]) => void;
  onResetPrerequisiteOverride: (courseCode: string) => void;
  onSyncLivePrerequisites: (programCode: string) => Promise<void>;
  syncingPrerequisites: boolean;
}

interface SvgLine {
  id: string;
  d: string;
  satisfied: boolean;
  highlighted: boolean;
  dimmed: boolean;
}

export function FlowchartView({
  roadmap,
  programTemplate,
  prerequisiteOverrides,
  onSetPrerequisiteOverride,
  onResetPrerequisiteOverride,
  onSyncLivePrerequisites,
  syncingPrerequisites,
}: FlowchartViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'unlocked' | 'blocked'>(
    'all',
  );
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [editInput, setEditInput] = useState('');
  const [svgLines, setSvgLines] = useState<SvgLine[]>([]);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  const canvasRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const graph = useMemo(
    () => buildFlowchartGraph(roadmap, programTemplate, prerequisiteOverrides),
    [roadmap, programTemplate, prerequisiteOverrides],
  );

  const selectedNode: FlowchartNode | null = selectedCode
    ? graph.nodesByCode[selectedCode] ?? null
    : null;

  const relatedSet = useMemo(() => {
    if (!selectedNode) return null;
    const set = new Set<string>([selectedNode.normalizedCode]);
    for (const p of selectedNode.prerequisites) set.add(p);
    for (const d of selectedNode.dependentCodes) set.add(d);
    return set;
  }, [selectedNode]);

  const counts = useMemo(() => {
    let completed = 0;
    let unlocked = 0;
    let blocked = 0;
    for (const col of graph.columns) {
      for (const n of col.nodes) {
        if (n.status === 'completed') completed++;
        else if (n.status === 'unlocked') unlocked++;
        else blocked++;
      }
    }
    return { total: completed + unlocked + blocked, completed, unlocked, blocked };
  }, [graph.columns]);

  const measureEdges = useCallback(() => {
    const container = canvasRef.current;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();
    setCanvasSize({
      width: container.scrollWidth,
      height: container.scrollHeight,
    });

    const lines: SvgLine[] = [];
    for (const edge of graph.edges) {
      const fromEl = nodeRefs.current.get(edge.fromCode);
      const toEl = nodeRefs.current.get(edge.toCode);
      if (!fromEl || !toEl) continue;

      const r1 = fromEl.getBoundingClientRect();
      const r2 = toEl.getBoundingClientRect();

      const x1 = r1.right - containerRect.left + container.scrollLeft;
      const y1 = r1.top + r1.height / 2 - containerRect.top + container.scrollTop;
      const x2 = r2.left - containerRect.left + container.scrollLeft;
      const y2 = r2.top + r2.height / 2 - containerRect.top + container.scrollTop;

      const dx = Math.max(28, Math.abs(x2 - x1) * 0.45);
      const d =
        x2 >= x1
          ? `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`
          : `M ${x1} ${y1} C ${x1 + 36} ${y1 - 40}, ${x2 - 36} ${y2 - 40}, ${x2} ${y2}`;

      const highlighted = Boolean(
        selectedNode &&
          (edge.fromCode === selectedNode.normalizedCode ||
            edge.toCode === selectedNode.normalizedCode),
      );
      const dimmed = Boolean(selectedNode && !highlighted);

      lines.push({
        id: edge.id,
        d,
        satisfied: edge.satisfied,
        highlighted,
        dimmed,
      });
    }
    setSvgLines(lines);
  }, [graph.edges, selectedNode]);

  useLayoutEffect(() => {
    measureEdges();
  }, [measureEdges, search, statusFilter]);

  useEffect(() => {
    const container = canvasRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => measureEdges());
    ro.observe(container);
    window.addEventListener('resize', measureEdges);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measureEdges);
    };
  }, [measureEdges]);

  const setNodeRef = (code: string) => (el: HTMLButtonElement | null) => {
    if (el) {
      nodeRefs.current.set(code, el);
    } else {
      nodeRefs.current.delete(code);
    }
  };

  const openEditorForNode = (node: FlowchartNode) => {
    setEditingCode(node.normalizedCode);
    setEditInput(node.prerequisites.join(', '));
  };

  const handleSaveOverride = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCode) return;
    const parsed = editInput
      .split(',')
      .map((s) => normalizeCourseCode(s))
      .filter((s) => s.length > 0 && s !== editingCode);
    const deduped = Array.from(new Set(parsed));
    onSetPrerequisiteOverride(editingCode, deduped);
    setEditingCode(null);
  };

  const normalizedQuery = search.trim().toLowerCase();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E8F0] dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs font-medium text-[#475569] dark:text-slate-400">
            Explicit Curriculum Prerequisites · Synced from account-uan.addu.edu.ph
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
            Prerequisite &amp; Course Flowchart
          </h1>
          <p className="mt-1.5 text-sm text-[#475569] dark:text-slate-400 max-w-2xl">
            Inspect real AdDU prerequisite chains for{' '}
            <span className="font-mono font-semibold text-[#0A2240] dark:text-slate-200">
              {roadmap.programCode}
            </span>
            . Click any course card to trace what unlocks it and which future courses depend on it.
          </p>
        </div>

        {roadmap.programCode !== 'CUSTOM' && (
          <button
            type="button"
            onClick={() => void onSyncLivePrerequisites(roadmap.programCode)}
            disabled={syncingPrerequisites}
            className="px-4 py-2 text-xs font-medium text-[#0A2240] dark:text-slate-200 bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:border-[#0A2240]/40 dark:hover:border-slate-500 disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${syncingPrerequisites ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>
              {syncingPrerequisites ? 'Syncing Prerequisites…' : 'Refresh Live Prerequisites'}
            </span>
          </button>
        )}
      </div>

      {/* Controls & Status Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-[#475569] dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter course code or title…"
              className="pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 placeholder:text-[#475569]/70 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500 w-56"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-0.5 bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg">
            {[
              { id: 'all', label: `All (${counts.total})` },
              { id: 'completed', label: `Completed (${counts.completed})` },
              { id: 'unlocked', label: `Unlocked (${counts.unlocked})` },
              { id: 'blocked', label: `Blocked (${counts.blocked})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() =>
                  setStatusFilter(tab.id as 'all' | 'completed' | 'unlocked' | 'blocked')
                }
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-[#0A2240] dark:bg-blue-600 text-white'
                    : 'text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs text-[#475569] dark:text-slate-400 font-mono tabular-nums">
          {graph.edges.length} prerequisite links mapped
        </div>
      </div>

      {/* Selected Course Inspector Bar */}
      {selectedNode && (
        <div className="border border-[#0A2240]/20 dark:border-blue-500/30 rounded-xl bg-[#F8FAFC] dark:bg-[#131D33] p-5 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#475569] dark:text-slate-400">
                <span className="font-mono font-bold text-[#0A2240] dark:text-slate-100">
                  {selectedNode.code}
                </span>
                <span>·</span>
                <span>{selectedNode.semesterLabel}</span>
                <span>·</span>
                <span className="font-mono">{selectedNode.units.toFixed(1)}u</span>
                {selectedNode.grade && (
                  <>
                    <span>·</span>
                    <span className="font-mono font-semibold text-[#0A2240] dark:text-blue-300">
                      Grade {selectedNode.grade}
                    </span>
                  </>
                )}
              </div>
              <h2 className="mt-1 text-base font-bold text-[#0A2240] dark:text-slate-100">
                {selectedNode.title}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openEditorForNode(selectedNode)}
                className="px-3 py-1.5 text-xs font-medium text-[#0A2240] dark:text-slate-100 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:border-[#0A2240]/40 inline-flex items-center gap-1.5"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Edit Prerequisites</span>
              </button>
              {selectedNode.hasCustomOverride && (
                <button
                  type="button"
                  onClick={() => onResetPrerequisiteOverride(selectedNode.normalizedCode)}
                  className="px-3 py-1.5 text-xs font-medium text-[#475569] dark:text-slate-300 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:text-[#0A2240] inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset to AdDU Official</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedCode(null)}
                aria-label="Clear selection"
                className="p-1.5 text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800">
              <div className="font-semibold text-[#0A2240] dark:text-slate-200 mb-1">
                Required Prerequisites ({selectedNode.prerequisites.length})
                {selectedNode.hasCustomOverride && (
                  <span className="ml-2 text-[11px] font-normal text-[#003380] dark:text-blue-400">
                    (Custom override active)
                  </span>
                )}
              </div>
              {selectedNode.prerequisites.length === 0 ? (
                <p className="text-[#475569] dark:text-slate-400">None — open course.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {selectedNode.prerequisites.map((pre) => {
                    const isMissing = selectedNode.missingPrerequisites.includes(pre);
                    const isFailed = selectedNode.failedPrerequisites.includes(pre);
                    return (
                      <button
                        key={pre}
                        type="button"
                        onClick={() => setSelectedCode(pre)}
                        className={`px-2 py-0.5 rounded font-mono text-[11px] border ${
                          isFailed
                            ? 'bg-red-50 dark:bg-rose-950/50 border-[#DC2626]/40 text-[#DC2626] dark:text-rose-300'
                            : isMissing
                              ? 'bg-amber-50 dark:bg-amber-950/40 border-[#D97706]/40 text-[#B45309] dark:text-amber-300'
                              : 'bg-emerald-50 dark:bg-emerald-950/40 border-[#059669]/40 text-[#059669] dark:text-emerald-300'
                        }`}
                      >
                        {pre}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800">
              <div className="font-semibold text-[#0A2240] dark:text-slate-200 mb-1">
                Unlocks Downstream ({selectedNode.dependentCodes.length})
              </div>
              {selectedNode.dependentCodes.length === 0 ? (
                <p className="text-[#475569] dark:text-slate-400">
                  Terminal course (no downstream courses depend on this).
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {selectedNode.dependentCodes.map((dep) => (
                    <button
                      key={dep}
                      type="button"
                      onClick={() => setSelectedCode(dep)}
                      className="px-2 py-0.5 rounded font-mono text-[11px] border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-[#0A2240] dark:text-slate-200 hover:border-[#003380]"
                    >
                      {dep}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {editingCode === selectedNode.normalizedCode && (
            <form
              onSubmit={handleSaveOverride}
              className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-center gap-2"
            >
              <label className="text-xs font-medium text-[#0A2240] dark:text-slate-200">
                Prerequisites (comma-separated):
              </label>
              <input
                type="text"
                value={editInput}
                onChange={(e) => setEditInput(e.target.value)}
                placeholder="e.g. CS 1131, CS 1232"
                className="flex-1 min-w-[200px] px-3 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380]"
              />
              <button
                type="submit"
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380]"
              >
                Save Override
              </button>
              <button
                type="button"
                onClick={() => setEditingCode(null)}
                className="px-3 py-1.5 text-xs text-[#475569] dark:text-slate-400"
              >
                Cancel
              </button>
            </form>
          )}
        </div>
      )}

      {/* Columnar Flowchart Canvas */}
      {graph.columns.length === 0 ? (
        <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-12 text-center bg-white dark:bg-slate-900">
          <p className="text-sm text-[#475569] dark:text-slate-400">
            Load an AdDU degree curriculum in the QPI Planner to inspect its semester prerequisite flowchart.
          </p>
        </div>
      ) : (
        <div
          ref={canvasRef}
          onScroll={measureEdges}
          className="relative border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-[#F8FAFC]/60 dark:bg-slate-900/50 p-5 overflow-x-auto"
        >
          {/* SVG Connectors Overlay */}
          {canvasSize.width > 0 && (
            <svg
              width={canvasSize.width}
              height={canvasSize.height}
              className="absolute inset-0 pointer-events-none z-0"
              aria-hidden="true"
            >
              {svgLines.map((line) => (
                <path
                  key={line.id}
                  d={line.d}
                  fill="none"
                  stroke={
                    line.highlighted
                      ? line.satisfied
                        ? '#059669'
                        : '#D97706'
                      : line.satisfied
                        ? 'rgba(5, 150, 105, 0.35)'
                        : 'rgba(100, 116, 139, 0.3)'
                  }
                  strokeWidth={line.highlighted ? 2.25 : 1.25}
                  strokeDasharray={line.satisfied ? undefined : '4 4'}
                  opacity={line.dimmed ? 0.18 : 1}
                />
              ))}
            </svg>
          )}

          {/* Semester Columns */}
          <div className="relative z-10 flex items-start gap-8 min-w-max">
            {graph.columns.map((col) => {
              const visibleNodes = col.nodes.filter((n) => {
                if (statusFilter !== 'all' && n.status !== statusFilter) return false;
                if (normalizedQuery) {
                  return (
                    n.code.toLowerCase().includes(normalizedQuery) ||
                    n.title.toLowerCase().includes(normalizedQuery)
                  );
                }
                return true;
              });

              return (
                <div key={col.semesterId} className="w-56 shrink-0 space-y-3">
                  <div className="px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#0A2240] dark:text-slate-100 truncate">
                      {col.label}
                    </span>
                    <span className="font-mono text-[11px] text-[#475569] dark:text-slate-400 tabular-nums">
                      {visibleNodes.length}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {visibleNodes.map((node) => {
                      const isSelected = selectedCode === node.normalizedCode;
                      const isRelated = relatedSet ? relatedSet.has(node.normalizedCode) : true;

                      return (
                        <button
                          key={node.id}
                          ref={setNodeRef(node.normalizedCode)}
                          type="button"
                          onClick={() =>
                            setSelectedCode((prev) =>
                              prev === node.normalizedCode ? null : node.normalizedCode,
                            )
                          }
                          className={`cursor-default w-full min-h-[112px] p-3 rounded-xl border text-left flex flex-col justify-between transition-all ${
                            isSelected
                              ? 'bg-white dark:bg-slate-800 border-[#0A2240] dark:border-blue-400 ring-2 ring-[#0A2240]/15 dark:ring-blue-400/20'
                              : node.status === 'completed'
                                ? 'bg-white dark:bg-slate-900 border-[#059669]/35 dark:border-emerald-500/35 hover:border-[#059669]'
                                : node.status === 'blocked'
                                  ? 'bg-white dark:bg-slate-900 border-[#D97706]/35 dark:border-amber-500/35 hover:border-[#D97706]'
                                  : 'bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-800 hover:border-[#0A2240]/40 dark:hover:border-slate-600'
                          } ${!isRelated ? 'opacity-40' : ''}`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs font-bold text-[#0A2240] dark:text-slate-100 truncate">
                                {node.code}
                              </span>
                              <span className="font-mono text-[11px] text-[#475569] dark:text-slate-400 tabular-nums shrink-0">
                                {node.grade ?? `${node.units.toFixed(1)}u`}
                              </span>
                            </div>
                            <div className="text-xs text-[#475569] dark:text-slate-300 line-clamp-2 leading-snug">
                              {node.title}
                            </div>
                          </div>

                          <div className="pt-2 mt-2 border-t border-[#E2E8F0]/70 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
                            <span
                              className={`inline-flex items-center gap-1 font-medium ${
                                node.status === 'completed'
                                  ? 'text-[#059669] dark:text-emerald-400'
                                  : node.status === 'blocked'
                                    ? 'text-[#D97706] dark:text-amber-400'
                                    : 'text-[#003380] dark:text-blue-400'
                              }`}
                            >
                              {node.status === 'completed' ? (
                                <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                              ) : node.status === 'blocked' ? (
                                <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                              ) : (
                                <Unlock className="w-3 h-3 shrink-0" aria-hidden="true" />
                              )}
                              <span>
                                {node.status === 'completed'
                                  ? 'Passed'
                                  : node.status === 'blocked'
                                    ? `Needs ${node.missingPrerequisites[0] ?? node.failedPrerequisites[0]}`
                                    : 'Unlocked'}
                              </span>
                            </span>

                            {node.dependentCodes.length > 0 && (
                              <span className="inline-flex items-center gap-0.5 font-mono text-[#475569] dark:text-slate-400 shrink-0">
                                <GitFork className="w-3 h-3" aria-hidden="true" />
                                {node.dependentCodes.length}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

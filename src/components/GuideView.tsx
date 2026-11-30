import { ADDU_GRADE_OPTIONS } from '../lib/qpiEngine';

interface GuideViewProps {
  onGoToPlanner: () => void;
}

export function GuideView({ onGoToPlanner }: GuideViewProps) {
  return (
    <div className="max-w-4xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E8F0] dark:border-slate-800 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
            AdDU Quality Point Index (QPI) Reference
          </h1>
          <p className="mt-1.5 text-sm text-[#475569] dark:text-slate-400">
            How Ateneo de Davao University computes semestral and cumulative QPI, unit exclusions, and honor rolls.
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

      {/* Grading Scale Table */}
      <section className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-6 py-4 bg-[#F8FAFC] dark:bg-[#131D33] border-b border-[#E2E8F0] dark:border-slate-800">
          <h2 className="text-base font-semibold text-[#0A2240] dark:text-slate-100">
            AdDU 4.0 Letter Grade Scale
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] dark:border-slate-800 text-xs font-medium text-[#475569] dark:text-slate-400">
                <th className="py-3 px-6">Letter Grade</th>
                <th className="py-3 px-6">Quality Point Equivalent</th>
                <th className="py-3 px-6">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-slate-800">
              {ADDU_GRADE_OPTIONS.map((opt) => (
                <tr key={opt.value}>
                  <td className="py-2.5 px-6 font-mono font-semibold text-[#0A2240] dark:text-slate-100">
                    {opt.label}
                  </td>
                  <td className="py-2.5 px-6 font-mono tabular-nums text-[#0A2240] dark:text-slate-200">
                    {opt.pointsLabel}
                  </td>
                  <td className="py-2.5 px-6 text-[#475569] dark:text-slate-400">
                    {opt.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Formula & Honors Rules */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-6 space-y-3">
          <h2 className="text-base font-semibold text-[#0A2240] dark:text-slate-100">
            Weighted QPI Formula
          </h2>
          <p className="text-sm text-[#475569] dark:text-slate-400 leading-relaxed">
            Each counted course contributes{' '}
            <span className="font-mono text-[#0A2240] dark:text-slate-200">
              Quality Points = Grade Value × Credit Units
            </span>
            . Your QPI divides the sum of earned quality points by the sum of graded QPI units.
          </p>
          <p className="text-sm text-[#475569] dark:text-slate-400 leading-relaxed">
            Per AdDU policy,{' '}
            <span className="font-mono text-[#0A2240] dark:text-slate-200">NSTP</span> and{' '}
            <span className="font-mono text-[#0A2240] dark:text-slate-200">ASF</span> (Arrupe Social Formation) courses are automatically set to Excluded from QPI weighting, while{' '}
            <span className="font-mono text-[#0A2240] dark:text-slate-200">WP</span> (Withdrawn with Permission) does not count toward graded units. You can override any subject&apos;s QPI inclusion inline.
          </p>
        </section>

        <section className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-6 space-y-3">
          <h2 className="text-base font-semibold text-[#0A2240] dark:text-slate-100">
            Semestral &amp; Latin Honors Cutoffs
          </h2>
          <ul className="space-y-2 text-sm text-[#475569] dark:text-slate-400">
            <li>
              <strong className="text-[#0A2240] dark:text-slate-100">President&apos;s List:</strong>{' '}
              <span className="font-mono tabular-nums">3.70 – 4.00</span> semestral QPI, minimum 15 units, zero F/FD.
            </li>
            <li>
              <strong className="text-[#0A2240] dark:text-slate-100">Dean&apos;s List:</strong>{' '}
              <span className="font-mono tabular-nums">3.40 – 3.69</span> semestral QPI, minimum 15 units, zero F/FD.
            </li>
            <li>
              <strong className="text-[#0A2240] dark:text-slate-100">Summa Cum Laude:</strong>{' '}
              <span className="font-mono tabular-nums">3.80 – 4.00</span> cumulative QPI, zero F/FD history.
            </li>
            <li>
              <strong className="text-[#0A2240] dark:text-slate-100">Magna Cum Laude:</strong>{' '}
              <span className="font-mono tabular-nums">3.60 – 3.79</span> cumulative QPI, zero F/FD history.
            </li>
            <li>
              <strong className="text-[#0A2240] dark:text-slate-100">Cum Laude:</strong>{' '}
              <span className="font-mono tabular-nums">3.40 – 3.59</span> cumulative QPI, zero F/FD history.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}

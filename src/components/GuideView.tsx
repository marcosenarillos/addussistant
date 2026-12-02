import { ADDU_GRADE_OPTIONS } from '../lib/qpiEngine';

interface GuideViewProps {
  onGoToPlanner: () => void;
}

interface FaqItem {
  question: string;
  answer: string;
}

const ADDU_QPI_FAQS: FaqItem[] = [
  {
    question: 'What is QPI at Ateneo de Davao University?',
    answer:
      'QPI stands for Quality Point Index. At AdDU, it is a unit-weighted grade average where every counted course grade has a 4.0-scale point equivalent and carries weight proportional to its credit units.',
  },
  {
    question: 'What is the QPI formula?',
    answer:
      'The QPI formula is total earned quality points divided by total graded QPI units. Quality points for each counted course equal its letter grade point value multiplied by its course units.',
  },
  {
    question: 'How do I calculate my semestral QPI?',
    answer:
      'Take only the counted, graded courses for that semester, multiply each course grade point value by its units, add those quality points together, and divide by that semester’s graded QPI units.',
  },
  {
    question: 'How do I calculate cumulative QPI?',
    answer:
      'Cumulative QPI combines all counted, graded courses you have taken across every term so far. Because it is weighted by credit units, a 3-unit or 5-unit course affects your cumulative QPI more than a 1-unit course.',
  },
  {
    question: 'What is the AdDU QPI letter grade scale?',
    answer:
      'AdDUssistant uses A = 4.0, B+ = 3.5, B = 3.0, C+ = 2.5, C = 2.0, D = 1.0, F = 0.0, and FD (Failure Debarred due to absences) = 0.0. WP (Withdrawn with Permission) does not add quality points or count toward graded units.',
  },
  {
    question: 'What QPI do I need for the President’s List or Dean’s List?',
    answer:
      'Semestral honors depend on a single semester’s QPI—not your cumulative QPI—and require at least 15 graded QPI units with zero F or FD grades in that term. President’s List requires 3.70 to 4.00, while Dean’s List requires 3.40 to 3.69.',
  },
  {
    question: 'What QPI do I need for Latin honors at AdDU?',
    answer:
      'Latin honors are evaluated at graduation based on your cumulative QPI with zero F or FD history across your curriculum: Summa Cum Laude at 3.80 to 4.00, Magna Cum Laude at 3.60 to 3.79, and Cum Laude at 3.40 to 3.59. Standing shown in AdDUssistant reflects your current entered grades as a planning projection rather than an official conferral.',
  },
  {
    question: 'What is the difference between President’s/Dean’s List and Latin honors?',
    answer:
      'President’s List and Dean’s List are semestral honors evaluated one term at a time (and require at least 15 graded units that semester). Latin honors are cumulative across your entire degree and awarded upon graduation. For example, a cumulative QPI of 3.75 reflects Magna Cum Laude standing rather than President’s List.',
  },
  {
    question: 'Do PATHFIT (PE), NSTP, and ASF count toward QPI?',
    answer:
      'Per AdDU policy, NSTP and ASF (Arrupe Social Formation) courses are automatically set to Excluded from QPI weighting in AdDUssistant, while PATHFIT / PE courses are counted unless toggled off. You can toggle the QPI inclusion switch on any course row in the Planner to compare scenarios.',
  },
  {
    question: 'Can I check QPI per semester as well as target grades?',
    answer:
      'Yes. Each term ledger in the Planner computes its own semestral QPI, unit count, and honor eligibility banner, while the Honors tab projects the average QPI you need across remaining ungraded units to reach Dean’s List, President’s List, or Latin honors.',
  },
  {
    question: 'Can I load my AdDU curriculum or import/export my roadmap?',
    answer:
      'Yes. Select any official AdDU program from the curriculum selector (sourced from account-uan.addu.edu.ph), or export and import JSON backups and read-only snapshot links from the Planner. AdDUssistant does not connect to AdDU SIS or import registrar records automatically.',
  },
  {
    question: 'Is AdDUssistant an official Ateneo de Davao University service?',
    answer:
      'No. AdDUssistant is an independent student project built and maintained by Marco Senarillos. Use it for academic planning and QPI estimates, and always verify official grades, honors standing, and curriculum requirements through official AdDU portals and registrar records.',
  },
];

export function GuideView({ onGoToPlanner }: GuideViewProps) {
  return (
    <div className="max-w-4xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E8F0] dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs font-medium text-[#475569] dark:text-slate-400">
            Ateneo de Davao University · 4.0 QPI System
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0A2240] dark:text-slate-100 text-balance">
            AdDU Quality Point Index (QPI) Guide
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

      {/* Tailored AdDU QPI Questions & Answers */}
      <section className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-6 py-4 bg-[#F8FAFC] dark:bg-[#131D33] border-b border-[#E2E8F0] dark:border-slate-800">
          <h2 className="text-base font-semibold text-[#0A2240] dark:text-slate-100">
            AdDU QPI &amp; Honors Questions
          </h2>
          <p className="mt-0.5 text-xs text-[#475569] dark:text-slate-400">
            Common questions tailored to Ateneo de Davao University policies and how AdDUssistant calculates estimates.
          </p>
        </div>

        <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
          {ADDU_QPI_FAQS.map((item) => (
            <div key={item.question} className="px-6 py-5 space-y-1.5">
              <h3 className="text-sm font-semibold text-[#0A2240] dark:text-slate-100">
                {item.question}
              </h3>
              <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed max-w-[70ch]">
                {item.answer}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

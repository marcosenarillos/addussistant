import { BrandLogo } from '../BrandLogo';
import { ModalShell } from '../ModalShell';

interface FirstTimeWelcomeModalProps {
  open: boolean;
  onPickProgram: () => void;
  onAddCoursesMyself: () => void;
  onClose: () => void;
}

const ONBOARDING_STEPS = [
  {
    number: '1',
    title: 'Pick your program',
    description: 'Every course and its units, already filled in',
  },
  {
    number: '2',
    title: 'Type the grades you have',
    description: 'The figures move as you go',
  },
  {
    number: '3',
    title: 'See what is left',
    description: 'And what it has to average to hit your target',
  },
] as const;

export function FirstTimeWelcomeModal({
  open,
  onPickProgram,
  onAddCoursesMyself,
  onClose,
}: FirstTimeWelcomeModalProps) {
  if (!open) return null;

  return (
    <ModalShell
      title="Let’s work out your QPI."
      labelledBy="first-time-welcome-title"
      onClose={onClose}
      leading={<BrandLogo className="w-8 h-8" />}
      maxWidthClass="max-w-lg"
      bodySpacingClass="space-y-5"
    >
      <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
        Your curriculum brings the courses. You bring the grades, and the cumulative, yearly and semestral figures land as you type.
      </p>

      <ol className="border-y border-[#E2E8F0] dark:border-slate-800 divide-y divide-[#E2E8F0] dark:divide-slate-800">
        {ONBOARDING_STEPS.map((step) => (
          <li key={step.number} className="py-3.5 flex items-start gap-4">
            <span className="font-mono text-sm font-semibold text-[#003380] dark:text-blue-400 tabular-nums w-5 shrink-0 pt-0.5">
              {step.number}
            </span>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#0A2240] dark:text-slate-100">
                {step.title}
              </div>
              <p className="mt-0.5 text-xs text-[#475569] dark:text-slate-400 leading-relaxed">
                {step.description}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={onPickProgram}
          className="h-10 px-5 text-xs font-semibold text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
        >
          Pick Program
        </button>
        <button
          type="button"
          onClick={onAddCoursesMyself}
          className="h-10 px-5 text-xs font-medium text-[#0A2240] dark:text-slate-100 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
        >
          I&apos;ll add courses myself
        </button>
      </div>
    </ModalShell>
  );
}

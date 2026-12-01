import { ArrowLeft, Calendar, CheckCircle2, PencilLine } from 'lucide-react';
import { DietaryAssessmentState, MEAL_SECTIONS } from '../types/dietary';
import { formatIsoDateReadable, getLocalAssessmentDateIso } from '../utils/validation';

interface DietarySummaryProps {
  values: DietaryAssessmentState;
  onEdit: () => void;
  onBackToProfile: () => void;
  selectedDate?: string;
  backLabel?: string;
}

export function DietarySummary({
  values,
  onEdit,
  onBackToProfile,
  selectedDate,
  backLabel = 'Back to profile',
}: DietarySummaryProps) {
  const activeDate = selectedDate ?? getLocalAssessmentDateIso();

  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-slate-200/80 pb-6">
        <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-1.5 text-xs font-semibold text-emerald-800">
          <Calendar className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>Assessment Date: {formatIsoDateReadable(activeDate)}</span>
        </div>
        <div className="flex items-center gap-2 text-emerald-700">
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="text-sm font-semibold">
            Step 2 details saved to your account ({activeDate})
          </span>
        </div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
          Your dietary assessment for {formatIsoDateReadable(activeDate)} is saved!
        </h1>
        <p className="text-base leading-relaxed text-slate-600">
          These meal details are saved to your account for {activeDate}. You can review, switch dates, or update any meal below.
        </p>
      </div>

      <div className="divide-y divide-slate-200/80 rounded-xl border border-slate-200 bg-slate-50/50">
        {MEAL_SECTIONS.map((meal) => {
          const items = values[meal.key];
          return (
            <div key={meal.key} className="px-4 py-4 sm:px-5">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  {meal.number}. {meal.label}
                </h2>
                <span className="text-xs text-slate-500 tabular-nums">
                  {items.length} {items.length === 1 ? 'item' : 'items'}
                </span>
              </div>

              {items.length === 0 ? (
                <p className="mt-1.5 text-xs text-slate-400">
                  No foods added for this meal
                </p>
              ) : (
                <ul className="mt-2.5 space-y-1.5">
                  {items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-baseline justify-between gap-4 text-sm"
                    >
                      <span className="font-medium text-slate-800">
                        {item.name}
                      </span>
                      <span className="text-xs text-slate-600 shrink-0">
                        {item.portion}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-200/80 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBackToProfile}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{backLabel}</span>
        </button>

        <button
          type="button"
          onClick={onEdit}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <PencilLine className="h-4 w-4" aria-hidden="true" />
          <span>Edit dietary details</span>
        </button>
      </div>
    </div>
  );
}

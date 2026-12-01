import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  PencilLine,
  RotateCcw,
} from 'lucide-react';
import { UserProfileFormValues } from '../types/profile';
import { evaluateProteinReference } from '../services/referenceService';

interface ProfileSummaryProps {
  values: UserProfileFormValues;
  onEdit: () => void;
  onReset: () => void;
  isReturningUser?: boolean;
  onBackToHistory?: () => void;
}

export function ProfileSummary({
  values,
  onEdit,
  onReset,
  isReturningUser = false,
  onBackToHistory,
}: ProfileSummaryProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const proteinEval = evaluateProteinReference(values);

  const displayRows: { label: string; value: string; isNumeric?: boolean }[] = [
    {
      label: 'Name',
      value: values.name.trim() || 'Not provided',
    },
    {
      label: 'Age',
      value: `${values.age.trim()} years`,
      isNumeric: true,
    },
    {
      label: 'Sex-related nutritional reference',
      value: values.sexReference || 'Not provided',
    },
    {
      label: 'Height',
      value: values.heightCm.trim() ? `${values.heightCm.trim()} cm` : 'Not provided',
      isNumeric: Boolean(values.heightCm.trim()),
    },
    {
      label: 'Weight',
      value: values.weightKg.trim() ? `${values.weightKg.trim()} kg` : 'Not provided',
      isNumeric: Boolean(values.weightKg.trim()),
    },
    {
      label: 'Diet preference',
      value: values.dietPreference || 'Not provided',
    },
    {
      label: 'Activity level',
      value: values.activityLevel || 'Not provided',
    },
    {
      label: 'Protein baseline (ICMR-NIN 2020)',
      value:
        proteinEval.value !== null
          ? `${proteinEval.value} g/day (${proteinEval.basisLabel})`
          : proteinEval.basisLabel,
      isNumeric: proteinEval.value !== null,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="space-y-2 border-b border-slate-200/80 pb-6">
        <div className="flex items-center gap-2 text-emerald-700">
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="text-sm font-semibold">
            Step 1 details saved to your account
          </span>
        </div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
          Your profile is ready!
        </h1>
        <p className="text-base leading-relaxed text-slate-600">
          These details will help personalise your nutritional assessment. Your
          information is saved privately to your account, and you can edit any
          entry below.
        </p>
      </div>

      <dl className="divide-y divide-slate-200/80 rounded-xl border border-slate-200 bg-slate-50/50">
        {displayRows.map((row) => {
          const isMuted = row.value === 'Not provided';
          return (
            <div
              key={row.label}
              className="flex flex-col gap-1 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5"
            >
              <dt className="text-sm text-slate-600">{row.label}</dt>
              <dd
                className={`text-sm font-medium ${
                  isMuted ? 'text-slate-400' : 'text-slate-900'
                } ${row.isNumeric ? 'tabular-nums' : ''}`}
              >
                {row.value}
              </dd>
            </div>
          );
        })}
      </dl>

      <div className="space-y-4 border-t border-slate-200/80 pt-6">
        {confirmingReset ? (
          <div
            role="alertdialog"
            aria-labelledby="reset-confirm-title"
            aria-describedby="reset-confirm-desc"
            className="flex flex-col gap-4 rounded-xl border border-amber-200 bg-amber-50/70 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <p
                  id="reset-confirm-title"
                  className="text-sm font-semibold text-slate-900"
                >
                  Clear your entered details?
                </p>
                <p id="reset-confirm-desc" className="text-xs text-slate-600">
                  This will remove your saved profile and dietary information
                  from your account.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 whitespace-nowrap cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmingReset(false);
                  onReset();
                }}
                className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 whitespace-nowrap cursor-pointer"
              >
                Yes, start over
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {isReturningUser && onBackToHistory && (
                <button
                  type="button"
                  onClick={onBackToHistory}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 whitespace-nowrap cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to Nutrition History</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Start over</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onEdit}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PencilLine className="h-4 w-4" aria-hidden="true" />
              <span>Edit details</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

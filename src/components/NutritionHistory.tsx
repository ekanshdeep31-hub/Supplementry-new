import React, { useEffect, useState, useCallback } from 'react';
import {
  Activity,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  TrendingUp,
  AlertCircle,
  ChevronRight,
  RefreshCw,
  ArrowLeft,
  Trash2,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  DailyNutritionRecord,
  deleteDailyNutritionRecord,
  loadDailyNutritionHistory,
  saveDailyNutritionRecord,
} from '../services/userDataService';
import { NUTRIENTS } from '../types/nutrients';
import { calculateNutrientIntakes } from '../services/nutritionService';
import { getReferenceValuesForProfile } from '../services/referenceService';
import { DietaryAssessmentState, MEAL_SECTIONS } from '../types/dietary';
import { UserProfileFormValues } from '../types/profile';
import { getLocalAssessmentDateIso, formatIsoDateReadable } from '../utils/validation';

export interface HistoryMonthlySummary {
  totalCompleteDays: number;
  averages: Record<string, number | null>;
}

export function calculateHistoryMonthlySummary(
  records: DailyNutritionRecord[]
): HistoryMonthlySummary {
  const completeRecords = records.filter((r) => r.isComplete);
  const totalCompleteDays = completeRecords.length;
  const averages: Record<string, number | null> = {};

  for (const n of NUTRIENTS) {
    if (totalCompleteDays === 0) {
      averages[n.id] = null;
      continue;
    }
    let sum = 0;
    let count = 0;
    for (const r of completeRecords) {
      const val = r.estimatedIntakes[n.id];
      if (typeof val === 'number') {
        sum += val;
        count++;
      }
    }
    averages[n.id] = count > 0 ? Number((sum / count).toFixed(1)) : null;
  }

  return { totalCompleteDays, averages };
}

export function applyDeletedRecordToState(
  records: DailyNutritionRecord[],
  currentSelectedDate: string | null,
  deletedDate: string
): {
  nextRecords: DailyNutritionRecord[];
  nextSelectedDate: string | null;
} {
  const nextRecords = records.filter((r) => r.date !== deletedDate);
  const nextSelectedDate =
    currentSelectedDate === deletedDate ? null : currentSelectedDate;
  return { nextRecords, nextSelectedDate };
}

export interface DeleteRecordConfirmDialogProps {
  dateStr: string;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteRecordConfirmDialog({
  dateStr,
  isDeleting,
  onCancel,
  onConfirm,
}: DeleteRecordConfirmDialogProps) {
  const formattedDate = formatIsoDateReadable(dateStr);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-record-dialog-title"
      aria-describedby="delete-record-dialog-description"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-700">
              <Trash2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2
              id="delete-record-dialog-title"
              className="font-display text-lg font-semibold text-slate-900"
            >
              Delete Nutritional Record
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            aria-label="Close confirmation dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p
          id="delete-record-dialog-description"
          className="text-sm leading-relaxed text-slate-600"
        >
          Are you sure you want to delete the nutritional record for{' '}
          <span className="font-semibold text-slate-900">
            {formattedDate} ({dateStr})
          </span>
          ? This action cannot be undone.
        </p>

        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 disabled:opacity-70 cursor-pointer"
          >
            {isDeleting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Deleting...</span>
              </>
            ) : (
              <>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Delete Record</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

interface NutritionHistoryProps {
  user: User;
  currentProfile: UserProfileFormValues;
  currentDietary: DietaryAssessmentState;
  activeAssessmentDate?: string;
  onBack: () => void;
  onSelectDateForEdit?: (date: string, dietary: DietaryAssessmentState) => void;
  onRecordDeleted?: (deletedDate: string) => void;
}

export function NutritionHistory({
  user,
  currentProfile,
  currentDietary,
  activeAssessmentDate,
  onBack,
  onRecordDeleted,
}: NutritionHistoryProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [records, setRecords] = useState<DailyNutritionRecord[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [savingToday, setSavingToday] = useState(false);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);
  const [saveErrorMessage, setSaveErrorMessage] = useState<string | null>(null);
  const [confirmDeleteDate, setConfirmDeleteDate] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteSuccessMessage, setDeleteSuccessMessage] = useState<string | null>(null);
  const [deleteErrorMessage, setDeleteErrorMessage] = useState<string | null>(null);

  const targetSaveDate = activeAssessmentDate ?? getLocalAssessmentDateIso();

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const history = await loadDailyNutritionHistory(user.uid);
      setRecords(history);
      setSelectedDate((prev) => {
        if (prev && history.some((r) => r.date === prev)) return prev;
        if (activeAssessmentDate && history.some((r) => r.date === activeAssessmentDate)) {
          return activeAssessmentDate;
        }
        return history.length > 0 ? history[0].date : null;
      });
    } catch (err) {
      setError('Unable to load your nutrition history right now.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [user.uid, activeAssessmentDate]);

  useEffect(() => {
    void fetchHistory();
  }, [fetchHistory]);

  const handleSaveCurrentAssessment = async () => {
    setSavingToday(true);
    setSaveSuccessMessage(null);
    setSaveErrorMessage(null);
    setDeleteSuccessMessage(null);
    setDeleteErrorMessage(null);
    try {
      const refVals = getReferenceValuesForProfile(currentProfile);
      const intakes = calculateNutrientIntakes(currentDietary, refVals);
      const estimatedIntakes: Record<string, number | null> = {};
      const referenceValues: Record<string, number | null> = {};

      for (const n of NUTRIENTS) {
        estimatedIntakes[n.id] = intakes[n.id].estimatedIntake;
        referenceValues[n.id] = intakes[n.id].referenceValue;
      }

      const totalFoods = MEAL_SECTIONS.reduce(
        (sum, m) => sum + currentDietary[m.key].length,
        0
      );
      const isComplete = totalFoods > 0;

      await saveDailyNutritionRecord(user.uid, targetSaveDate, {
        meals: currentDietary,
        estimatedIntakes,
        referenceValues,
        profileSnapshot: currentProfile,
        isComplete,
        calculationVersion: '1.0.0',
      });

      setSaveSuccessMessage(
        `Successfully saved dietary log for ${formatIsoDateReadable(targetSaveDate)} (${targetSaveDate}).`
      );
      setSelectedDate(targetSaveDate);
      await fetchHistory();
    } catch (err) {
      setSaveErrorMessage(
        `Failed to save dietary record for ${targetSaveDate}. Please try again.`
      );
      console.error(err);
    } finally {
      setSavingToday(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteDate || isDeleting) return;
    const targetDate = confirmDeleteDate;

    setIsDeleting(true);
    setDeleteSuccessMessage(null);
    setDeleteErrorMessage(null);
    setSaveSuccessMessage(null);
    setSaveErrorMessage(null);

    try {
      await deleteDailyNutritionRecord(user.uid, targetDate);
      setRecords((prev) => prev.filter((r) => r.date !== targetDate));
      setSelectedDate((prev) => (prev === targetDate ? null : prev));
      setConfirmDeleteDate(null);
      setDeleteSuccessMessage(
        `Deleted the nutritional record for ${formatIsoDateReadable(targetDate)} (${targetDate}).`
      );
      onRecordDeleted?.(targetDate);
    } catch (err) {
      setConfirmDeleteDate(null);
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Unable to delete the nutritional record. Please try again.';
      setDeleteErrorMessage(
        `Failed to delete the nutritional record for ${formatIsoDateReadable(targetDate)} (${targetDate}). ${message}`
      );
      console.error(err);
    } finally {
      setIsDeleting(false);
    }
  };

  const { totalCompleteDays, averages } = calculateHistoryMonthlySummary(records);
  const avgProtein = averages.protein ?? null;
  const avgFibre = averages.fibre ?? null;
  const avgCalcium = averages.calcium ?? null;
  const avgIron = averages.iron ?? null;
  const avgB12 = averages.vitaminB12 ?? null;
  const avgVitaminD = averages.vitaminD ?? null;

  const selectedRecord = selectedDate
    ? records.find((r) => r.date === selectedDate) ?? null
    : null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Back to Dashboard</span>
            </button>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700">
              <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Nutrition History & Trends</span>
            </div>
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Your recorded nutritional progress
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            Review your logged daily assessments, monthly intake averages, and nutritional trends over time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleSaveCurrentAssessment()}
          disabled={savingToday}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 disabled:opacity-70 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {savingToday ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Saving {targetSaveDate} log...</span>
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Save current assessment to history ({targetSaveDate})</span>
            </>
          )}
        </button>
      </div>

      {saveSuccessMessage && (
        <div role="status" className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>{saveSuccessMessage}</span>
        </div>
      )}

      {saveErrorMessage && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
          <span>{saveErrorMessage}</span>
        </div>
      )}

      {deleteSuccessMessage && (
        <div role="status" className="flex items-center justify-between gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-sm text-emerald-900">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            <span>{deleteSuccessMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setDeleteSuccessMessage(null)}
            aria-label="Dismiss deletion notice"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-emerald-700 hover:bg-emerald-100 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {deleteErrorMessage && (
        <div role="alert" className="flex items-start justify-between gap-2.5 rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-900">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
            <span>{deleteErrorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setDeleteErrorMessage(null)}
            aria-label="Dismiss deletion error"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-red-700 hover:bg-red-100 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Mutually Exclusive State Rendering: Loading -> Error -> Empty -> Records */}
      {loading ? (
        <div role="status" className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <Loader2 className="h-7 w-7 animate-spin text-emerald-700" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-700">Loading your nutrition history...</p>
        </div>
      ) : error ? (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : records.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white text-emerald-700">
            <Clock className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="mx-auto max-w-md space-y-1.5">
            <h2 className="font-display text-base font-semibold text-slate-900">
              No historical nutritional records found yet
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Complete your daily dietary assessment and click &quot;Save current assessment to history&quot; above to log your intake for today.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* A. Monthly Overview */}
          <section aria-labelledby="monthly-overview-heading" className="space-y-4">
            <h2 id="monthly-overview-heading" className="font-display text-lg font-semibold text-slate-900">
              Monthly Overview ({totalCompleteDays} {totalCompleteDays === 1 ? 'complete day logged' : 'complete days logged'} in past 30 days)
            </h2>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1 shadow-xs">
                <span className="text-xs font-medium text-slate-500">Avg. Protein</span>
                <p className="font-display text-lg font-semibold text-slate-900 tabular-nums">
                  {avgProtein !== null ? `${avgProtein} g` : 'N/A'}
                </p>
                <span className="text-[10px] text-slate-400">Target: ~46-54g</span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1 shadow-xs">
                <span className="text-xs font-medium text-slate-500">Avg. Fibre</span>
                <p className="font-display text-lg font-semibold text-slate-900 tabular-nums">
                  {avgFibre !== null ? `${avgFibre} g` : 'N/A'}
                </p>
                <span className="text-[10px] text-slate-400">Target: 25-50g</span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1 shadow-xs">
                <span className="text-xs font-medium text-slate-500">Avg. Calcium</span>
                <p className="font-display text-lg font-semibold text-slate-900 tabular-nums">
                  {avgCalcium !== null ? `${avgCalcium} mg` : 'N/A'}
                </p>
                <span className="text-[10px] text-slate-400">Target: 1000mg</span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1 shadow-xs">
                <span className="text-xs font-medium text-slate-500">Avg. Iron</span>
                <p className="font-display text-lg font-semibold text-slate-900 tabular-nums">
                  {avgIron !== null ? `${avgIron} mg` : 'N/A'}
                </p>
                <span className="text-[10px] text-slate-400">Target: 19-29mg</span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1 shadow-xs">
                <span className="text-xs font-medium text-slate-500">Avg. Vit B12</span>
                <p className="font-display text-lg font-semibold text-slate-900 tabular-nums">
                  {avgB12 !== null ? `${avgB12} µg` : 'N/A'}
                </p>
                <span className="text-[10px] text-slate-400">Target: 2.2µg</span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1 shadow-xs">
                <span className="text-xs font-medium text-slate-500">Avg. Vitamin D</span>
                <p className="font-display text-lg font-semibold text-slate-900 tabular-nums">
                  {avgVitaminD !== null ? `${avgVitaminD} µg` : 'N/A'}
                </p>
                <span className="text-[10px] text-slate-400">Target: 15µg (600 IU)</span>
              </div>
            </div>
          </section>

          {/* B. Daily History List & Detail Viewer */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Date List */}
            <section aria-label="Recorded dates list" className="lg:col-span-5 space-y-3">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Recorded days ({records.length})
              </h2>

              <ul className="divide-y divide-slate-200/80 rounded-xl border border-slate-200 bg-white overflow-hidden">
                {records.map((rec) => {
                  const isSelected = rec.date === selectedRecord?.date;
                  const foodsCount = MEAL_SECTIONS.reduce(
                    (sum, m) => sum + (rec.meals[m.key]?.length || 0),
                    0
                  );

                  return (
                    <li key={rec.date}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDate(rec.date);
                          setDeleteErrorMessage(null);
                        }}
                        className={`w-full flex items-center justify-between p-4 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-50/70 border-l-4 border-l-emerald-700'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              {formatIsoDateReadable(rec.date)}
                            </span>
                            {rec.isComplete ? (
                              <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-800">
                                Complete
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                                Incomplete
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {rec.date} · {foodsCount} {foodsCount === 1 ? 'food logged' : 'foods logged'}
                          </p>
                        </div>
                        <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* Right: Selected Date Detail Viewer */}
            {selectedRecord ? (
              <section aria-label="Selected date nutritional snapshot" className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-6 shadow-xs">
                <div className="flex flex-col gap-3 border-b border-slate-200/80 pb-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-0.5">
                    <h2 className="font-display text-lg font-semibold text-slate-900">
                      Assessment for {formatIsoDateReadable(selectedRecord.date)}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Record date: {selectedRecord.date} · Snapshot preserved with calculation version {selectedRecord.calculationVersion ?? '1.0.0'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {selectedRecord.isComplete ? (
                      <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                        Complete Log
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                        Incomplete Log
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteErrorMessage(null);
                        setConfirmDeleteDate(selectedRecord.date);
                      }}
                      disabled={isDeleting}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Delete Record</span>
                    </button>
                  </div>
                </div>

                {/* Nutrient Intake vs Reference for this date */}
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Estimated Intake vs. Reference
                  </h3>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {NUTRIENTS.map((n) => {
                      const intake = selectedRecord.estimatedIntakes[n.id];
                      const ref = selectedRecord.referenceValues[n.id];
                      const pct =
                        intake !== null && intake !== undefined && ref !== null && ref !== undefined && ref > 0
                          ? Math.round((intake / ref) * 100)
                          : null;

                      return (
                        <div key={n.id} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3 space-y-1">
                          <span className="text-xs font-medium text-slate-600">{n.name}</span>
                          <p className="font-display text-sm font-semibold text-slate-900 tabular-nums">
                            {intake !== null && intake !== undefined ? `${intake} ${n.unitSymbol}` : 'Data unavailable'}
                          </p>
                          <span className="text-[10px] text-slate-500 block tabular-nums">
                            Ref: {ref !== null && ref !== undefined ? `${ref} ${n.unitSymbol}` : 'N/A'} {pct !== null ? `(${pct}%)` : ''}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Recorded Meals for this date */}
                <div className="space-y-3 border-t border-slate-200/80 pt-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Recorded Meals
                  </h3>

                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/40 p-4 space-y-3">
                    {MEAL_SECTIONS.map((m) => {
                      const items = selectedRecord.meals[m.key] || [];
                      return (
                        <div key={m.key} className="pt-2 first:pt-0 space-y-1">
                          <div className="flex items-baseline justify-between text-xs font-semibold text-slate-800">
                            <span>{m.label}</span>
                            <span className="text-slate-500 tabular-nums">{items.length} {items.length === 1 ? 'item' : 'items'}</span>
                          </div>
                          {items.length === 0 ? (
                            <p className="text-[11px] text-slate-400">No foods logged</p>
                          ) : (
                            <ul className="space-y-1 pl-2">
                              {items.map((it) => (
                                <li key={it.id} className="flex items-baseline justify-between text-xs">
                                  <span className="text-slate-700 font-medium">{it.name}</span>
                                  <span className="text-slate-500 text-right tabular-nums">{it.portion}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            ) : (
              <section
                aria-label="No historical record selected"
                className="lg:col-span-7 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/40 p-8 text-center space-y-2"
              >
                <FileText className="h-6 w-6 text-slate-400" aria-hidden="true" />
                <p className="text-sm font-medium text-slate-700">
                  Select a recorded day from the list to view its nutritional snapshot.
                </p>
              </section>
            )}
          </div>
        </div>
      )}

      {confirmDeleteDate && (
        <DeleteRecordConfirmDialog
          dateStr={confirmDeleteDate}
          isDeleting={isDeleting}
          onCancel={() => {
            if (!isDeleting) setConfirmDeleteDate(null);
          }}
          onConfirm={() => void handleConfirmDelete()}
        />
      )}
    </div>
  );
}

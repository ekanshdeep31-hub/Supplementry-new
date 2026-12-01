import { AlertTriangle, ArrowLeft, Calendar, History, Info, Utensils } from 'lucide-react';
import { DietaryAssessmentState, MEAL_SECTIONS } from '../types/dietary';
import { NUTRIENTS, flattenDietaryEntries } from '../types/nutrients';
import { UserProfileFormValues, INITIAL_PROFILE_VALUES } from '../types/profile';
import {
  buildHistoricalDashboardResults,
  calculateNutrientIntakes,
} from '../services/nutritionService';
import {
  evaluateProteinReference,
  getReferenceValuesForProfile,
  getReferenceSourceNote,
  getActiveCategoryLabel,
} from '../services/referenceService';
import type { DailyNutritionRecord } from '../services/userDataService';
import { lookupFoodComposition } from '../data/foodComposition';
import { formatIsoDateReadable, getLocalAssessmentDateIso } from '../utils/validation';

interface NutritionalDashboardProps {
  typicalDietary: DietaryAssessmentState;
  profile?: UserProfileFormValues;
  onBackToDietary: () => void;
  selectedDate?: string;
  historicalRecord?: DailyNutritionRecord | null;
  historicalError?: string | null;
  onBackToHistory?: () => void;
}

export function getNutritionalGapIndicator(percentage: number | null): {
  label: string;
  badgeClass: string;
  barClass: string;
} {
  if (percentage === null) {
    return {
      label: 'Data unavailable',
      badgeClass: 'border-slate-200 bg-slate-100 text-slate-600',
      barClass: 'bg-slate-300',
    };
  }
  if (percentage < 50) {
    return {
      label: 'Potential dietary gap',
      badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
      barClass: 'bg-amber-600',
    };
  }
  if (percentage < 100) {
    return {
      label: 'Below daily reference',
      badgeClass: 'border-sky-200 bg-sky-50 text-sky-800',
      barClass: 'bg-sky-700',
    };
  }
  return {
    label: 'Meets daily reference',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    barClass: 'bg-emerald-700',
  };
}

export function NutritionalDashboard({
  typicalDietary,
  profile = INITIAL_PROFILE_VALUES,
  onBackToDietary,
  selectedDate,
  historicalRecord = null,
  historicalError = null,
  onBackToHistory,
}: NutritionalDashboardProps) {
  const isHistoricalMode = Boolean(historicalRecord || historicalError || onBackToHistory);
  const activeDate = historicalRecord?.date ?? selectedDate ?? getLocalAssessmentDateIso();
  const activeDietary = historicalRecord ? historicalRecord.meals : typicalDietary;

  const allEntries = flattenDietaryEntries(activeDietary);
  const totalFoodsCount = allEntries.length;
  const mealsWithFoodsCount = MEAL_SECTIONS.filter(
    (meal) => activeDietary[meal.key].length > 0
  ).length;

  const historicalAnalysis = historicalRecord
    ? buildHistoricalDashboardResults(historicalRecord)
    : null;

  const calculationResults = historicalAnalysis
    ? historicalAnalysis.results
    : calculateNutrientIntakes(activeDietary, getReferenceValuesForProfile(profile));

  const proteinAssessment =
    isHistoricalMode && historicalRecord
      ? evaluateProteinReference(historicalRecord.profileSnapshot)
      : evaluateProteinReference(profile);

  const activeCategoryLabel = historicalRecord
    ? historicalAnalysis?.hasMissingProfileSnapshot
      ? 'Saved profile snapshot unavailable'
      : getActiveCategoryLabel(historicalRecord.profileSnapshot)
    : getActiveCategoryLabel(profile);

  const hasAnySavedHistoricalIntake = historicalRecord
    ? NUTRIENTS.some(
        (n) =>
          typeof historicalRecord.estimatedIntakes?.[n.id] === 'number' &&
          Number.isFinite(historicalRecord.estimatedIntakes[n.id])
      )
    : false;

  const handleBack = isHistoricalMode && onBackToHistory ? onBackToHistory : onBackToDietary;

  if (isHistoricalMode && historicalError && !historicalRecord) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-1.5 text-xs font-semibold text-amber-900">
              <History className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <span>Historical Snapshot · {formatIsoDateReadable(activeDate)}</span>
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
              Historical Estimated Nutritional Overview
            </h1>
          </div>

          <button
            type="button"
            onClick={handleBack}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Nutrition History</span>
          </button>
        </div>

        <section
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50/70 p-6 text-center space-y-3"
        >
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-amber-200 bg-white text-amber-700">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Historical nutritional snapshot unavailable
          </h2>
          <p className="mx-auto max-w-lg text-sm leading-relaxed text-slate-700">
            {historicalError}
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header & Description */}
      <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {isHistoricalMode && (
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Back to Nutrition History</span>
              </button>
            )}

            <div
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-semibold ${
                isHistoricalMode
                  ? 'border-slate-300 bg-slate-100 text-slate-800'
                  : 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
              }`}
            >
              {isHistoricalMode ? (
                <History className="h-4 w-4 shrink-0 text-slate-700" aria-hidden="true" />
              ) : (
                <Calendar className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              )}
              <span>
                {isHistoricalMode
                  ? `Historical Snapshot · ${formatIsoDateReadable(activeDate)}`
                  : `Assessment Date: ${formatIsoDateReadable(activeDate)}`}
              </span>
            </div>
          </div>

          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
            {isHistoricalMode
              ? 'Historical Estimated Nutritional Overview'
              : 'Current Estimated Nutritional Overview'}
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            {isHistoricalMode
              ? `Review your preserved nutritional intake snapshot for ${formatIsoDateReadable(activeDate)} (${activeDate}).`
              : `Review how your recorded intake for ${formatIsoDateReadable(activeDate)} relates to key nutrients using traceable USDA FoodData Central CC0 reference records.`}
          </p>
        </div>

        <div className="text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap shrink-0">
          {activeDate} · {totalFoodsCount}{' '}
          {totalFoodsCount === 1 ? 'food' : 'foods'} across{' '}
          {mealsWithFoodsCount} of 4 meals
        </div>
      </div>

      {/* Incomplete / Missing Historical Snapshot Limitation Notice */}
      {isHistoricalMode && historicalRecord && historicalAnalysis?.isIncompleteSnapshot && (
        <section
          role="status"
          aria-label="Historical snapshot limitation notice"
          className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 sm:p-5"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div className="space-y-1 text-xs leading-relaxed text-amber-950">
              <p className="font-semibold">
                Incomplete historical snapshot notice
              </p>
              <p className="text-amber-900">
                {!historicalRecord.isComplete
                  ? 'This historical assessment was marked incomplete when saved. '
                  : ''}
                {historicalAnalysis.hasMissingNutrientData || historicalAnalysis.hasMissingProfileSnapshot
                  ? 'Some saved nutrient intakes, reference values, or profile assumptions are missing from this record. Unavailable fields are shown as "Data unavailable" rather than recalculated or estimated from your current profile.'
                  : 'Values shown reflect only the snapshot saved for this date.'}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Data Transparency & Dietary Estimate Limitations Notice */}
      <section
        aria-label="Important information about dietary estimates"
        className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 sm:p-5 space-y-2.5"
      >
        <div className="flex items-start gap-2.5">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <div className="space-y-1.5 text-xs leading-relaxed text-slate-700">
            <p className="font-semibold text-slate-900">
              Source-Backed Nutritional Assessment Prototype (ICMR-NIN 2020 & USDA FDC CC0)
            </p>
            <p>
              {isHistoricalMode ? 'Historical snapshot reference category applied: ' : 'Reference category applied: '}
              <strong className="text-slate-900">{activeCategoryLabel}</strong>
              {isHistoricalMode && historicalRecord?.calculationVersion
                ? ` · Calculation version ${historicalRecord.calculationVersion}. `
                : '. '}
              Regional or processed items (such as paneer, roti, and chicken) use transparently labeled FDC approximations, while unmapped traditional dishes (idli, dosa, poha, upma) are excluded from quantitative totals.
            </p>
            <p className="text-slate-600">
              <strong className="font-semibold text-slate-800">
                Dietary estimates vs. clinical deficiency:
              </strong>{' '}
              Dietary logs reflect approximate intake patterns rather than your body&apos;s actual nutrient status. Portion sizes, cooking preparation, absorption efficiency, and lifestyle factors vary widely. An intake estimate below a reference value indicates dietary pattern observation, not a clinical deficiency or medical diagnosis.
            </p>
            <p className="text-[11px] text-slate-500">
              {getReferenceSourceNote()}
            </p>
          </div>
        </div>
      </section>

      {/* Empty State or 6 Nutrient Cards */}
      {totalFoodsCount === 0 && !hasAnySavedHistoricalIntake ? (
        <section className="rounded-xl border border-slate-200 bg-slate-50/50 p-6 sm:p-8 text-center space-y-4">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-emerald-700">
            <Utensils className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="mx-auto max-w-md space-y-1.5">
            <h2 className="font-display text-base font-semibold text-slate-900">
              {isHistoricalMode
                ? 'No historical meal or nutrient snapshot data recorded for this date'
                : 'No typical-day foods recorded yet'}
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              {isHistoricalMode
                ? `The saved record for ${formatIsoDateReadable(activeDate)} (${activeDate}) does not contain logged foods or nutrient intake values.`
                : 'Add foods to your typical eating habits on Step 2 to see estimated nutrient totals and contributing food sources.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 whitespace-nowrap cursor-pointer"
            >
              <span>
                {isHistoricalMode ? 'Back to Nutrition History' : 'Add typical-day foods'}
              </span>
            </button>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {NUTRIENTS.map((nutrient) => {
            const calc = calculationResults[nutrient.id];
            const hasIntake = calc && calc.estimatedIntake !== null;
            const percentage = calc?.percentageOfReference ?? null;
            const progressWidth = percentage !== null ? Math.min(percentage, 100) : 0;
            const isProteinCard = nutrient.id === 'protein';
            const isUnsupportedProtein =
              isProteinCard &&
              (calc?.referenceValue === null || calc?.referenceValue === undefined) &&
              proteinAssessment.status === 'unsupported';
            const isMissingWeightProtein =
              isProteinCard &&
              (calc?.referenceValue === null || calc?.referenceValue === undefined) &&
              proteinAssessment.status === 'missing-weight';

            const gapIndicator = isUnsupportedProtein
              ? {
                  label: 'Unsupported population',
                  badgeClass: 'border-amber-200 bg-amber-50 text-amber-900',
                  barClass: 'bg-slate-300',
                }
              : getNutritionalGapIndicator(percentage);

            return (
              <article
                key={nutrient.id}
                aria-labelledby={`nutrient-title-${nutrient.id}`}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 space-y-4"
              >
                <div className="space-y-4">
                  {/* Card Header: Nutrient Name & Unit */}
                  <div className="flex items-baseline justify-between gap-3 border-b border-slate-100 pb-3">
                    <h2
                      id={`nutrient-title-${nutrient.id}`}
                      className="font-display text-base font-semibold text-slate-900"
                    >
                      {nutrient.name}
                    </h2>
                    <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                      Unit: {nutrient.unitName} ({nutrient.unitSymbol})
                    </span>
                  </div>

                  {/* Estimated Intake & Reference Value */}
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-medium text-slate-500">
                          Estimated intake
                        </span>
                        <span className="text-sm font-semibold text-slate-800 tabular-nums">
                          {hasIntake
                            ? `${calc.estimatedIntake} ${nutrient.unitSymbol}`
                            : 'Data unavailable'}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${gapIndicator.badgeClass}`}
                      >
                        {gapIndicator.label}
                      </span>
                    </div>

                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-medium text-slate-500">
                        Applicable reference value (ICMR-NIN 2020 · {activeCategoryLabel})
                      </span>
                      {isProteinCard ? (
                        <div className="space-y-1">
                          <span className="block text-xs text-slate-700 tabular-nums">
                            {calc?.referenceValue !== null && calc?.referenceValue !== undefined
                              ? isHistoricalMode
                                ? `${calc.referenceValue} ${nutrient.unitSymbol} (Saved snapshot reference)`
                                : `${calc.referenceValue} ${nutrient.unitSymbol} (${proteinAssessment.basisLabel})`
                              : isUnsupportedProtein
                                ? `${proteinAssessment.basisLabel} — target not assigned`
                                : isMissingWeightProtein
                                  ? 'Body weight required (0.83 g/kg/day)'
                                  : 'Reference value unavailable'}
                          </span>
                          {(calc?.referenceValue === null ||
                            calc?.referenceValue === undefined ||
                            !isHistoricalMode ||
                            calc.referenceValue === proteinAssessment.value) && (
                            <p className="text-[11px] leading-relaxed text-slate-500">
                              {proteinAssessment.assumptionNote} {proteinAssessment.limitationNote}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-700 tabular-nums">
                          {calc?.referenceValue !== null && calc?.referenceValue !== undefined
                            ? `${calc.referenceValue} ${nutrient.unitSymbol} (Adult RDA/AI)`
                            : 'Reference value unavailable'}
                        </span>
                      )}
                    </div>

                    {/* Progress Indicator */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span>Reference progress</span>
                        <span className="tabular-nums font-medium text-slate-700">
                          {percentage !== null
                            ? `${percentage}% of reference`
                            : isUnsupportedProtein
                              ? 'Unsupported population'
                              : isMissingWeightProtein
                                ? 'Weight required'
                                : 'Data unavailable'}
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={`${nutrient.name} reference progress`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={progressWidth}
                        aria-valuetext={
                          percentage !== null
                            ? `${percentage}% of reference`
                            : isUnsupportedProtein
                              ? 'Unsupported population'
                              : isMissingWeightProtein
                                ? 'Weight required'
                                : 'Data unavailable'
                        }
                        className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
                      >
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${gapIndicator.barClass}`}
                          style={{ width: `${progressWidth}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Brief Explanation */}
                  <p className="text-xs leading-relaxed text-slate-600">
                    {nutrient.explanation}
                  </p>
                </div>

                {/* Contributing Food Sources & Unmapped Items */}
                <div className="space-y-2.5 border-t border-slate-100 pt-3.5">
                  <p className="text-xs font-semibold text-slate-800">
                    Food sources contributing to the estimate
                  </p>

                  {calc && calc.contributingFoods.length > 0 ? (
                    <ul className="space-y-1.5">
                      {calc.contributingFoods.map((food) => {
                        const comp = lookupFoodComposition(food.name);
                        return (
                          <li
                            key={food.id}
                            className="flex flex-col text-xs py-1 border-b border-slate-50 last:border-0"
                          >
                            <div className="flex items-baseline justify-between gap-3">
                              <span className="font-medium text-emerald-900">
                                {food.name}
                              </span>
                              <span className="text-slate-500 text-right tabular-nums">
                                {food.portion} ({food.grams}g) · {food.mealLabel}
                                {food.amountContributed !== null && (
                                  <span className="text-emerald-700 font-medium ml-1.5">
                                    ( +{food.amountContributed}{nutrient.unitSymbol} )
                                  </span>
                                )}
                              </span>
                            </div>
                            {comp?.notes && (
                              <span className="text-[10px] text-amber-700 italic">
                                Note: {comp.notes}
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  ) : hasIntake && calc.estimatedIntake! > 0 && isHistoricalMode ? (
                    <p className="text-xs text-slate-500">
                      Estimated total ({calc.estimatedIntake} {nutrient.unitSymbol}) is preserved from your saved snapshot; per-food contribution breakdown is unavailable.
                    </p>
                  ) : (
                    <p className="text-xs text-slate-500">
                      {isHistoricalMode
                        ? `None of the mapped foods recorded on ${formatIsoDateReadable(activeDate)} are key sources of ${nutrient.name}.`
                        : `None of the mapped foods recorded in your typical day are key sources of ${nutrient.name}.`}
                    </p>
                  )}

                  {calc && calc.unmappedFoods.length > 0 && (
                    <div className="rounded-lg bg-amber-50/70 border border-amber-200/80 p-2.5 text-[11px] text-amber-900 space-y-1">
                      <p className="font-semibold">Unmapped traditional items excluded from totals:</p>
                      <p className="text-amber-800">
                        {calc.unmappedFoods.map((f) => `${f.name} (${f.portion}, ${f.mealLabel})`).join('; ')} — requires standardized recipe composition data.
                      </p>
                    </div>
                  )}

                  {nutrient.sourceNote && (
                    <p className="text-[11px] leading-relaxed text-slate-400">
                      {nutrient.sourceNote}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Footer Navigation */}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-200/80 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>
            {isHistoricalMode ? 'Back to Nutrition History' : 'Back to Dietary Assessment'}
          </span>
        </button>

        <p className="text-xs text-slate-500">
          {isHistoricalMode
            ? `Viewing read-only historical snapshot for ${activeDate}. Current-day edits do not alter this record.`
            : 'Calculations update automatically when editing foods on Step 2.'}
        </p>
      </div>
    </div>
  );
}

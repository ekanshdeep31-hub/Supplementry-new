import { ArrowLeft, Calendar, Info, Utensils } from 'lucide-react';
import { DietaryAssessmentState, MEAL_SECTIONS } from '../types/dietary';
import { NUTRIENTS, flattenDietaryEntries } from '../types/nutrients';
import { UserProfileFormValues, INITIAL_PROFILE_VALUES } from '../types/profile';
import { calculateNutrientIntakes } from '../services/nutritionService';
import { getReferenceValuesForProfile, getReferenceSourceNote, getActiveCategoryLabel } from '../services/referenceService';
import { lookupFoodComposition } from '../data/foodComposition';
import { formatIsoDateReadable, getLocalAssessmentDateIso } from '../utils/validation';

interface NutritionalDashboardProps {
  typicalDietary: DietaryAssessmentState;
  profile?: UserProfileFormValues;
  onBackToDietary: () => void;
  selectedDate?: string;
}

export function NutritionalDashboard({
  typicalDietary,
  profile = INITIAL_PROFILE_VALUES,
  onBackToDietary,
  selectedDate,
}: NutritionalDashboardProps) {
  const activeDate = selectedDate ?? getLocalAssessmentDateIso();
  const allEntries = flattenDietaryEntries(typicalDietary);
  const totalFoodsCount = allEntries.length;
  const mealsWithFoodsCount = MEAL_SECTIONS.filter(
    (meal) => typicalDietary[meal.key].length > 0
  ).length;

  const referenceValues = getReferenceValuesForProfile(profile);
  const calculationResults = calculateNutrientIntakes(typicalDietary, referenceValues);
  const activeCategoryLabel = getActiveCategoryLabel(profile);

  return (
    <div className="space-y-8">
      {/* Header & Description */}
      <div className="flex flex-col gap-3 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-1.5 text-xs font-semibold text-emerald-800">
            <Calendar className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            <span>Assessment Date: {formatIsoDateReadable(activeDate)}</span>
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Estimated nutritional overview
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            Review how your recorded intake for {formatIsoDateReadable(activeDate)} relates to key nutrients using traceable USDA FoodData Central CC0 reference records.
          </p>
        </div>

        <div className="text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap shrink-0">
          {activeDate} · {totalFoodsCount}{' '}
          {totalFoodsCount === 1 ? 'food' : 'foods'} across{' '}
          {mealsWithFoodsCount} of 4 meals
        </div>
      </div>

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
              Reference category applied: <strong className="text-slate-900">{activeCategoryLabel}</strong>. Regional or processed items (such as paneer, roti, and chicken) use transparently labeled FDC approximations, while unmapped traditional dishes (idli, dosa, poha, upma) are excluded from quantitative totals.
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
      {totalFoodsCount === 0 ? (
        <section className="rounded-xl border border-slate-200 bg-slate-50/50 p-6 sm:p-8 text-center space-y-4">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-emerald-700">
            <Utensils className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="mx-auto max-w-md space-y-1.5">
            <h2 className="font-display text-base font-semibold text-slate-900">
              No typical-day foods recorded yet
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Add foods to your typical eating habits on Step 2 to see estimated nutrient totals and contributing food sources.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onBackToDietary}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 whitespace-nowrap cursor-pointer"
            >
              <span>Add typical-day foods</span>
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

                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-medium text-slate-500">
                        Applicable reference value (ICMR-NIN 2020 · {activeCategoryLabel})
                      </span>
                      <span className="text-xs text-slate-700 tabular-nums">
                        {calc?.referenceValue !== null && calc?.referenceValue !== undefined
                          ? `${calc.referenceValue} ${nutrient.unitSymbol} (Adult RDA/AI)`
                          : 'Reference value unavailable'}
                      </span>
                    </div>

                    {/* Progress Indicator */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span>Reference progress</span>
                        <span className="tabular-nums font-medium text-slate-700">
                          {percentage !== null ? `${percentage}% of reference` : 'Data unavailable'}
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={`${nutrient.name} reference progress`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={progressWidth}
                        aria-valuetext={
                          percentage !== null ? `${percentage}% of reference` : 'Data unavailable'
                        }
                        className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
                      >
                        <div
                          className="h-full rounded-full bg-emerald-700 transition-all duration-300"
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
                  ) : (
                    <p className="text-xs text-slate-500">
                      None of the mapped foods recorded in your typical day are key sources of {nutrient.name}.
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

      {/* Footer Navigation Back to Screen 2 */}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-200/80 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBackToDietary}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Dietary Assessment</span>
        </button>

        <p className="text-xs text-slate-500">
          Calculations update automatically when editing foods on Step 2.
        </p>
      </div>
    </div>
  );
}

import { ArrowLeft, Info, Utensils } from 'lucide-react';
import { DietaryAssessmentState, MEAL_SECTIONS } from '../types/dietary';
import {
  NUTRIENTS,
  flattenDietaryEntries,
  getContributingFoodsForNutrient,
} from '../types/nutrients';

interface NutritionalDashboardProps {
  typicalDietary: DietaryAssessmentState;
  onBackToDietary: () => void;
}

export function NutritionalDashboard({
  typicalDietary,
  onBackToDietary,
}: NutritionalDashboardProps) {
  const allEntries = flattenDietaryEntries(typicalDietary);
  const totalFoodsCount = allEntries.length;
  const mealsWithFoodsCount = MEAL_SECTIONS.filter(
    (meal) => typicalDietary[meal.key].length > 0
  ).length;

  return (
    <div className="space-y-8">
      {/* Header & Description */}
      <div className="flex flex-col gap-3 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Estimated nutritional overview
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            Review how your typical eating habits relate to key nutrients.
          </p>
        </div>

        <div className="text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap shrink-0">
          Typical day · {totalFoodsCount}{' '}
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
              Validated food composition dataset not yet connected
            </p>
            <p>
              Quantified nutrient totals and personalised reference values are
              not calculated here because a validated food composition dataset
              is not connected yet. The cards below highlight foods from your
              typical-day entries that are commonly associated with each
              nutrient.
            </p>
            <p className="text-slate-600">
              <strong className="font-semibold text-slate-800">
                Dietary estimates vs. clinical deficiency:
              </strong>{' '}
              Dietary logs reflect approximate eating patterns rather than your
              body&apos;s actual nutrient status. Portion sizes, cooking
              methods, nutrient absorption, and non-food factors (such as
              sunlight for Vitamin D) vary widely, so dietary estimates cannot
              diagnose a deficiency or determine supplement dosages.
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
              Add foods to your typical eating habits on Step 2 to see which
              food sources contribute to each nutrient.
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
            const { matchedFoods, customFoods } =
              getContributingFoodsForNutrient(typicalDietary, nutrient);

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
                      <span className="text-sm font-semibold text-slate-800">
                        Nutritional calculation not yet available
                      </span>
                    </div>

                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-medium text-slate-500">
                        Applicable reference value
                      </span>
                      <span className="text-xs text-slate-600">
                        Not available without validated dietary reference
                        dataset
                      </span>
                    </div>

                    {/* Progress Indicator */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span>Reference progress</span>
                        <span className="tabular-nums">Pending dataset</span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={`${nutrient.name} reference progress`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={0}
                        aria-valuetext="Nutritional calculation not yet available"
                        className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
                      >
                        <div className="h-full w-0 rounded-full bg-emerald-700" />
                      </div>
                    </div>
                  </div>

                  {/* Brief Explanation */}
                  <p className="text-xs leading-relaxed text-slate-600">
                    {nutrient.explanation}
                  </p>
                </div>

                {/* Contributing Food Sources from Screen 2 */}
                <div className="space-y-2 border-t border-slate-100 pt-3.5">
                  <p className="text-xs font-semibold text-slate-800">
                    Food sources contributing to the estimate
                  </p>

                  {matchedFoods.length > 0 ? (
                    <ul className="space-y-1.5">
                      {matchedFoods.map((food) => (
                        <li
                          key={food.id}
                          className="flex items-baseline justify-between gap-3 text-xs"
                        >
                          <span className="font-medium text-emerald-900">
                            {food.name}
                          </span>
                          <span className="text-slate-500 text-right">
                            {food.portion} · {food.mealLabel}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">
                      None of the standard foods recorded in your typical day
                      are key sources of {nutrient.name}.
                    </p>
                  )}

                  {customFoods.length > 0 && (
                    <p className="text-xs text-slate-500">
                      Custom entries logged (
                      {customFoods.map((f) => f.name).join(', ')}) — nutrient
                      mapping unavailable without a food composition dataset.
                    </p>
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
          Updates automatically whenever you edit foods on Step 2.
        </p>
      </div>
    </div>
  );
}

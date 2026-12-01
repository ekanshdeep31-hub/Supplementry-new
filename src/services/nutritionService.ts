import { DietaryAssessmentState, MEAL_SECTIONS } from '../types/dietary';
import { NUTRIENTS, NutrientId } from '../types/nutrients';
import {
  resolveFoodPortionWeight,
  lookupFoodComposition,
} from '../data/foodComposition';
import { evaluateProteinReference } from './referenceService';
import type { DailyNutritionRecord } from './userDataService';

export interface NutrientCalculationResult {
  nutrientId: NutrientId;
  estimatedIntake: number | null; // null if unmapped / missing data
  referenceValue: number | null;
  percentageOfReference: number | null; // null if missing intake or reference
  isSupported: boolean;
  contributingFoods: {
    id: string;
    name: string;
    portion: string;
    mealLabel: string;
    grams: number;
    amountContributed: number | null;
  }[];
  unmappedFoods: {
    id: string;
    name: string;
    portion: string;
    mealLabel: string;
  }[];
}

export interface HistoricalDashboardResults {
  results: Record<NutrientId, NutrientCalculationResult>;
  hasMissingNutrientData: boolean;
  hasMissingProfileSnapshot: boolean;
  isIncompleteSnapshot: boolean;
}

export function calculateNutrientIntakes(
  typicalDietary: DietaryAssessmentState,
  referenceValues: Record<NutrientId, number | null>
): Record<NutrientId, NutrientCalculationResult> {
  const nutrientIds: NutrientId[] = [
    'protein',
    'fibre',
    'calcium',
    'iron',
    'vitaminB12',
    'vitaminD',
  ];

  const results = {} as Record<NutrientId, NutrientCalculationResult>;

  for (const nutrientId of nutrientIds) {
    let totalIntake = 0;
    let hasValidData = false;
    const contributingFoods: NutrientCalculationResult['contributingFoods'] = [];
    const unmappedFoods: NutrientCalculationResult['unmappedFoods'] = [];

    for (const meal of MEAL_SECTIONS) {
      const entries = typicalDietary[meal.key] || [];
      for (const entry of entries) {
        const composition = lookupFoodComposition(entry.name);
        const baseWeight = resolveFoodPortionWeight(entry.name, entry.portion);

        if (!composition || !composition.isMapped) {
          unmappedFoods.push({
            id: entry.id,
            name: entry.name,
            portion: entry.portion,
            mealLabel: meal.label,
          });
          continue;
        }

        const nutrientPer100g = composition.nutrientsPer100g[nutrientId];
        if (typeof nutrientPer100g === 'number') {
          hasValidData = true;
          const contributed = (baseWeight / 100) * nutrientPer100g;
          totalIntake += contributed;
          contributingFoods.push({
            id: entry.id,
            name: entry.name,
            portion: entry.portion,
            mealLabel: meal.label,
            grams: baseWeight,
            amountContributed: Number(contributed.toFixed(1)),
          });
        }
      }
    }

    const refVal = referenceValues[nutrientId] ?? null;
    const estimatedIntake = hasValidData ? Number(totalIntake.toFixed(1)) : null;
    const percentageOfReference =
      estimatedIntake !== null && refVal !== null && refVal > 0
        ? Math.round((estimatedIntake / refVal) * 100)
        : null;

    results[nutrientId] = {
      nutrientId,
      estimatedIntake,
      referenceValue: refVal,
      percentageOfReference,
      isSupported: hasValidData,
      contributingFoods,
      unmappedFoods,
    };
  }

  return results;
}

/**
 * Builds NutritionalDashboard calculation results for a saved historical record.
 * Strictly preserves the saved estimatedIntakes and referenceValues from the
 * historical snapshot rather than recalculating or using current profile settings.
 */
export function buildHistoricalDashboardResults(
  record: DailyNutritionRecord
): HistoricalDashboardResults {
  const emptyRefs = {} as Record<NutrientId, number | null>;
  for (const nutrient of NUTRIENTS) {
    const rawRef = record.referenceValues?.[nutrient.id];
    emptyRefs[nutrient.id] =
      typeof rawRef === 'number' && Number.isFinite(rawRef) ? rawRef : null;
  }

  // Extract per-food contribution & unmapped food metadata strictly from the historical record's meals
  const mealBreakdown = calculateNutrientIntakes(record.meals, emptyRefs);

  const results = {} as Record<NutrientId, NutrientCalculationResult>;
  let hasMissingNutrientData = false;

  const snapshotProteinEval = record.profileSnapshot
    ? evaluateProteinReference(record.profileSnapshot)
    : null;

  for (const nutrient of NUTRIENTS) {
    const nutrientId = nutrient.id;
    const rawIntake = record.estimatedIntakes?.[nutrientId];
    const savedIntake =
      typeof rawIntake === 'number' && Number.isFinite(rawIntake)
        ? rawIntake
        : null;
    const savedReference = emptyRefs[nutrientId];

    const isIntentionalNullProteinTarget =
      nutrientId === 'protein' &&
      savedReference === null &&
      (snapshotProteinEval?.status === 'unsupported' ||
        snapshotProteinEval?.status === 'missing-weight');

    if (savedIntake === null || (savedReference === null && !isIntentionalNullProteinTarget)) {
      hasMissingNutrientData = true;
    }

    const percentageOfReference =
      savedIntake !== null && savedReference !== null && savedReference > 0
        ? Math.round((savedIntake / savedReference) * 100)
        : null;

    const breakdown = mealBreakdown[nutrientId];

    results[nutrientId] = {
      nutrientId,
      estimatedIntake: savedIntake,
      referenceValue: savedReference,
      percentageOfReference,
      isSupported: savedIntake !== null,
      contributingFoods:
        savedIntake !== null ? breakdown.contributingFoods : [],
      unmappedFoods: breakdown.unmappedFoods,
    };
  }

  const hasMissingProfileSnapshot =
    !record.profileSnapshot ||
    (!record.profileSnapshot.activityLevel &&
      !record.profileSnapshot.sexReference);

  return {
    results,
    hasMissingNutrientData,
    hasMissingProfileSnapshot,
    isIncompleteSnapshot:
      !record.isComplete || hasMissingNutrientData || hasMissingProfileSnapshot,
  };
}

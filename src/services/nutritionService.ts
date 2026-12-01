import { DietaryAssessmentState, MEAL_SECTIONS } from '../types/dietary';
import { NutrientId } from '../types/nutrients';
import {
  resolveFoodPortionWeight,
  lookupFoodComposition,
} from '../data/foodComposition';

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

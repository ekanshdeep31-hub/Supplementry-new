import { DietaryAssessmentState, FoodEntry, MEAL_SECTIONS } from './dietary';

export type NutrientId =
  | 'protein'
  | 'fibre'
  | 'vitaminB12'
  | 'vitaminD'
  | 'calcium'
  | 'iron';

export interface NutrientDefinition {
  id: NutrientId;
  name: string;
  unitName: string;
  unitSymbol: string;
  explanation: string;
  associatedFoods: string[];
  sourceNote?: string;
}

export interface ContributingFoodMatch {
  id: string;
  name: string;
  portion: string;
  mealLabel: string;
}

export const NUTRIENTS: NutrientDefinition[] = [
  {
    id: 'protein',
    name: 'Protein',
    unitName: 'grams',
    unitSymbol: 'g',
    explanation:
      'Supports muscle maintenance, tissue repair, enzymes, and immune function across daily body processes.',
    associatedFoods: [
      'Dal',
      'Paneer',
      'Milk',
      'Curd',
      'Eggs',
      'Chicken',
      'Fish',
      'Nuts',
      'Idli',
      'Dosa',
      'Roti / Chapati',
    ],
  },
  {
    id: 'fibre',
    name: 'Fibre',
    unitName: 'grams',
    unitSymbol: 'g',
    explanation:
      'Plant-derived carbohydrate that supports digestive regularity, gut health, and balanced post-meal satiety.',
    associatedFoods: [
      'Vegetables',
      'Fruits',
      'Dal',
      'Poha',
      'Upma',
      'Roti / Chapati',
      'Nuts',
      'Idli',
      'Dosa',
    ],
  },
  {
    id: 'vitaminB12',
    name: 'Vitamin B12',
    unitName: 'micrograms',
    unitSymbol: 'µg',
    explanation:
      'Essential for red blood cell formation, DNA synthesis, and normal nervous system function.',
    associatedFoods: ['Milk', 'Curd', 'Paneer', 'Eggs', 'Chicken', 'Fish'],
    sourceNote:
      'Unfortified plant foods do not naturally contain Vitamin B12.',
  },
  {
    id: 'vitaminD',
    name: 'Vitamin D',
    unitName: 'micrograms',
    unitSymbol: 'µg',
    explanation:
      'Helps the body absorb calcium and maintain bone health; primarily obtained through sunlight exposure alongside limited dietary sources.',
    associatedFoods: ['Eggs', 'Fish', 'Milk'],
    sourceNote:
      'Most unfortified foods contain minimal Vitamin D; sunlight exposure plays a primary role.',
  },
  {
    id: 'calcium',
    name: 'Calcium',
    unitName: 'milligrams',
    unitSymbol: 'mg',
    explanation:
      'Key mineral required for bone and tooth structure, muscle contraction, and normal nerve signaling.',
    associatedFoods: ['Milk', 'Curd', 'Paneer', 'Nuts', 'Vegetables', 'Fish'],
  },
  {
    id: 'iron',
    name: 'Iron',
    unitName: 'milligrams',
    unitSymbol: 'mg',
    explanation:
      'Essential mineral needed to form haemoglobin for oxygen transport and support cellular energy metabolism.',
    associatedFoods: [
      'Dal',
      'Vegetables',
      'Poha',
      'Roti / Chapati',
      'Eggs',
      'Chicken',
      'Fish',
      'Nuts',
    ],
  },
];

export function flattenDietaryEntries(
  dietary: DietaryAssessmentState
): (FoodEntry & { mealLabel: string })[] {
  const result: (FoodEntry & { mealLabel: string })[] = [];
  for (const meal of MEAL_SECTIONS) {
    for (const entry of dietary[meal.key]) {
      result.push({
        ...entry,
        mealLabel: meal.label,
      });
    }
  }
  return result;
}

export function getContributingFoodsForNutrient(
  dietary: DietaryAssessmentState,
  nutrient: NutrientDefinition
): {
  matchedFoods: ContributingFoodMatch[];
  customFoods: ContributingFoodMatch[];
} {
  const allEntries = flattenDietaryEntries(dietary);
  const associatedSet = new Set(
    nutrient.associatedFoods.map((name) => name.toLowerCase())
  );

  const matchedFoods: ContributingFoodMatch[] = [];
  const customFoods: ContributingFoodMatch[] = [];

  for (const entry of allEntries) {
    if (entry.isCustom) {
      customFoods.push({
        id: entry.id,
        name: entry.name,
        portion: entry.portion,
        mealLabel: entry.mealLabel,
      });
    } else if (associatedSet.has(entry.name.toLowerCase())) {
      matchedFoods.push({
        id: entry.id,
        name: entry.name,
        portion: entry.portion,
        mealLabel: entry.mealLabel,
      });
    }
  }

  return { matchedFoods, customFoods };
}

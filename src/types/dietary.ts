export type MealType = 'breakfast' | 'lunch' | 'eveningSnacks' | 'dinner';

export const MAX_FOOD_ENTRIES_PER_MEAL = 12;

export type StandardPortion =
  | '1 small bowl'
  | '1 medium bowl'
  | '1 large bowl'
  | '1 cup'
  | '1 glass'
  | '1 medium piece'
  | '2 pieces';

export interface FoodEntry {
  id: string;
  name: string;
  portion: StandardPortion;
  isCustom?: boolean;
}

export type DietaryAssessmentState = Record<MealType, FoodEntry[]>;

export const MAX_FOOD_ENTRIES_PER_MEAL = 12;

export interface MealSectionMeta {
  key: MealType;
  number: number;
  label: string;
  subtitle: string;
}

export interface SampleFoodItem {
  name: string;
  defaultPortion: StandardPortion;
}

export const MEAL_SECTIONS: MealSectionMeta[] = [
  {
    key: 'breakfast',
    number: 1,
    label: 'Breakfast',
    subtitle: 'Morning meal or beverages you usually have',
  },
  {
    key: 'lunch',
    number: 2,
    label: 'Lunch',
    subtitle: 'Midday meal and accompaniments',
  },
  {
    key: 'eveningSnacks',
    number: 3,
    label: 'Evening snacks',
    subtitle: 'Light snacks, fruits, nuts, or drinks between meals',
  },
  {
    key: 'dinner',
    number: 4,
    label: 'Dinner',
    subtitle: 'Evening meal before winding down',
  },
];

export const STANDARD_PORTIONS: StandardPortion[] = [
  '1 small bowl',
  '1 medium bowl',
  '1 large bowl',
  '1 cup',
  '1 glass',
  '1 medium piece',
  '2 pieces',
];

export const SAMPLE_INDIAN_FOODS: SampleFoodItem[] = [
  { name: 'Idli', defaultPortion: '2 pieces' },
  { name: 'Dosa', defaultPortion: '1 medium piece' },
  { name: 'Poha', defaultPortion: '1 medium bowl' },
  { name: 'Upma', defaultPortion: '1 medium bowl' },
  { name: 'Roti / Chapati', defaultPortion: '2 pieces' },
  { name: 'Rice', defaultPortion: '1 medium bowl' },
  { name: 'Dal', defaultPortion: '1 medium bowl' },
  { name: 'Paneer', defaultPortion: '1 small bowl' },
  { name: 'Milk', defaultPortion: '1 glass' },
  { name: 'Curd', defaultPortion: '1 small bowl' },
  { name: 'Eggs', defaultPortion: '2 pieces' },
  { name: 'Chicken', defaultPortion: '1 medium bowl' },
  { name: 'Fish', defaultPortion: '1 medium piece' },
  { name: 'Vegetables', defaultPortion: '1 medium bowl' },
  { name: 'Fruits', defaultPortion: '1 medium bowl' },
  { name: 'Nuts', defaultPortion: '1 small bowl' },
];

export const INITIAL_DIETARY_STATE: DietaryAssessmentState = {
  breakfast: [],
  lunch: [],
  eveningSnacks: [],
  dinner: [],
};

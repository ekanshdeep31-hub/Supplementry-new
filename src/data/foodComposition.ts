import { StandardPortion } from '../types/dietary';

export interface FoodCompositionRecord {
  foodName: string;
  sourceName: string;
  sourceId: string;
  preparationState: string;
  isMapped: boolean;
  notes?: string;
  foodSpecificPortions?: Partial<Record<StandardPortion, number>>;
  nutrientsPer100g: {
    protein?: number; // grams
    fibre?: number; // grams
    calcium?: number; // milligrams
    iron?: number; // milligrams
    vitaminB12?: number; // micrograms
    vitaminD?: number; // micrograms
  };
}

// Global Standard portion weight conversions in grams
export const PORTION_WEIGHTS_GRAMS: Record<StandardPortion, number> = {
  '1 small bowl': 100,
  '1 medium bowl': 200,
  '1 large bowl': 300,
  '1 cup': 240,
  '1 glass': 250,
  '1 medium piece': 60,
  '2 pieces': 120,
};

export function resolveFoodPortionWeight(foodName: string, portion: StandardPortion): number {
  const record = lookupFoodComposition(foodName);
  if (record && record.foodSpecificPortions && record.foodSpecificPortions[portion] !== undefined) {
    return record.foodSpecificPortions[portion]!;
  }
  return PORTION_WEIGHTS_GRAMS[portion] || 150;
}

// Traceable nutrient records sourced from USDA FoodData Central (CC0 / Public Domain)
export const USDA_FOOD_COMPOSITION_DATABASE: Record<string, FoodCompositionRecord> = {
  // Foundational & Traditional Items
  milk: {
    foodName: 'Milk',
    sourceName: 'USDA FoodData Central',
    sourceId: '746754',
    preparationState: 'Fluid, whole, 3.7% milk fat',
    isMapped: true,
    nutrientsPer100g: {
      protein: 3.15,
      calcium: 113,
      iron: 0.03,
      vitaminB12: 0.45,
      vitaminD: 1.0,
    },
  },
  curd: {
    foodName: 'Curd',
    sourceName: 'USDA FoodData Central',
    sourceId: '171288',
    preparationState: 'Yogurt, plain, whole milk',
    isMapped: true,
    nutrientsPer100g: {
      protein: 3.47,
      calcium: 121,
      iron: 0.05,
      vitaminB12: 0.37,
      vitaminD: 0.1,
    },
  },
  paneer: {
    foodName: 'Paneer',
    sourceName: 'USDA FoodData Central (Approximation)',
    sourceId: '173417',
    preparationState: 'Fresh cheese / Queso fresco baseline (Approximate regional equivalence)',
    isMapped: true,
    notes: 'Approximate FDC baseline; exact moisture and fat content of traditional Indian paneer may vary.',
    nutrientsPer100g: {
      protein: 18.0,
      calcium: 500,
      iron: 0.44,
      vitaminB12: 0.85,
    },
  },
  rice: {
    foodName: 'Rice',
    sourceName: 'USDA FoodData Central',
    sourceId: '168878',
    preparationState: 'White rice, long-grain, cooked',
    isMapped: true,
    nutrientsPer100g: {
      protein: 2.38,
      fibre: 0.4,
      calcium: 10,
      iron: 0.2,
    },
  },
  eggs: {
    foodName: 'Eggs',
    sourceName: 'USDA FoodData Central',
    sourceId: '172185',
    preparationState: 'Egg, whole, cooked, hard-boiled',
    isMapped: true,
    foodSpecificPortions: {
      '1 medium piece': 50, // standard edible portion per single large egg
      '2 pieces': 100, // 2 eggs
      '1 small bowl': 100,
    },
    nutrientsPer100g: {
      protein: 12.6,
      calcium: 50,
      iron: 1.75,
      vitaminB12: 1.11,
      vitaminD: 2.0,
    },
  },
  chicken: {
    foodName: 'Chicken',
    sourceName: 'USDA FoodData Central (Approximation)',
    sourceId: '171077',
    preparationState: 'Chicken, breast, meat only, cooked, roasted (Generic poultry baseline)',
    isMapped: true,
    notes: 'Approximate FDC baseline; culinary preparation and curry gravies add variable fats and spices.',
    nutrientsPer100g: {
      protein: 31.0,
      calcium: 15,
      iron: 1.04,
      vitaminB12: 0.34,
      vitaminD: 0.1,
    },
  },
  'roti / chapati': {
    foodName: 'Roti / Chapati',
    sourceName: 'USDA FoodData Central (Approximation)',
    sourceId: '170670',
    preparationState: 'Whole wheat flatbread baseline (Approximate regional equivalence)',
    isMapped: true,
    notes: 'Approximate FDC baseline; traditional home-rolled flatbread dimensions and ghee application vary.',
    foodSpecificPortions: {
      '1 medium piece': 40,
      '2 pieces': 80,
    },
    nutrientsPer100g: {
      protein: 8.5,
      fibre: 7.0,
      calcium: 25,
      iron: 2.5,
    },
  },

  // Specific Fruit Choices (USDA FDC CC0 with food-specific weights)
  apple: {
    foodName: 'Apple',
    sourceName: 'USDA FoodData Central',
    sourceId: '173947',
    preparationState: 'Apples, raw, with skin',
    isMapped: true,
    foodSpecificPortions: {
      '1 medium piece': 150, // 150g edible portion per medium apple
      '1 small bowl': 120,
    },
    nutrientsPer100g: {
      protein: 0.26,
      fibre: 2.4,
      calcium: 6,
      iron: 0.12,
    },
  },
  banana: {
    foodName: 'Banana',
    sourceName: 'USDA FoodData Central',
    sourceId: '173944',
    preparationState: 'Bananas, raw',
    isMapped: true,
    foodSpecificPortions: {
      '1 medium piece': 120, // 120g edible portion per medium banana
      '1 small bowl': 100,
    },
    nutrientsPer100g: {
      protein: 1.09,
      fibre: 2.6,
      calcium: 5,
      iron: 0.26,
    },
  },
  orange: {
    foodName: 'Orange',
    sourceName: 'USDA FoodData Central',
    sourceId: '169097',
    preparationState: 'Oranges, raw, all commercial varieties',
    isMapped: true,
    foodSpecificPortions: {
      '1 medium piece': 130, // 130g edible portion per medium orange
    },
    nutrientsPer100g: {
      protein: 0.94,
      fibre: 2.4,
      calcium: 43,
      iron: 0.1,
    },
  },
  papaya: {
    foodName: 'Papaya',
    sourceName: 'USDA FoodData Central',
    sourceId: '173986',
    preparationState: 'Papayas, raw',
    isMapped: true,
    foodSpecificPortions: {
      '1 medium piece': 150,
    },
    nutrientsPer100g: {
      protein: 0.47,
      fibre: 1.7,
      calcium: 20,
      iron: 0.25,
    },
  },
  guava: {
    foodName: 'Guava',
    sourceName: 'USDA FoodData Central',
    sourceId: '173945',
    preparationState: 'Guavas, common, raw',
    isMapped: true,
    foodSpecificPortions: {
      '1 medium piece': 100,
    },
    nutrientsPer100g: {
      protein: 2.55,
      fibre: 5.4,
      calcium: 18,
      iron: 0.26,
    },
  },
  mango: {
    foodName: 'Mango',
    sourceName: 'USDA FoodData Central',
    sourceId: '169047',
    preparationState: 'Mangoes, raw',
    isMapped: true,
    foodSpecificPortions: {
      '1 medium piece': 150,
    },
    nutrientsPer100g: {
      protein: 0.82,
      fibre: 1.6,
      calcium: 11,
      iron: 0.16,
    },
  },

  // Specific Vegetable Choices (USDA FDC CC0)
  spinach: {
    foodName: 'Spinach',
    sourceName: 'USDA FoodData Central',
    sourceId: '11457',
    preparationState: 'Spinach, cooked, boiled, drained, without salt',
    isMapped: true,
    nutrientsPer100g: {
      protein: 2.97,
      fibre: 2.4,
      calcium: 136,
      iron: 3.57,
    },
  },
  carrot: {
    foodName: 'Carrot',
    sourceName: 'USDA FoodData Central',
    sourceId: '170393',
    preparationState: 'Carrots, cooked, boiled, drained, without salt',
    isMapped: true,
    nutrientsPer100g: {
      protein: 0.93,
      fibre: 3.0,
      calcium: 30,
      iron: 0.44,
    },
  },
  tomato: {
    foodName: 'Tomato',
    sourceName: 'USDA FoodData Central',
    sourceId: '170457',
    preparationState: 'Tomatoes, cooked, boiled',
    isMapped: true,
    nutrientsPer100g: {
      protein: 1.05,
      fibre: 1.5,
      calcium: 12,
      iron: 0.35,
    },
  },
  broccoli: {
    foodName: 'Broccoli',
    sourceName: 'USDA FoodData Central',
    sourceId: '11090',
    preparationState: 'Broccoli, cooked, boiled, drained, without salt',
    isMapped: true,
    nutrientsPer100g: {
      protein: 2.38,
      fibre: 3.3,
      calcium: 47,
      iron: 0.73,
    },
  },
  cauliflower: {
    foodName: 'Cauliflower',
    sourceName: 'USDA FoodData Central',
    sourceId: '11094',
    preparationState: 'Cauliflower, cooked, boiled, drained, without salt',
    isMapped: true,
    nutrientsPer100g: {
      protein: 1.92,
      fibre: 2.3,
      calcium: 20,
      iron: 0.44,
    },
  },

  // Specific Nut Choices (USDA FDC CC0) - 30g handful serving weight
  almonds: {
    foodName: 'Almonds',
    sourceName: 'USDA FoodData Central',
    sourceId: '170567',
    preparationState: 'Almonds, dry roasted',
    isMapped: true,
    foodSpecificPortions: {
      '1 small bowl': 30, // handful / small serving
      '1 medium bowl': 60,
    },
    nutrientsPer100g: {
      protein: 21.1,
      fibre: 10.9,
      calcium: 268,
      iron: 3.0,
    },
  },
  walnuts: {
    foodName: 'Walnuts',
    sourceName: 'USDA FoodData Central',
    sourceId: '170187',
    preparationState: 'Walnuts, english',
    isMapped: true,
    foodSpecificPortions: {
      '1 small bowl': 30, // handful / small serving
      '1 medium bowl': 60,
    },
    nutrientsPer100g: {
      protein: 15.2,
      fibre: 6.7,
      calcium: 98,
      iron: 2.91,
    },
  },
  cashews: {
    foodName: 'Cashews',
    sourceName: 'USDA FoodData Central',
    sourceId: '170160',
    preparationState: 'Cashew nuts, dry roasted',
    isMapped: true,
    foodSpecificPortions: {
      '1 small bowl': 30,
      '1 medium bowl': 60,
    },
    nutrientsPer100g: {
      protein: 18.2,
      fibre: 3.3,
      calcium: 38,
      iron: 6.68,
    },
  },
  peanuts: {
    foodName: 'Peanuts',
    sourceName: 'USDA FoodData Central',
    sourceId: '172430',
    preparationState: 'Peanuts, all types, dry-roasted',
    isMapped: true,
    foodSpecificPortions: {
      '1 small bowl': 30,
      '1 medium bowl': 60,
    },
    nutrientsPer100g: {
      protein: 24.4,
      fibre: 8.0,
      calcium: 92,
      iron: 2.22,
    },
  },

  // Specific Dal Choices (USDA FDC CC0)
  'toor dal': {
    foodName: 'Toor dal',
    sourceName: 'USDA FoodData Central',
    sourceId: '172421',
    preparationState: 'Lentils / Pigeon peas, mature seeds, cooked, boiled, without salt',
    isMapped: true,
    nutrientsPer100g: {
      protein: 9.02,
      fibre: 7.9,
      calcium: 19,
      iron: 3.33,
      vitaminB12: 0,
    },
  },
  'moong dal': {
    foodName: 'Moong dal',
    sourceName: 'USDA FoodData Central',
    sourceId: '172425',
    preparationState: 'Mung beans, mature seeds, cooked, boiled, without salt',
    isMapped: true,
    nutrientsPer100g: {
      protein: 7.04,
      fibre: 7.6,
      calcium: 27,
      iron: 1.4,
      vitaminB12: 0,
    },
  },
  'masoor dal': {
    foodName: 'Masoor dal',
    sourceName: 'USDA FoodData Central',
    sourceId: '172420',
    preparationState: 'Lentils, pink or red, cooked, boiled, without salt',
    isMapped: true,
    nutrientsPer100g: {
      protein: 8.54,
      fibre: 7.9,
      calcium: 19,
      iron: 3.33,
      vitaminB12: 0,
    },
  },
  dal: {
    foodName: 'Dal',
    sourceName: 'USDA FoodData Central',
    sourceId: '172421',
    preparationState: 'Lentils, mature seeds, cooked, boiled, without salt (Generic baseline)',
    isMapped: true,
    nutrientsPer100g: {
      protein: 9.02,
      fibre: 7.9,
      calcium: 19,
      iron: 3.33,
      vitaminB12: 0,
    },
  },

  // Specific Fish Choices (USDA FDC CC0) - 120g per medium fillet/piece
  salmon: {
    foodName: 'Salmon',
    sourceName: 'USDA FoodData Central',
    sourceId: '173685',
    preparationState: 'Fish, salmon, chinook, cooked, dry heat',
    isMapped: true,
    foodSpecificPortions: {
      '1 medium piece': 120, // medium fillet / piece
      '2 pieces': 240,
    },
    nutrientsPer100g: {
      protein: 20.4,
      fibre: 0,
      calcium: 15,
      iron: 0.8,
      vitaminB12: 3.2,
      vitaminD: 11.0,
    },
  },
  tuna: {
    foodName: 'Tuna',
    sourceName: 'USDA FoodData Central',
    sourceId: '175165',
    preparationState: 'Fish, tuna, fresh, cooked, dry heat',
    isMapped: true,
    foodSpecificPortions: {
      '1 medium piece': 120,
      '2 pieces': 240,
    },
    nutrientsPer100g: {
      protein: 29.9,
      fibre: 0,
      calcium: 11,
      iron: 1.02,
      vitaminB12: 2.5,
      vitaminD: 1.5,
    },
  },
  tilapia: {
    foodName: 'Tilapia',
    sourceName: 'USDA FoodData Central',
    sourceId: '175163',
    preparationState: 'Fish, tilapia, cooked, dry heat',
    isMapped: true,
    foodSpecificPortions: {
      '1 medium piece': 120,
      '2 pieces': 240,
    },
    nutrientsPer100g: {
      protein: 26.2,
      fibre: 0,
      calcium: 14,
      iron: 0.69,
      vitaminB12: 1.87,
      vitaminD: 3.1,
    },
  },
  fish: {
    foodName: 'Fish',
    sourceName: 'USDA FoodData Central',
    sourceId: '173685',
    preparationState: 'Fish, finfish, cooked, dry heat (Generic baseline)',
    isMapped: true,
    foodSpecificPortions: {
      '1 medium piece': 120,
    },
    nutrientsPer100g: {
      protein: 22.0,
      calcium: 15,
      iron: 0.6,
      vitaminB12: 2.5,
      vitaminD: 5.0,
    },
  },

  // Unmapped Broad Categories & Traditional Composite Dishes
  fruits: {
    foodName: 'Fruits',
    sourceName: 'Unmapped (Broad category)',
    sourceId: 'N/A',
    preparationState: 'General fruit category (select a specific fruit for calculation)',
    isMapped: false,
    notes: 'Broad category selection; please select a specific fruit (e.g. Apple, Banana, Orange) for precise calculation.',
    nutrientsPer100g: {},
  },
  vegetables: {
    foodName: 'Vegetables',
    sourceName: 'Unmapped (Broad category)',
    sourceId: 'N/A',
    preparationState: 'General vegetable category (select a specific vegetable for calculation)',
    isMapped: false,
    notes: 'Broad category selection; please select a specific vegetable (e.g. Spinach, Carrot, Tomato) for precise calculation.',
    nutrientsPer100g: {},
  },
  nuts: {
    foodName: 'Nuts',
    sourceName: 'Unmapped (Broad category)',
    sourceId: 'N/A',
    preparationState: 'General nut category (select a specific nut type for calculation)',
    isMapped: false,
    notes: 'Broad category selection; please select a specific nut type (e.g. Almonds, Walnuts) for precise calculation.',
    nutrientsPer100g: {},
  },
  idli: {
    foodName: 'Idli',
    sourceName: 'Unmapped (Composite dish)',
    sourceId: 'N/A',
    preparationState: 'Traditional fermented rice-lentil cake (requires defined recipe quantities)',
    isMapped: false,
    notes: 'Complex composite dish; excluded from quantitative totals until standardized recipe composition data is linked.',
    nutrientsPer100g: {},
  },
  dosa: {
    foodName: 'Dosa',
    sourceName: 'Unmapped (Composite dish)',
    sourceId: 'N/A',
    preparationState: 'Traditional fermented crepe (requires defined recipe quantities)',
    isMapped: false,
    notes: 'Complex composite dish; excluded from quantitative totals until standardized recipe composition data is linked.',
    nutrientsPer100g: {},
  },
  poha: {
    foodName: 'Poha',
    sourceName: 'Unmapped (Composite dish)',
    sourceId: 'N/A',
    preparationState: 'Flattened rice preparation with seasonings (requires recipe breakdown)',
    isMapped: false,
    notes: 'Complex composite dish; excluded from quantitative totals until standardized recipe composition data is linked.',
    nutrientsPer100g: {},
  },
  upma: {
    foodName: 'Upma',
    sourceName: 'Unmapped (Composite dish)',
    sourceId: 'N/A',
    preparationState: 'Semolina savoury dish (requires recipe breakdown)',
    isMapped: false,
    notes: 'Complex composite dish; excluded from quantitative totals until standardized recipe composition data is linked.',
    nutrientsPer100g: {},
  },
};

export function lookupFoodComposition(foodName: string): FoodCompositionRecord | null {
  const normalized = foodName.toLowerCase().trim();
  if (USDA_FOOD_COMPOSITION_DATABASE[normalized]) {
    return USDA_FOOD_COMPOSITION_DATABASE[normalized];
  }
  for (const [key, record] of Object.entries(USDA_FOOD_COMPOSITION_DATABASE)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return record;
    }
  }
  return null;
}

import { StandardPortion } from '../types/dietary';

export interface FoodCompositionRecord {
  foodName: string;
  sourceName: string;
  sourceId: string;
  preparationState: string;
  isMapped: boolean;
  notes?: string;
  nutrientsPer100g: {
    protein?: number; // grams
    fibre?: number; // grams
    calcium?: number; // milligrams
    iron?: number; // milligrams
    vitaminB12?: number; // micrograms
    vitaminD?: number; // micrograms
  };
}

// Standard portion weight conversions in grams
export const PORTION_WEIGHTS_GRAMS: Record<StandardPortion, number> = {
  '1 small bowl': 100,
  '1 medium bowl': 200,
  '1 large bowl': 300,
  '1 cup': 240,
  '1 glass': 250,
  '1 medium piece': 60,
  '2 pieces': 120,
};

// Traceable nutrient records sourced from USDA FoodData Central (CC0 / Public Domain)
// Transparently labeled approximations are used for regional items lacking exact FDC single-item entries.
export const USDA_FOOD_COMPOSITION_DATABASE: Record<string, FoodCompositionRecord> = {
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
  dal: {
    foodName: 'Dal',
    sourceName: 'USDA FoodData Central',
    sourceId: '172421',
    preparationState: 'Lentils, mature seeds, cooked, boiled, without salt',
    isMapped: true,
    nutrientsPer100g: {
      protein: 9.02,
      fibre: 7.9,
      calcium: 19,
      iron: 3.33,
      vitaminB12: 0,
    },
  },
  eggs: {
    foodName: 'Eggs',
    sourceName: 'USDA FoodData Central',
    sourceId: '172185',
    preparationState: 'Egg, whole, cooked, hard-boiled',
    isMapped: true,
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
  fish: {
    foodName: 'Fish',
    sourceName: 'USDA FoodData Central',
    sourceId: '173685',
    preparationState: 'Fish, finfish, cooked, dry heat',
    isMapped: true,
    nutrientsPer100g: {
      protein: 22.0,
      calcium: 15,
      iron: 0.6,
      vitaminB12: 2.5,
      vitaminD: 5.0,
    },
  },
  vegetables: {
    foodName: 'Vegetables',
    sourceName: 'USDA FoodData Central',
    sourceId: '11457',
    preparationState: 'Spinach / mixed green vegetables, cooked, boiled',
    isMapped: true,
    nutrientsPer100g: {
      protein: 2.97,
      fibre: 2.4,
      calcium: 136,
      iron: 3.57,
    },
  },
  fruits: {
    foodName: 'Fruits',
    sourceName: 'USDA FoodData Central',
    sourceId: '173944',
    preparationState: 'Bananas, raw / fresh fruit baseline',
    isMapped: true,
    nutrientsPer100g: {
      protein: 1.09,
      fibre: 2.6,
      calcium: 5,
      iron: 0.26,
    },
  },
  nuts: {
    foodName: 'Nuts',
    sourceName: 'USDA FoodData Central',
    sourceId: '170567',
    preparationState: 'Almonds, dry roasted',
    isMapped: true,
    nutrientsPer100g: {
      protein: 21.1,
      fibre: 10.9,
      calcium: 268,
      iron: 3.0,
    },
  },
  'roti / chapati': {
    foodName: 'Roti / Chapati',
    sourceName: 'USDA FoodData Central (Approximation)',
    sourceId: '170670',
    preparationState: 'Whole wheat flatbread baseline (Approximate regional equivalence)',
    isMapped: true,
    notes: 'Approximate FDC baseline; traditional home-rolled flatbread dimensions and ghee application vary.',
    nutrientsPer100g: {
      protein: 8.5,
      fibre: 7.0,
      calcium: 25,
      iron: 2.5,
    },
  },
  // Unmapped traditional composite dishes without standardized FDC recipe records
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

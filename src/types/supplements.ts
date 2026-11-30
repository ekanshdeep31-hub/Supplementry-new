import { DietaryAssessmentState } from './dietary';
import { flattenDietaryEntries } from './nutrients';
import { UserProfileFormValues } from './profile';

export type DiscoveryNutrientId =
  | 'vitamin-d'
  | 'vitamin-b12'
  | 'iron'
  | 'calcium'
  | 'magnesium'
  | 'omega-3';

export interface NutrientDetailInfo {
  id: DiscoveryNutrientId;
  name: string;
  shortTagline: string;
  categoryLabel: string;
  whatIsIt: string;
  whyImportant: string;
  dietarySources: string[];
  absorptionFactors: string[];
  supplementForms: {
    form: string;
    overview: string;
  }[];
  evidenceAndLimitations: {
    established: string;
    uncertainOrLimited: string;
  };
  safetyConsiderations: string[];
  interactionsAndAdvice: string[];
  searchKeywords: string[];
}

export interface ProfileNutrientHighlight {
  nutrient: NutrientDetailInfo;
  contextReason: string;
  matchedFoods: string[];
}

export const DISCOVERY_NUTRIENTS: NutrientDetailInfo[] = [
  {
    id: 'vitamin-d',
    name: 'Vitamin D',
    shortTagline: 'Fat-soluble vitamin linked to calcium balance and bone support',
    categoryLabel: 'Fat-soluble vitamin',
    whatIsIt:
      'Vitamin D is a fat-soluble nutrient that functions as a hormone precursor in the body. Unlike most vitamins, the human body can produce it in the skin when exposed to ultraviolet B (UVB) sunlight.',
    whyImportant:
      'It plays an established role in helping the intestines absorb calcium and phosphorus, which supports normal bone mineralisation, muscle function, and immune signalling.',
    dietarySources: [
      'Fatty fish (such as salmon, mackerel, or sardines)',
      'Egg yolks',
      'Fortified milk, plant beverages, or fortified cereals',
      'UV-exposed mushrooms (contain modest amounts of Vitamin D2)',
    ],
    absorptionFactors: [
      'Because Vitamin D is fat-soluble, dietary and supplemental forms are better absorbed when taken alongside a meal containing some dietary fat.',
      'Skin synthesis varies substantially with sunlight exposure, time of day, clothing, sunscreen use, skin pigmentation, and indoor lifestyles.',
      'Digestive conditions affecting fat absorption can reduce uptake from food or oral supplements.',
    ],
    supplementForms: [
      {
        form: 'Cholecalciferol (Vitamin D3)',
        overview:
          'Commonly derived from lanolin or lichen (vegan-suitable options); structurally matches the form produced in human skin.',
      },
      {
        form: 'Ergocalciferol (Vitamin D2)',
        overview:
          'Plant- and fungi-derived form found in some fortified foods and vegetarian supplements.',
      },
    ],
    evidenceAndLimitations: {
      established:
        'Well-established evidence supports Vitamin D for maintaining calcium balance and addressing clinically confirmed deficiency identified through blood testing (serum 25-hydroxyvitamin D).',
      uncertainOrLimited:
        'Evidence regarding routine high-dose supplementation in adults who already have adequate Vitamin D levels for non-bone outcomes remains mixed and ongoing.',
    },
    safetyConsiderations: [
      'Because Vitamin D is stored in body fat, excessive intake over time can lead to elevated blood calcium levels (hypercalcaemia).',
      'Routine blood testing and clinician guidance help clarify whether supplementation is appropriate rather than guessing intake needs.',
    ],
    interactionsAndAdvice: [
      'May interact with certain medications including corticosteroids, weight-loss medications that block fat absorption (such as orlistat), and some anticonvulsants or thiazide diuretics.',
      'Speak with a qualified healthcare professional before supplementing if you have kidney conditions, parathyroid disorders, or granulomatous conditions.',
    ],
    searchKeywords: ['sunlight', 'bone', 'd3', 'd2', 'cholecalciferol', 'eggs', 'fish', 'milk'],
  },
  {
    id: 'vitamin-b12',
    name: 'Vitamin B12',
    shortTagline: 'Essential B-vitamin for red blood cells and nerve function',
    categoryLabel: 'Water-soluble vitamin',
    whatIsIt:
      'Vitamin B12 (cobalamin) is an essential water-soluble vitamin produced naturally by microorganisms and found primarily in animal-derived or fortified foods.',
    whyImportant:
      'It is required for normal red blood cell formation, DNA synthesis, cellular energy metabolism, and maintenance of the protective myelin sheath around nerves.',
    dietarySources: [
      'Dairy products such as milk, curd (yoghurt), and paneer',
      'Eggs, fish, poultry, and meat',
      'Fortified breakfast cereals, fortified nutritional yeast, and fortified plant milks',
    ],
    absorptionFactors: [
      'Natural food-bound B12 requires stomach acid and a protein called intrinsic factor to be absorbed in the lower small intestine.',
      'Reduced stomach acid (common with older age or long-term acid-suppressing medication) can lower absorption from whole foods.',
      'Because unfortified plant foods do not naturally contain active Vitamin B12, strictly plant-based eating patterns depend on fortified foods or professional assessment.',
    ],
    supplementForms: [
      {
        form: 'Cyanocobalamin',
        overview:
          'Widely used, shelf-stable synthetic form commonly found in fortified foods and standard oral supplements.',
      },
      {
        form: 'Methylcobalamin',
        overview:
          'A naturally occurring coenzyme form of B12 available in tablets, sublingual drops, and capsules.',
      },
      {
        form: 'Hydroxocobalamin',
        overview:
          'A form frequently used in clinical settings under medical supervision.',
      },
    ],
    evidenceAndLimitations: {
      established:
        'Strong clinical consensus supports addressing low Vitamin B12 status in individuals with inadequate intake or impaired absorption, as confirmed by laboratory evaluation.',
      uncertainOrLimited:
        'Claims that B12 supplements boost short-term energy or focus in people who already have normal B12 levels are not well supported by evidence.',
    },
    safetyConsiderations: [
      'Oral Vitamin B12 is water-soluble and generally considered low-risk at standard dietary levels, though unnecessary high doses offer no proven advantage without medical indication.',
      'B12 status can remain masked or misread alongside folate intake; medical blood work gives the clearest picture.',
    ],
    interactionsAndAdvice: [
      'Long-term use of metformin, proton pump inhibitors (PPIs), or H2 blockers can reduce Vitamin B12 absorption.',
      'Consult a healthcare provider if you experience persistent tingling, numbness, or fatigue, or if you follow a vegan diet and want tailored guidance.',
    ],
    searchKeywords: ['cobalamin', 'nerve', 'vegan', 'vegetarian', 'milk', 'curd', 'paneer', 'eggs', 'cyanocobalamin', 'methylcobalamin'],
  },
  {
    id: 'iron',
    name: 'Iron',
    shortTagline: 'Trace mineral essential for oxygen transport and haemoglobin',
    categoryLabel: 'Essential trace mineral',
    whatIsIt:
      'Iron is a trace mineral present in haemoglobin (in red blood cells) and myoglobin (in muscle cells). Dietary iron exists as haem iron (in animal foods) and non-haem iron (in plant foods and fortified grains).',
    whyImportant:
      'It enables red blood cells to carry oxygen from the lungs throughout the body and supports cellular energy production and normal cognitive and immune function.',
    dietarySources: [
      'Lentils (dal), chickpeas, kidney beans, and other pulses',
      'Dark leafy greens (such as spinach and amaranth) and flattened rice (poha)',
      'Nuts, seeds, and whole-wheat roti / chapati',
      'Fish, poultry, meat, and eggs',
    ],
    absorptionFactors: [
      'Haem iron from animal foods is absorbed more readily than non-haem iron from plant foods.',
      'Pairing plant-based iron foods with Vitamin C sources (such as lemon juice, amla, tomatoes, or citrus fruits) helps enhance non-haem iron absorption.',
      'Compounds in tea, coffee (polyphenols), phytates in unsoaked grains/legumes, and high-dose calcium taken at the exact same meal can reduce non-haem iron absorption.',
    ],
    supplementForms: [
      {
        form: 'Ferrous sulfate, ferrous fumarate, and ferrous gluconate',
        overview:
          'Traditional iron salt forms with varying percentages of elemental iron; commonly used when medically recommended.',
      },
      {
        form: 'Ferrous bisglycinate',
        overview:
          'A chelated form of iron often formulated for gentler gastrointestinal tolerability.',
      },
    ],
    evidenceAndLimitations: {
      established:
        'Iron supplementation is clearly effective for medically diagnosed iron deficiency or iron-deficiency anaemia, guided by blood tests such as ferritin and haemoglobin.',
      uncertainOrLimited:
        'Taking supplemental iron without confirmed need has no demonstrated benefit and increases the risk of side effects and iron overload.',
    },
    safetyConsiderations: [
      'Excess supplemental iron can accumulate in organs over time and cause gastrointestinal discomfort such as constipation, nausea, or dark stools.',
      'Keep all iron-containing products strictly out of reach of children, as accidental overdose is hazardous.',
    ],
    interactionsAndAdvice: [
      'Iron can significantly reduce the absorption of thyroid medications (levothyroxine), certain antibiotics (tetracyclines, fluoroquinolones), and bisphosphonates if taken together.',
      'Always seek medical evaluation and blood testing before starting iron supplements—fatigue can have many causes unrelated to iron.',
    ],
    searchKeywords: ['haemoglobin', 'ferritin', 'dal', 'poha', 'vegetables', 'roti', 'ferrous', 'vitamin c'],
  },
  {
    id: 'calcium',
    name: 'Calcium',
    shortTagline: 'Structural mineral supporting bone density and muscle signalling',
    categoryLabel: 'Major mineral',
    whatIsIt:
      'Calcium is the most abundant mineral in the human body, with roughly 99% stored in bones and teeth and the remaining fraction circulating in blood and tissues.',
    whyImportant:
      'Beyond building and maintaining bone and tooth strength, calcium is essential for muscle contraction, blood vessel function, hormone release, and nerve transmission.',
    dietarySources: [
      'Milk, curd (yoghurt), paneer, and buttermilk',
      'Calcium-rich grains and seeds such as ragi (finger millet) and sesame seeds',
      'Green leafy vegetables, nuts (such as almonds), and tofu prepared with calcium salts',
      'Small fish eaten with soft bones',
    ],
    absorptionFactors: [
      'Adequate Vitamin D status is necessary for the gut to absorb dietary calcium efficiently.',
      'The body absorbs calcium most efficiently in smaller amounts spread across meals rather than in a single large dose.',
      'Oxalates in certain greens (like raw spinach) and phytates in some whole seeds can bind calcium and lower fractional absorption.',
    ],
    supplementForms: [
      {
        form: 'Calcium carbonate',
        overview:
          'Contains a high proportion of elemental calcium by weight and generally requires stomach acid (best taken with food) for absorption.',
      },
      {
        form: 'Calcium citrate',
        overview:
          'Absorbs well with or without food and is often chosen by individuals with lower stomach acid.',
      },
    ],
    evidenceAndLimitations: {
      established:
        'Adequate total calcium intake through food (or targeted supplementation when dietary intake is persistently low) supports bone health across adulthood.',
      uncertainOrLimited:
        'Whether high-dose calcium supplements provide additional fracture protection in adults who already consume adequate dietary calcium remains debated.',
    },
    safetyConsiderations: [
      'Very high supplemental calcium intake may contribute to constipation, kidney stones in susceptible individuals, or interfere with absorption of other minerals.',
      'Dietary sources are generally preferred first when tolerated, with supplements reserved for assessed gaps.',
    ],
    interactionsAndAdvice: [
      'Calcium can interfere with absorption of levothyroxine, iron supplements, and certain antibiotics if taken at the same time.',
      'Speak with a doctor before supplementing if you have a history of kidney stones, kidney disease, or elevated blood calcium.',
    ],
    searchKeywords: ['bone', 'dairy', 'milk', 'curd', 'paneer', 'carbonate', 'citrate', 'ragi'],
  },
  {
    id: 'magnesium',
    name: 'Magnesium',
    shortTagline: 'Cofactor mineral involved in over 300 enzymatic reactions',
    categoryLabel: 'Major mineral',
    whatIsIt:
      'Magnesium is an essential macromineral distributed across bone, muscle, and soft tissues, acting as a helper cofactor for hundreds of biochemical reactions.',
    whyImportant:
      'It supports energy production, muscle relaxation and contraction, nerve signalling, blood glucose regulation, and normal protein synthesis.',
    dietarySources: [
      'Nuts and seeds (almonds, cashews, pumpkin seeds, peanuts)',
      'Legumes and pulses such as dal, chickpeas, and black beans',
      'Whole grains (whole-wheat roti, oats, brown rice, millets)',
      'Green leafy vegetables and bananas',
    ],
    absorptionFactors: [
      'The kidneys tightly regulate magnesium balance; absorption adapts upward slightly when dietary intake is low.',
      'Very high intakes of zinc or unabsorbed dietary phytates can modestly influence mineral uptake.',
      'Refining grains removes much of their natural magnesium content compared with whole-grain options.',
    ],
    supplementForms: [
      {
        form: 'Magnesium citrate',
        overview:
          'Organic salt form with generally good solubility; may draw water into the bowel at higher intakes.',
      },
      {
        form: 'Magnesium glycinate (bisglycinate)',
        overview:
          'Chelated with the amino acid glycine; commonly noted for gentle digestive tolerability.',
      },
      {
        form: 'Magnesium oxide',
        overview:
          'Dense elemental magnesium content per tablet but lower fractional intestinal absorption; often acts as an osmotic laxative.',
      },
    ],
    evidenceAndLimitations: {
      established:
        'Consistent intake of magnesium-rich whole foods supports normal neuromuscular and metabolic health.',
      uncertainOrLimited:
        'Evidence for magnesium supplements improving routine sleep quality, muscle cramps, or stress in adults without low magnesium status remains mixed and inconclusive.',
    },
    safetyConsiderations: [
      'High amounts of supplemental magnesium (especially poorly absorbed salts) frequently cause loose stools, abdominal cramping, or nausea.',
      'The kidneys clear excess magnesium; impaired kidney function greatly increases the risk of magnesium build-up.',
    ],
    interactionsAndAdvice: [
      'Can bind to and reduce absorption of bisphosphonates and certain antibiotics (such as tetracyclines and fluoroquinolones).',
      'Consult a healthcare professional before using magnesium supplements if you have kidney disease, heart block, or take diuretics or blood pressure medications.',
    ],
    searchKeywords: ['sleep', 'muscle', 'nuts', 'dal', 'whole grains', 'glycinate', 'citrate', 'oxide'],
  },
  {
    id: 'omega-3',
    name: 'Omega-3',
    shortTagline: 'Essential polyunsaturated fatty acids (ALA, EPA, and DHA)',
    categoryLabel: 'Essential fatty acids',
    whatIsIt:
      'Omega-3 fatty acids are a family of polyunsaturated fats including alpha-linolenic acid (ALA) from plant foods and eicosapentaenoic acid (EPA) and docosahexaenoic acid (DHA) primarily from marine sources.',
    whyImportant:
      'They are structural components of cell membranes—particularly in the brain and retina—and participate in cardiovascular and inflammatory signalling pathways.',
    dietarySources: [
      'Oily marine fish (such as mackerel, sardines, hilsa, or salmon) — direct sources of EPA and DHA',
      'Walnuts, flaxseeds, chia seeds, and mustard oil — plant sources of ALA',
      'Algae-based fortified foods (for plant-based DHA/EPA)',
    ],
    absorptionFactors: [
      'Taking omega-3 capsules or oils with a meal containing fat supports digestion and reduces fishy aftertaste.',
      'The human body converts plant-based ALA into EPA and DHA at a relatively low and variable rate.',
      'Polyunsaturated oils can oxidise when exposed to heat, light, or air, so proper storage matters.',
    ],
    supplementForms: [
      {
        form: 'Fish oil (triglyceride or ethyl ester forms)',
        overview:
          'Widely available marine oil providing EPA and DHA; purified products undergo processing to remove marine contaminants.',
      },
      {
        form: 'Algal oil',
        overview:
          'Plant/microalgae-derived source of DHA (and often EPA), suitable for vegetarian and vegan diets.',
      },
      {
        form: 'Flaxseed oil',
        overview:
          'Plant oil rich in ALA rather than pre-formed EPA or DHA.',
      },
    ],
    evidenceAndLimitations: {
      established:
        'Eating fish regularly as part of an overall balanced diet is associated with cardiovascular support, and prescription omega-3 formulations have specific clinical uses under medical supervision.',
      uncertainOrLimited:
        'Evidence for over-the-counter omega-3 capsules preventing heart events in generally healthy adults with balanced diets remains mixed across large trials.',
    },
    safetyConsiderations: [
      'Common mild side effects include burping, digestive upset, or fishy aftertaste.',
      'High supplemental intakes may affect bleeding tendency or heart rhythm in certain higher-risk patients.',
    ],
    interactionsAndAdvice: [
      'May interact with blood-thinning medications (anticoagulants such as warfarin or antiplatelet drugs like aspirin/clopidogrel) and some blood pressure medications.',
      'Seek advice from a clinician before taking omega-3 supplements if you have a bleeding disorder, upcoming surgery, fish/shellfish allergy, or take heart medications.',
    ],
    searchKeywords: ['epa', 'dha', 'ala', 'fish', 'walnuts', 'flaxseed', 'algal', 'fatty acids', 'heart'],
  },
];

export function getContextualNutrientHighlights(
  profile: UserProfileFormValues,
  dietary: DietaryAssessmentState
): ProfileNutrientHighlight[] {
  const entries = flattenDietaryEntries(dietary);
  if (entries.length === 0) {
    return [];
  }

  const foodNames = new Set(entries.map((e) => e.name.toLowerCase()));
  const byId = Object.fromEntries(
    DISCOVERY_NUTRIENTS.map((n) => [n.id, n])
  ) as Record<DiscoveryNutrientId, NutrientDetailInfo>;

  const hasDairy =
    foodNames.has('milk') || foodNames.has('curd') || foodNames.has('paneer');
  const hasAnimalFoods =
    hasDairy ||
    foodNames.has('eggs') ||
    foodNames.has('chicken') ||
    foodNames.has('fish');
  const hasFish = foodNames.has('fish');
  const hasPlantIronFoods =
    foodNames.has('dal') ||
    foodNames.has('vegetables') ||
    foodNames.has('poha') ||
    foodNames.has('roti / chapati') ||
    foodNames.has('nuts');
  const hasMagnesiumFoods =
    foodNames.has('nuts') ||
    foodNames.has('dal') ||
    foodNames.has('vegetables') ||
    foodNames.has('roti / chapati');

  const highlights: ProfileNutrientHighlight[] = [];

  // 1. Vitamin B12 context
  const b12Sources = entries
    .filter((e) =>
      ['milk', 'curd', 'paneer', 'eggs', 'chicken', 'fish'].includes(
        e.name.toLowerCase()
      )
    )
    .map((e) => e.name);

  if (
    !hasAnimalFoods ||
    profile.dietPreference === 'Vegan' ||
    profile.dietPreference === 'Vegetarian'
  ) {
    highlights.push({
      nutrient: byId['vitamin-b12'],
      contextReason:
        b12Sources.length === 0
          ? 'No animal-derived or dairy foods were recorded in your typical day. Explore how dietary and fortified sources relate to Vitamin B12.'
          : `Based on your ${
              profile.dietPreference
                ? profile.dietPreference.toLowerCase()
                : 'recorded'
            } profile, explore how food sources and absorption relate to Vitamin B12.`,
      matchedFoods: Array.from(new Set(b12Sources)),
    });
  }

  // 2. Omega-3 context
  if (!hasFish) {
    const plantOmegaFoods = entries
      .filter((e) => e.name.toLowerCase() === 'nuts')
      .map((e) => e.name);
    highlights.push({
      nutrient: byId['omega-3'],
      contextReason:
        'Fish was not included in your typical-day entries. Explore the differences between plant ALA and marine/algal EPA and DHA sources.',
      matchedFoods: Array.from(new Set(plantOmegaFoods)),
    });
  } else {
    highlights.push({
      nutrient: byId['omega-3'],
      contextReason:
        'You recorded fish in your typical eating habits. Explore how dietary fats and preparation affect Omega-3 fatty acids.',
      matchedFoods: ['Fish'],
    });
  }

  // 3. Calcium & Vitamin D context
  const calciumFoods = entries
    .filter((e) =>
      ['milk', 'curd', 'paneer', 'nuts', 'vegetables', 'fish'].includes(
        e.name.toLowerCase()
      )
    )
    .map((e) => e.name);

  highlights.push({
    nutrient: byId['calcium'],
    contextReason: hasDairy
      ? 'You recorded dairy foods in your meals. Explore how calcium works alongside Vitamin D and meal timing.'
      : 'Dairy foods were not listed in your typical day. Explore plant-based calcium options and absorption considerations.',
    matchedFoods: Array.from(new Set(calciumFoods)),
  });

  // 4. Vitamin D context (always relevant educational context for adults)
  const vitDFoods = entries
    .filter((e) => ['eggs', 'fish', 'milk'].includes(e.name.toLowerCase()))
    .map((e) => e.name);
  highlights.push({
    nutrient: byId['vitamin-d'],
    contextReason:
      'Typical Indian meals provide limited dietary Vitamin D, making sunlight and absorption context especially useful to understand.',
    matchedFoods: Array.from(new Set(vitDFoods)),
  });

  // 5. Iron context if plant-forward iron foods logged
  if (hasPlantIronFoods || foodNames.has('eggs') || foodNames.has('chicken')) {
    const ironFoods = entries
      .filter((e) =>
        [
          'dal',
          'vegetables',
          'poha',
          'roti / chapati',
          'eggs',
          'chicken',
          'fish',
          'nuts',
        ].includes(e.name.toLowerCase())
      )
      .map((e) => e.name);

    highlights.push({
      nutrient: byId['iron'],
      contextReason:
        'Your recorded meals include iron-containing foods. Explore how haem vs. non-haem sources and tea/coffee or Vitamin C timing affect absorption.',
      matchedFoods: Array.from(new Set(ironFoods)),
    });
  }

  // 6. Magnesium context if nuts/legumes/grains logged
  if (hasMagnesiumFoods && highlights.length < 4) {
    const magFoods = entries
      .filter((e) =>
        ['nuts', 'dal', 'vegetables', 'roti / chapati'].includes(
          e.name.toLowerCase()
        )
      )
      .map((e) => e.name);

    highlights.push({
      nutrient: byId['magnesium'],
      contextReason:
        'Whole foods in your meal entries contribute to magnesium intake. Explore common food sources and supplement form differences.',
      matchedFoods: Array.from(new Set(magFoods)),
    });
  }

  return highlights.slice(0, 4);
}

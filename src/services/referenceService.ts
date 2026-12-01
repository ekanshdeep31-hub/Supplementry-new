import { NutrientId } from '../types/nutrients';
import { UserProfileFormValues } from '../types/profile';

export interface ReferenceValueRecord {
  nutrientId: NutrientId;
  value: number;
  unit: string;
  source: string;
  category: string;
}

export type ProteinReferenceStatus =
  | 'weight-based'
  | 'reference-fallback'
  | 'missing-weight'
  | 'unsupported';

export type ProteinUnsupportedReason =
  | 'older-adult'
  | 'outside-adult-age-range'
  | 'pregnant-or-lactating';

export interface ProteinReferenceContext {
  isPregnantOrLactating?: boolean;
}

export interface ProteinReferenceAssessment {
  value: number | null;
  status: ProteinReferenceStatus;
  basisLabel: string;
  bodyWeightUsedKg: number | null;
  formulaDescription: string;
  assumptionNote: string;
  limitationNote: string;
  unsupportedReason?: ProteinUnsupportedReason;
}

export const ICMR_NIN_2020_PROTEIN_G_PER_KG = 0.83;
export const ICMR_NIN_2020_FEMALE_REF_WEIGHT_KG = 55;
export const ICMR_NIN_2020_MALE_REF_WEIGHT_KG = 65;
export const MIN_SUPPORTED_ADULT_AGE = 18;
export const OLDER_ADULT_AGE_THRESHOLD = 65;

export const PROTEIN_REFERENCE_DOCUMENTATION = {
  source:
    'ICMR-NIN (2020) Nutrient Requirements for Indians — Recommended Dietary Allowances (RDA) and Estimated Average Requirements (EAR).',
  formula:
    '0.83 g protein per kg body weight per day for eligible healthy, non-pregnant, non-lactating adults aged 18–64 years.',
  bodyWeightAssumptions: [
    'When a valid body weight (20–300 kg) is entered in the profile, the baseline is calculated directly as body weight (kg) × 0.83 g/kg/day (rounded to 1 decimal place).',
    'When body weight is not entered, ICMR-NIN 2020 population reference body weights are assumed where sex reference is specified: 55 kg for adult females (46.0 g/day) and 65 kg for adult males (54.0 g/day).',
    'When body weight is omitted and sex reference is unspecified or "Prefer not to say", no target is assumed.',
  ],
  activityRule:
    'Activity level (Sedentary, Lightly active, Moderately active, Very active) does not increase the adult protein baseline; ICMR-NIN 2020 keeps the basic adult protein RDA constant across work categories.',
  unsupportedPopulations: [
    'Individuals under 18 years (outside adult range).',
    'Older adults aged 65+ years (distinct age-related protein considerations are not modeled in the standard 0.83 g/kg/day baseline).',
    'Pregnant or lactating individuals (additional trimester/lactation allowances are not collected or modeled in the current profile schema).',
  ],
  limitations: [
    'Uses actual entered body weight rather than ideal or adjusted body weight when height and weight indicate underweight or obesity (BMI < 18.5 or ≥ 25 kg/m²).',
    'Does not account for acute illness, chronic kidney or liver disease, or individualized clinical/athletic nutrition goals.',
  ],
} as const;

export function getActiveCategoryLabel(profile: UserProfileFormValues): string {
  const sex =
    profile.sexReference === 'Female'
      ? 'Adult Female'
      : profile.sexReference === 'Male'
        ? 'Adult Male'
        : 'Adult';
  const activity = profile.activityLevel || 'Sedentary';
  return `${sex}, ${activity}`;
}

function parseOptionalPositiveNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Evaluates personalized adult protein RDA baseline according to ICMR-NIN 2020
 * (0.83 g/kg/day), explicitly flagging unsupported special populations rather
 * than inventing targets.
 */
export function evaluateProteinReference(
  profile: UserProfileFormValues,
  context?: ProteinReferenceContext
): ProteinReferenceAssessment {
  const formulaDescription = PROTEIN_REFERENCE_DOCUMENTATION.formula;

  if (context?.isPregnantOrLactating) {
    return {
      value: null,
      status: 'unsupported',
      unsupportedReason: 'pregnant-or-lactating',
      basisLabel: 'Unsupported special population (Pregnancy / Lactation)',
      bodyWeightUsedKg: null,
      formulaDescription,
      assumptionNote:
        'Pregnancy and lactation require stage-specific additional protein allowances beyond the non-pregnant adult baseline.',
      limitationNote:
        'Nutritionry does not currently model pregnancy or lactation protein targets; consult a qualified healthcare professional or dietitian.',
    };
  }

  const trimmedAge = profile.age.trim();
  if (trimmedAge !== '') {
    const parsedAge = Number(trimmedAge);
    if (!Number.isFinite(parsedAge) || parsedAge < MIN_SUPPORTED_ADULT_AGE) {
      return {
        value: null,
        status: 'unsupported',
        unsupportedReason: 'outside-adult-age-range',
        basisLabel: `Unsupported age range (under ${MIN_SUPPORTED_ADULT_AGE} years)`,
        bodyWeightUsedKg: null,
        formulaDescription,
        assumptionNote:
          'The 0.83 g/kg/day ICMR-NIN 2020 adult baseline applies only to adults aged 18–64 years and does not apply to children or adolescents.',
        limitationNote:
          'Pediatric and adolescent protein targets are not supported in Nutritionry.',
      };
    }

    if (parsedAge >= OLDER_ADULT_AGE_THRESHOLD) {
      return {
        value: null,
        status: 'unsupported',
        unsupportedReason: 'older-adult',
        basisLabel: `Unsupported special population (Older adult, ${OLDER_ADULT_AGE_THRESHOLD}+ years)`,
        bodyWeightUsedKg: null,
        formulaDescription,
        assumptionNote:
          'The standard 0.83 g/kg/day adult baseline is derived for younger/middle-aged reference adults and is not automatically applied to older adults (65+ years), who may have distinct needs.',
        limitationNote:
          'Older adult protein targets are not yet supported in Nutritionry without dedicated geriatric guidance.',
      };
    }
  }

  const parsedWeight = parseOptionalPositiveNumber(profile.weightKg);
  const parsedHeight = parseOptionalPositiveNumber(profile.heightCm);

  if (parsedWeight !== null && parsedWeight >= 20 && parsedWeight <= 300) {
    const personalizedValue =
      Math.round((parsedWeight * (ICMR_NIN_2020_PROTEIN_G_PER_KG * 100)) / 10) / 10;

    let bmiLimitationNote =
      'Assumes a healthy, non-pregnant, non-lactating adult (18–64 years). Activity level does not increase the basic 0.83 g/kg/day protein RDA.';
    if (parsedHeight !== null && parsedHeight >= 50 && parsedHeight <= 260) {
      const heightM = parsedHeight / 100;
      const bmi = parsedWeight / (heightM * heightM);
      if (bmi >= 25 || bmi < 18.5) {
        bmiLimitationNote = `Calculated from actual entered weight (${parsedWeight} kg). Height (${parsedHeight} cm) and weight correspond to BMI ${bmi.toFixed(1)} kg/m², where clinical guidance (such as adjusted or ideal body weight) may differ from actual-weight scaling. Activity level does not alter the 0.83 g/kg/day baseline.`;
      }
    }

    return {
      value: personalizedValue,
      status: 'weight-based',
      basisLabel: `${parsedWeight} kg × ${ICMR_NIN_2020_PROTEIN_G_PER_KG} g/kg/day`,
      bodyWeightUsedKg: parsedWeight,
      formulaDescription,
      assumptionNote: `Personalized using your entered body weight (${parsedWeight} kg) at ${ICMR_NIN_2020_PROTEIN_G_PER_KG} g/kg/day.`,
      limitationNote: bmiLimitationNote,
    };
  }

  if (profile.sexReference === 'Female') {
    return {
      value: 46.0,
      status: 'reference-fallback',
      basisLabel: `Assumed ${ICMR_NIN_2020_FEMALE_REF_WEIGHT_KG} kg female reference weight × ${ICMR_NIN_2020_PROTEIN_G_PER_KG} g/kg/day`,
      bodyWeightUsedKg: ICMR_NIN_2020_FEMALE_REF_WEIGHT_KG,
      formulaDescription,
      assumptionNote: `Personal weight was not entered; uses the ICMR-NIN 2020 adult female population reference body weight (${ICMR_NIN_2020_FEMALE_REF_WEIGHT_KG} kg → 46 g/day). Enter your weight in Profile for an individualized target.`,
      limitationNote:
        'Assumes a healthy, non-pregnant, non-lactating adult (18–64 years). Activity level does not increase the 0.83 g/kg/day baseline.',
    };
  }

  if (profile.sexReference === 'Male') {
    return {
      value: 54.0,
      status: 'reference-fallback',
      basisLabel: `Assumed ${ICMR_NIN_2020_MALE_REF_WEIGHT_KG} kg male reference weight × ${ICMR_NIN_2020_PROTEIN_G_PER_KG} g/kg/day`,
      bodyWeightUsedKg: ICMR_NIN_2020_MALE_REF_WEIGHT_KG,
      formulaDescription,
      assumptionNote: `Personal weight was not entered; uses the ICMR-NIN 2020 adult male population reference body weight (${ICMR_NIN_2020_MALE_REF_WEIGHT_KG} kg → 54 g/day). Enter your weight in Profile for an individualized target.`,
      limitationNote:
        'Assumes a healthy, non-pregnant, non-lactating adult (18–64 years). Activity level does not increase the 0.83 g/kg/day baseline.',
    };
  }

  return {
    value: null,
    status: 'missing-weight',
    basisLabel: 'Body weight required for 0.83 g/kg/day target',
    bodyWeightUsedKg: null,
    formulaDescription,
    assumptionNote:
      'Enter your body weight (kg) in your profile to calculate a personalized 0.83 g/kg/day protein target. No population reference weight is assumed when sex reference is unspecified.',
    limitationNote:
      'Applies to healthy, non-pregnant, non-lactating adults aged 18–64 years.',
  };
}

// ICMR-NIN RDA/EAR 2020 Reference Values for Indian Adults
export function getReferenceValuesForProfile(
  profile: UserProfileFormValues,
  context?: ProteinReferenceContext
): Record<NutrientId, number | null> {
  const isFemale = profile.sexReference === 'Female';
  const activity = profile.activityLevel;
  const proteinAssessment = evaluateProteinReference(profile, context);

  // Dietary Fibre based on ICMR-NIN 2020 table for sex and work/activity category:
  // - Sedentary men: 30g, Moderately active men: 40g, Heavy-work / Very active men: 50g
  // - Sedentary women: 25g, Moderately active women: 30g, Heavy-work / Very active women: 40g
  let fibreVal = isFemale ? 25.0 : 30.0;
  if (activity === 'Moderately active') {
    fibreVal = isFemale ? 30.0 : 40.0;
  } else if (activity === 'Very active') {
    fibreVal = isFemale ? 40.0 : 50.0;
  } else if (activity === 'Lightly active') {
    fibreVal = isFemale ? 25.0 : 30.0;
  }

  // Vitamin D: 600 IU/day = 15 micrograms/day (conversion factor 1 µg = 40 IU)
  const references: Record<NutrientId, number | null> = {
    protein: proteinAssessment.value, // grams (weight-based 0.83 g/kg/day or null if unsupported/missing weight)
    fibre: fibreVal, // grams (ICMR-NIN 2020 by activity category)
    calcium: 1000.0, // milligrams
    iron: isFemale ? 29.0 : 19.0, // milligrams (higher for adult women per ICMR 2020)
    vitaminB12: 2.2, // micrograms
    vitaminD: 15.0, // micrograms (600 IU / 40 = 15 µg per ICMR-NIN 2020)
  };

  return references;
}

export function getReferenceSourceNote(): string {
  return 'Reference values follow ICMR-NIN (2020) RDA/EAR guidelines: protein baseline uses 0.83 g/kg body weight/day for healthy, non-pregnant, non-lactating adults aged 18–64 (not increased by activity level alone; 55 kg female / 65 kg male reference weight is assumed only if body weight is omitted, and older adults 65+, under-18, and pregnant/lactating groups are flagged as unsupported). Other nutrients use ICMR-NIN 2020 adult references, including activity-adjusted fibre and Vitamin D 600 IU / 15 µg.';
}

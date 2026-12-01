import { NutrientId } from '../types/nutrients';
import { UserProfileFormValues } from '../types/profile';

export interface ReferenceValueRecord {
  nutrientId: NutrientId;
  value: number;
  unit: string;
  source: string;
  category: string;
}

export function getActiveCategoryLabel(profile: UserProfileFormValues): string {
  const sex = profile.sexReference === 'Female' ? 'Adult Female' : profile.sexReference === 'Male' ? 'Adult Male' : 'Adult';
  const activity = profile.activityLevel || 'Sedentary';
  return `${sex}, ${activity}`;
}

// ICMR-NIN RDA/EAR 2020 Reference Values for Indian Adults (19-50 years)
export function getReferenceValuesForProfile(profile: UserProfileFormValues): Record<NutrientId, number | null> {
  const isFemale = profile.sexReference === 'Female';
  const activity = profile.activityLevel;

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
    protein: isFemale ? 46.0 : 54.0, // grams
    fibre: fibreVal, // grams (ICMR-NIN 2020 by activity category)
    calcium: 1000.0, // milligrams
    iron: isFemale ? 29.0 : 19.0, // milligrams (higher for adult women per ICMR 2020)
    vitaminB12: 2.2, // micrograms
    vitaminD: 15.0, // micrograms (600 IU / 40 = 15 µg per ICMR-NIN 2020)
  };

  return references;
}

export function getReferenceSourceNote(): string {
  return 'Reference values based on ICMR-NIN Recommended Dietary Allowances (RDA) and Estimated Average Requirements (EAR) 2020 for Indian adults (including activity-adjusted fibre requirements and Vitamin D 600 IU / 15 µg).';
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { PORTION_WEIGHTS_GRAMS, lookupFoodComposition } from '../src/data/foodComposition';
import { calculateNutrientIntakes } from '../src/services/nutritionService';
import { getReferenceValuesForProfile } from '../src/services/referenceService';
import { INITIAL_DIETARY_STATE, DietaryAssessmentState } from '../src/types/dietary';
import { INITIAL_PROFILE_VALUES } from '../src/types/profile';

test('Portion weight conversions exist and are correct', () => {
  assert.equal(PORTION_WEIGHTS_GRAMS['1 small bowl'], 100);
  assert.equal(PORTION_WEIGHTS_GRAMS['1 medium bowl'], 200);
  assert.equal(PORTION_WEIGHTS_GRAMS['1 cup'], 240);
  assert.equal(PORTION_WEIGHTS_GRAMS['1 medium piece'], 60);
});

test('Food composition lookup correctly identifies mapped USDA foods with approximation notes and unmapped composite dishes', () => {
  const paneerComp = lookupFoodComposition('Paneer');
  assert.ok(paneerComp);
  assert.equal(paneerComp.isMapped, true);
  assert.ok(paneerComp.notes?.includes('Approximate FDC baseline'));

  const idliComp = lookupFoodComposition('Idli');
  assert.ok(idliComp);
  assert.equal(idliComp.isMapped, false);
});

test('Vitamin D reference value correctly reflects 600 IU = 15 micrograms per ICMR-NIN 2020', () => {
  const ref = getReferenceValuesForProfile({
    ...INITIAL_PROFILE_VALUES,
    sexReference: 'Male',
  });
  assert.equal(ref.vitaminD, 15.0);
});

test('Dietary fibre reference values vary correctly across sex and activity categories per ICMR-NIN 2020', () => {
  const maleSedentary = getReferenceValuesForProfile({
    ...INITIAL_PROFILE_VALUES,
    sexReference: 'Male',
    activityLevel: 'Sedentary',
  });
  const maleModerate = getReferenceValuesForProfile({
    ...INITIAL_PROFILE_VALUES,
    sexReference: 'Male',
    activityLevel: 'Moderately active',
  });
  const maleHeavy = getReferenceValuesForProfile({
    ...INITIAL_PROFILE_VALUES,
    sexReference: 'Male',
    activityLevel: 'Very active',
  });

  const femaleSedentary = getReferenceValuesForProfile({
    ...INITIAL_PROFILE_VALUES,
    sexReference: 'Female',
    activityLevel: 'Sedentary',
  });
  const femaleModerate = getReferenceValuesForProfile({
    ...INITIAL_PROFILE_VALUES,
    sexReference: 'Female',
    activityLevel: 'Moderately active',
  });
  const femaleHeavy = getReferenceValuesForProfile({
    ...INITIAL_PROFILE_VALUES,
    sexReference: 'Female',
    activityLevel: 'Very active',
  });

  assert.equal(maleSedentary.fibre, 30.0);
  assert.equal(maleModerate.fibre, 40.0);
  assert.equal(maleHeavy.fibre, 50.0);

  assert.equal(femaleSedentary.fibre, 25.0);
  assert.equal(femaleModerate.fibre, 30.0);
  assert.equal(femaleHeavy.fibre, 40.0);
});

test('Nutrient calculations aggregate across meals and handle missing/unmapped data safely', () => {
  const sampleDietary: DietaryAssessmentState = {
    ...INITIAL_DIETARY_STATE,
    breakfast: [
      { id: '1', name: 'Milk', portion: '1 glass', isCustom: false },
      { id: '2', name: 'Idli', portion: '2 pieces', isCustom: false }, // unmapped
    ],
    lunch: [
      { id: '3', name: 'Rice', portion: '1 medium bowl', isCustom: false },
      { id: '4', name: 'Dal', portion: '1 medium bowl', isCustom: false },
    ],
    eveningSnacks: [],
    dinner: [],
  };

  const refValues = getReferenceValuesForProfile({
    ...INITIAL_PROFILE_VALUES,
    sexReference: 'Male',
    activityLevel: 'Sedentary',
  });

  const results = calculateNutrientIntakes(sampleDietary, refValues);

  assert.ok(results.protein.isSupported);
  assert.equal(results.protein.estimatedIntake, 30.7);
  assert.equal(results.protein.referenceValue, 54.0);
  assert.equal(results.protein.unmappedFoods.length, 1);
  assert.equal(results.protein.unmappedFoods[0].name, 'Idli');
});

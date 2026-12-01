import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveFoodPortionWeight, lookupFoodComposition } from '../src/data/foodComposition';
import { calculateNutrientIntakes } from '../src/services/nutritionService';
import { getReferenceValuesForProfile } from '../src/services/referenceService';
import { INITIAL_DIETARY_STATE, DietaryAssessmentState } from '../src/types/dietary';
import { INITIAL_PROFILE_VALUES } from '../src/types/profile';

test('Food-specific portion weights resolve correctly', () => {
  assert.equal(resolveFoodPortionWeight('Apple', '1 medium piece'), 150);
  assert.equal(resolveFoodPortionWeight('Banana', '1 medium piece'), 120);
  assert.equal(resolveFoodPortionWeight('Eggs', '1 medium piece'), 50);
  assert.equal(resolveFoodPortionWeight('Almonds', '1 small bowl'), 30);
  assert.equal(resolveFoodPortionWeight('Walnuts', '1 small bowl'), 30);
  assert.equal(resolveFoodPortionWeight('Salmon', '1 medium piece'), 120);
  assert.equal(resolveFoodPortionWeight('Dal', '1 medium bowl'), 200);
  assert.equal(resolveFoodPortionWeight('Rice', '1 medium bowl'), 200);
});

test('Specific food choices map to distinct USDA FDC records while broad categories remain unmapped', () => {
  const appleComp = lookupFoodComposition('Apple');
  assert.ok(appleComp);
  assert.equal(appleComp.isMapped, true);
  assert.equal(appleComp.sourceId, '173947');

  const bananaComp = lookupFoodComposition('Banana');
  assert.ok(bananaComp);
  assert.equal(bananaComp.isMapped, true);
  assert.equal(bananaComp.sourceId, '173944');
  assert.notEqual(appleComp.sourceId, bananaComp.sourceId);

  const fruitCategory = lookupFoodComposition('Fruits');
  assert.ok(fruitCategory);
  assert.equal(fruitCategory.isMapped, false);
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

  assert.equal(maleSedentary.fibre, 30.0);
  assert.equal(maleModerate.fibre, 40.0);
});

test('Nutrient calculations aggregate correctly across meals using food-specific portion weights', () => {
  const sampleDietary: DietaryAssessmentState = {
    ...INITIAL_DIETARY_STATE,
    breakfast: [
      { id: '1', name: 'Apple', portion: '1 medium piece', isCustom: false }, // 150g -> protein: 1.5 * 0.26 = 0.39g, fibre: 1.5 * 2.4 = 3.6g
      { id: '2', name: 'Eggs', portion: '1 medium piece', isCustom: false }, // 50g -> protein: 0.5 * 12.6 = 6.3g
    ],
    lunch: [
      { id: '3', name: 'Rice', portion: '1 medium bowl', isCustom: false }, // 200g -> protein: 2 * 2.38 = 4.76g
      { id: '4', name: 'Almonds', portion: '1 small bowl', isCustom: false }, // 30g -> protein: 0.3 * 21.1 = 6.33g, fibre: 0.3 * 10.9 = 3.27g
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
  // Expected protein: 0.39 + 6.3 + 4.76 + 6.33 = 17.78 -> ~17.8g
  assert.equal(results.protein.estimatedIntake, 17.8);
  assert.equal(results.protein.referenceValue, 54.0);
});

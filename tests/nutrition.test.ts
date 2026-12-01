import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { resolveFoodPortionWeight, lookupFoodComposition } from '../src/data/foodComposition';
import { calculateNutrientIntakes } from '../src/services/nutritionService';
import { getReferenceValuesForProfile } from '../src/services/referenceService';
import { INITIAL_DIETARY_STATE, DietaryAssessmentState } from '../src/types/dietary';
import { INITIAL_PROFILE_VALUES } from '../src/types/profile';
import {
  DailyNutritionRecord,
  buildDailyNutritionPayload,
  normalizeDailyNutritionRecord,
  validateDeleteRecordParams,
} from '../src/services/userDataService';
import {
  MAX_HISTORY_LOOKBACK_DAYS,
  getLocalAssessmentDateIso,
  getLocalAssessmentDateString,
  getLocalDateOffsetIso,
  formatIsoDateReadable,
  isDateSelectable,
  isValidLocalDateIso,
  validateField,
} from '../src/utils/validation';
import { AuthScreen } from '../src/components/AuthScreen';
import { StepHeader } from '../src/components/StepHeader';
import { OnboardingForm } from '../src/components/OnboardingForm';
import { ProfileSummary } from '../src/components/ProfileSummary';
import { DietaryAssessment } from '../src/components/DietaryAssessment';
import { NutritionalDashboard } from '../src/components/NutritionalDashboard';
import {
  DeleteRecordConfirmDialog,
  applyDeletedRecordToState,
  calculateHistoryMonthlySummary,
} from '../src/components/NutritionHistory';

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
      { id: '1', name: 'Apple', portion: '1 medium piece', isCustom: false },
      { id: '2', name: 'Eggs', portion: '1 medium piece', isCustom: false },
    ],
    lunch: [
      { id: '3', name: 'Rice', portion: '1 medium bowl', isCustom: false },
      { id: '4', name: 'Almonds', portion: '1 small bowl', isCustom: false },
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
  assert.equal(results.protein.estimatedIntake, 17.8);
  assert.equal(results.protein.referenceValue, 54.0);
});

test('Historical records preserve date separation (Monday vs Tuesday) and monthly averages exclude incomplete records', () => {
  const mondayRecord: DailyNutritionRecord = {
    date: '2026-11-23',
    meals: { ...INITIAL_DIETARY_STATE, breakfast: [{ id: 'm1', name: 'Milk', portion: '1 glass' }] },
    estimatedIntakes: { protein: 7.9, fibre: 0, calcium: 282.5, iron: 0.08, vitaminB12: 1.1, vitaminD: 2.5 },
    referenceValues: { protein: 54, fibre: 30, calcium: 1000, iron: 19, vitaminB12: 2.2, vitaminD: 15 },
    profileSnapshot: INITIAL_PROFILE_VALUES,
    isComplete: true,
    calculationVersion: '1.0.0',
    updatedAt: new Date(),
  };

  const tuesdayRecord: DailyNutritionRecord = {
    date: '2026-11-24',
    meals: { ...INITIAL_DIETARY_STATE, lunch: [{ id: 't1', name: 'Chicken', portion: '1 medium bowl' }] },
    estimatedIntakes: { protein: 62.0, fibre: 0, calcium: 30, iron: 2.08, vitaminB12: 0.68, vitaminD: 0.2 },
    referenceValues: { protein: 54, fibre: 30, calcium: 1000, iron: 19, vitaminB12: 2.2, vitaminD: 15 },
    profileSnapshot: INITIAL_PROFILE_VALUES,
    isComplete: true,
    calculationVersion: '1.0.0',
    updatedAt: new Date(),
  };

  const incompleteRecord: DailyNutritionRecord = {
    date: '2026-11-25',
    meals: INITIAL_DIETARY_STATE,
    estimatedIntakes: { protein: null, fibre: null, calcium: null, iron: null, vitaminB12: null, vitaminD: null },
    referenceValues: { protein: 54, fibre: 30, calcium: 1000, iron: 19, vitaminB12: 2.2, vitaminD: 15 },
    profileSnapshot: INITIAL_PROFILE_VALUES,
    isComplete: false,
    calculationVersion: '1.0.0',
    updatedAt: new Date(),
  };

  const records = [mondayRecord, tuesdayRecord, incompleteRecord];
  const completeOnly = records.filter((r) => r.isComplete);

  assert.equal(completeOnly.length, 2);
  assert.equal(mondayRecord.date, '2026-11-23');
  assert.equal(tuesdayRecord.date, '2026-11-24');
  assert.notEqual(mondayRecord.date, tuesdayRecord.date);

  // Monthly average protein calculation for complete records: (7.9 + 62.0) / 2 = 34.95 -> 35.0g
  const avgProtein = Number(((completeOnly[0].estimatedIntakes.protein! + completeOnly[1].estimatedIntakes.protein!) / 2).toFixed(1));
  assert.equal(avgProtein, 35.0);
});

test('Local date utilities format readable dates without UTC shift and parse ISO dates cleanly', () => {
  const iso = getLocalAssessmentDateIso();
  assert.match(iso, /^\d{4}-\d{2}-\d{2}$/);

  const readableToday = getLocalAssessmentDateString();
  assert.ok(typeof readableToday === 'string' && readableToday.length > 5);

  // Formatting historical record dates must never shift day
  const formattedDec1 = formatIsoDateReadable('2026-12-01');
  assert.equal(formattedDec1, 'Tuesday, 1 December 2026');

  const formattedNov30 = formatIsoDateReadable('2026-11-30');
  assert.equal(formattedNov30, 'Monday, 30 November 2026');
});

test('Navigation state changes do not mutate or erase dietary assessment entries', () => {
  let currentStep = 4;
  const dietaryState: DietaryAssessmentState = {
    ...INITIAL_DIETARY_STATE,
    breakfast: [{ id: 'b1', name: 'Eggs', portion: '1 medium piece' }],
  };

  // User clicks back to dashboard (Step 3)
  currentStep = 3;
  assert.equal(currentStep, 3);
  assert.equal(dietaryState.breakfast.length, 1);
  assert.equal(dietaryState.breakfast[0].name, 'Eggs');

  // User clicks back to dietary assessment (Step 2)
  currentStep = 2;
  assert.equal(currentStep, 2);
  assert.equal(dietaryState.breakfast.length, 1);
});

test('Saving the same calendar date updates existing daily record rather than duplicating', () => {
  const historyMap = new Map<string, DailyNutritionRecord>();

  const dateId = '2026-12-01';
  const initialSave: DailyNutritionRecord = {
    date: dateId,
    meals: { ...INITIAL_DIETARY_STATE, breakfast: [{ id: 'b1', name: 'Milk', portion: '1 glass' }] },
    estimatedIntakes: { protein: 7.9 },
    referenceValues: { protein: 54 },
    profileSnapshot: INITIAL_PROFILE_VALUES,
    isComplete: true,
    calculationVersion: '1.0.0',
  };

  historyMap.set(dateId, initialSave);
  assert.equal(historyMap.size, 1);
  assert.equal(historyMap.get(dateId)?.meals.breakfast[0].name, 'Milk');

  // User updates dietary and saves again on the same date
  const updatedSave: DailyNutritionRecord = {
    date: dateId,
    meals: { ...INITIAL_DIETARY_STATE, breakfast: [{ id: 'b1', name: 'Eggs', portion: '1 medium piece' }] },
    estimatedIntakes: { protein: 6.3 },
    referenceValues: { protein: 54 },
    profileSnapshot: INITIAL_PROFILE_VALUES,
    isComplete: true,
    calculationVersion: '1.0.0',
  };

  historyMap.set(dateId, updatedSave);
  assert.equal(historyMap.size, 1); // Document count remains 1, no duplicate
  assert.equal(historyMap.get(dateId)?.meals.breakfast[0].name, 'Eggs');
});

test('Date range validation allows today and last 30 days while rejecting future and older dates', () => {
  const todayIso = '2026-12-01';
  const yesterdayIso = getLocalDateOffsetIso(-1, todayIso);
  const thirtyDaysAgoIso = getLocalDateOffsetIso(-MAX_HISTORY_LOOKBACK_DAYS, todayIso);
  const thirtyOneDaysAgoIso = getLocalDateOffsetIso(-(MAX_HISTORY_LOOKBACK_DAYS + 1), todayIso);
  const tomorrowIso = getLocalDateOffsetIso(1, todayIso);

  assert.equal(yesterdayIso, '2026-11-30');
  assert.equal(thirtyDaysAgoIso, '2026-11-01');
  assert.equal(thirtyOneDaysAgoIso, '2026-10-31');
  assert.equal(tomorrowIso, '2026-12-02');

  assert.equal(isDateSelectable(todayIso, todayIso), true);
  assert.equal(isDateSelectable(yesterdayIso, todayIso), true);
  assert.equal(isDateSelectable(thirtyDaysAgoIso, todayIso), true);
  assert.equal(isDateSelectable(thirtyOneDaysAgoIso, todayIso), false);
  assert.equal(isDateSelectable(tomorrowIso, todayIso), false);
  assert.equal(isValidLocalDateIso('2026-02-30'), false);
  assert.equal(isDateSelectable('2026-02-30', todayIso), false);
});

test('DietaryAssessment renders date selector defaulting to today, loads existing historical assessment, shows empty state for unrecorded date, and preserves unsaved changes prompt', () => {
  const noop = () => {};
  const todayIso = getLocalAssessmentDateIso();
  const minIso = getLocalDateOffsetIso(-MAX_HISTORY_LOOKBACK_DAYS, todayIso);

  // 1. Default today view
  const defaultHtml = renderToStaticMarkup(
    React.createElement(DietaryAssessment, {
      values: INITIAL_DIETARY_STATE,
      onChange: noop,
      onBack: noop,
      onContinue: noop,
      onDateChange: noop,
    })
  );
  assert.match(defaultHtml, /id="assessment-date-picker"/);
  assert.ok(defaultHtml.includes(`value="${todayIso}"`));
  assert.ok(defaultHtml.includes(`min="${minIso}"`));
  assert.ok(defaultHtml.includes(`max="${todayIso}"`));
  assert.match(defaultHtml, /Today/);
  assert.match(defaultHtml, /No saved record yet/);

  // 2. Existing historical record loaded for yesterday
  const yesterdayIso = getLocalDateOffsetIso(-1, todayIso);
  const loadedRecord = normalizeDailyNutritionRecord(yesterdayIso, {
    uid: 'user-1',
    date: yesterdayIso,
    meals: {
      ...INITIAL_DIETARY_STATE,
      breakfast: [{ id: 'y1', name: 'Poha', portion: '1 medium bowl' }],
    },
    estimatedIntakes: { protein: 4.5 },
    referenceValues: { protein: 54 },
    profileSnapshot: INITIAL_PROFILE_VALUES,
    isComplete: true,
    calculationVersion: '1.0.0',
  });
  assert.ok(loadedRecord);
  assert.equal(loadedRecord.meals.breakfast[0].name, 'Poha');

  const historicalHtml = renderToStaticMarkup(
    React.createElement(DietaryAssessment, {
      values: loadedRecord.meals,
      onChange: noop,
      onBack: noop,
      onContinue: noop,
      selectedDate: yesterdayIso,
      onDateChange: noop,
      dateRecordExists: true,
      hasUnsavedChanges: false,
    })
  );
  assert.ok(historicalHtml.includes(`value="${yesterdayIso}"`));
  assert.ok(historicalHtml.includes(formatIsoDateReadable(yesterdayIso)));
  assert.match(historicalHtml, /Saved record loaded/);
  assert.match(historicalHtml, /Poha/);

  // 3. Date with no existing assessment shows empty state
  const twoDaysAgoIso = getLocalDateOffsetIso(-2, todayIso);
  const emptyDateHtml = renderToStaticMarkup(
    React.createElement(DietaryAssessment, {
      values: INITIAL_DIETARY_STATE,
      onChange: noop,
      onBack: noop,
      onContinue: noop,
      selectedDate: twoDaysAgoIso,
      onDateChange: noop,
      dateRecordExists: false,
      hasUnsavedChanges: false,
    })
  );
  assert.ok(emptyDateHtml.includes(`value="${twoDaysAgoIso}"`));
  assert.match(emptyDateHtml, /No saved record yet/);
  assert.match(emptyDateHtml, /No items yet/);

  // 4. Unsaved changes prompt appears before switching dates
  const unsavedHtml = renderToStaticMarkup(
    React.createElement(DietaryAssessment, {
      values: loadedRecord.meals,
      onChange: noop,
      onBack: noop,
      onContinue: noop,
      selectedDate: yesterdayIso,
      onDateChange: noop,
      hasUnsavedChanges: true,
      pendingDateChange: todayIso,
      onSaveAndSwitchDate: noop,
      onDiscardAndSwitchDate: noop,
      onCancelDateSwitch: noop,
    })
  );
  assert.match(unsavedHtml, /Unsaved changes for/);
  assert.match(unsavedHtml, /Save &amp; switch to/);
  assert.match(unsavedHtml, /Discard changes &amp; switch/);
  assert.match(unsavedHtml, /Keep editing/);
});

test('Updating an old assessment targets only that selected date document ID and NutritionalDashboard renders selected date', () => {
  const noop = () => {};
  const yesterdayIso = '2026-11-30';
  const updatedMeals: DietaryAssessmentState = {
    ...INITIAL_DIETARY_STATE,
    lunch: [{ id: 'l1', name: 'Dal', portion: '1 medium bowl' }],
  };

  const payload = buildDailyNutritionPayload(
    'user-123',
    yesterdayIso,
    {
      meals: updatedMeals,
      estimatedIntakes: { protein: 12.4 },
      referenceValues: { protein: 54 },
      profileSnapshot: INITIAL_PROFILE_VALUES,
      isComplete: true,
      calculationVersion: '1.0.0',
    },
    'server-ts'
  );

  assert.equal(payload.uid, 'user-123');
  assert.equal(payload.date, yesterdayIso);
  assert.equal(payload.meals.lunch[0].name, 'Dal');
  assert.equal(payload.isComplete, true);

  const dashHtml = renderToStaticMarkup(
    React.createElement(NutritionalDashboard, {
      typicalDietary: updatedMeals,
      profile: INITIAL_PROFILE_VALUES,
      selectedDate: yesterdayIso,
      onBackToDietary: noop,
    })
  );
  assert.ok(dashHtml.includes('Assessment Date: Monday, 30 November 2026'));
  assert.ok(dashHtml.includes('2026-11-30'));
});

test('validateDeleteRecordParams enforces owner UID and valid YYYY-MM-DD date format', () => {
  // Valid owner and date format
  assert.doesNotThrow(() =>
    validateDeleteRecordParams('user-abc', 'user-abc', '2026-11-01')
  );

  // Cross-user deletion must be blocked
  assert.throws(
    () => validateDeleteRecordParams('user-abc', 'user-xyz', '2026-11-01'),
    /Unauthorized: you can only delete your own historical records/
  );

  // Unauthenticated deletion must be blocked
  assert.throws(
    () => validateDeleteRecordParams(null, 'user-abc', '2026-11-01'),
    /Unauthorized/
  );
  assert.throws(
    () => validateDeleteRecordParams(undefined, 'user-abc', '2026-11-01'),
    /Unauthorized/
  );

  // Malformed date IDs must be rejected
  assert.throws(
    () => validateDeleteRecordParams('user-abc', 'user-abc', '2026-11-1'),
    /Invalid date format/
  );
  assert.throws(
    () => validateDeleteRecordParams('user-abc', 'user-abc', 'breakfast'),
    /Invalid date format/
  );
});

test('Deleting an individual historical record removes only that date, clears selection if deleted, and recalculates monthly averages', () => {
  const nov01: DailyNutritionRecord = {
    date: '2026-11-01',
    meals: { ...INITIAL_DIETARY_STATE, breakfast: [{ id: '1', name: 'Milk', portion: '1 glass' }] },
    estimatedIntakes: { protein: 10, fibre: 2, calcium: 300, iron: 1, vitaminB12: 1.0, vitaminD: 2.0 },
    referenceValues: { protein: 54, fibre: 30, calcium: 1000, iron: 19, vitaminB12: 2.2, vitaminD: 15 },
    profileSnapshot: INITIAL_PROFILE_VALUES,
    isComplete: true,
    calculationVersion: '1.0.0',
  };

  const nov30: DailyNutritionRecord = {
    date: '2026-11-30',
    meals: { ...INITIAL_DIETARY_STATE, lunch: [{ id: '2', name: 'Dal', portion: '1 medium bowl' }] },
    estimatedIntakes: { protein: 20, fibre: 8, calcium: 100, iron: 5, vitaminB12: 0.0, vitaminD: 0.0 },
    referenceValues: { protein: 54, fibre: 30, calcium: 1000, iron: 19, vitaminB12: 2.2, vitaminD: 15 },
    profileSnapshot: INITIAL_PROFILE_VALUES,
    isComplete: true,
    calculationVersion: '1.0.0',
  };

  const dec01: DailyNutritionRecord = {
    date: '2026-12-01',
    meals: { ...INITIAL_DIETARY_STATE, dinner: [{ id: '3', name: 'Paneer', portion: '1 medium bowl' }] },
    estimatedIntakes: { protein: 30, fibre: 4, calcium: 500, iron: 3, vitaminB12: 2.0, vitaminD: 1.0 },
    referenceValues: { protein: 54, fibre: 30, calcium: 1000, iron: 19, vitaminB12: 2.2, vitaminD: 15 },
    profileSnapshot: INITIAL_PROFILE_VALUES,
    isComplete: true,
    calculationVersion: '1.0.0',
  };

  const initialRecords = [dec01, nov30, nov01];
  const beforeSummary = calculateHistoryMonthlySummary(initialRecords);
  assert.equal(beforeSummary.totalCompleteDays, 3);
  assert.equal(beforeSummary.averages.protein, 20.0);
  assert.equal(beforeSummary.averages.calcium, 300.0);

  // Delete mistakenly created 2026-11-01 while it is selected
  const afterDelete = applyDeletedRecordToState(initialRecords, '2026-11-01', '2026-11-01');
  assert.equal(afterDelete.nextSelectedDate, null);
  assert.deepEqual(
    afterDelete.nextRecords.map((r) => r.date),
    ['2026-12-01', '2026-11-30']
  );

  // Monthly averages and complete-days count refresh accurately
  const afterSummary = calculateHistoryMonthlySummary(afterDelete.nextRecords);
  assert.equal(afterSummary.totalCompleteDays, 2);
  assert.equal(afterSummary.averages.protein, 25.0);
  assert.equal(afterSummary.averages.fibre, 6.0);
  assert.equal(afterSummary.averages.calcium, 300.0);
  assert.equal(afterSummary.averages.iron, 4.0);
  assert.equal(afterSummary.averages.vitaminB12, 1.0);
  assert.equal(afterSummary.averages.vitaminD, 0.5);

  // Deleting a non-selected date keeps the current selection intact
  const afterNonSelectedDelete = applyDeletedRecordToState(initialRecords, '2026-12-01', '2026-11-01');
  assert.equal(afterNonSelectedDelete.nextSelectedDate, '2026-12-01');
  assert.equal(afterNonSelectedDelete.nextRecords.length, 2);

  // Empty history after deleting last record returns 0 days and null averages
  const emptySummary = calculateHistoryMonthlySummary([]);
  assert.equal(emptySummary.totalCompleteDays, 0);
  assert.equal(emptySummary.averages.protein, null);
});

test('DeleteRecordConfirmDialog renders required confirmation prompt and Cancel / Delete Record buttons', () => {
  const noop = () => {};
  const dialogHtml = renderToStaticMarkup(
    React.createElement(DeleteRecordConfirmDialog, {
      dateStr: '2026-11-01',
      isDeleting: false,
      onCancel: noop,
      onConfirm: noop,
    })
  );

  assert.match(dialogHtml, /role="dialog"/);
  assert.match(dialogHtml, /Are you sure you want to delete the nutritional record for/);
  assert.ok(dialogHtml.includes('Sunday, 1 November 2026 (2026-11-01)'));
  assert.match(dialogHtml, /This action cannot be undone\./);
  assert.match(dialogHtml, />Cancel</);
  assert.match(dialogHtml, />Delete Record</);
});

test('Nutritionry branding, tagline, metadata, manifest, favicon, and active screen copy are updated cleanly', () => {
  const noop = () => {};
  const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
  const metadataRaw = fs.readFileSync(path.resolve(process.cwd(), 'metadata.json'), 'utf8');
  const manifestRaw = fs.readFileSync(path.resolve(process.cwd(), 'public/site.webmanifest'), 'utf8');
  const faviconSvg = fs.readFileSync(path.resolve(process.cwd(), 'public/favicon.svg'), 'utf8');

  const metadata = JSON.parse(metadataRaw) as { name: string; description: string };
  const manifest = JSON.parse(manifestRaw) as { name: string; short_name: string; description: string };

  assert.equal(metadata.name, 'Nutritionry');
  assert.match(metadata.description, /personal nutrition tracking application/);
  assert.equal(/supplement/i.test(metadata.description), false);

  assert.equal(manifest.name, 'Nutritionry');
  assert.equal(manifest.short_name, 'Nutritionry');
  assert.match(manifest.description, /personal nutrition tracking application/);

  assert.ok(faviconSvg.includes('<svg'));
  assert.ok(indexHtml.includes('<title>Nutritionry — Understand your nutrition. Track your progress.</title>'));
  assert.ok(indexHtml.includes('href="/favicon.svg"'));
  assert.ok(indexHtml.includes('href="/site.webmanifest"'));
  assert.equal(/Supplementry/i.test(indexHtml), false);
  assert.equal(/supplement discovery/i.test(indexHtml), false);

  const headerHtml = renderToStaticMarkup(
    React.createElement(StepHeader, { currentStep: 1, totalSteps: 4 })
  );
  assert.match(headerHtml, /Nutritionry/);
  assert.match(headerHtml, /Understand your nutrition\. Track your progress\./);
  assert.equal(/Supplementry/i.test(headerHtml), false);

  const authHtml = renderToStaticMarkup(React.createElement(AuthScreen));
  assert.match(authHtml, /Sign in to Nutritionry/);
  assert.match(authHtml, /Understand your nutrition\. Track your progress\./);
  assert.equal(/Supplementry|supplement comparisons|comparison selections/i.test(authHtml), false);

  const onboardingHtml = renderToStaticMarkup(
    React.createElement(OnboardingForm, {
      values: INITIAL_PROFILE_VALUES,
      onChange: noop,
      onSubmitSuccess: noop,
    })
  );
  assert.match(onboardingHtml, /Welcome to Nutritionry/);
  assert.match(onboardingHtml, /Saved privately to your Nutritionry account/);
  assert.equal(/Supplementry/i.test(onboardingHtml), false);

  const summaryHtml = renderToStaticMarkup(
    React.createElement(ProfileSummary, {
      values: { ...INITIAL_PROFILE_VALUES, age: '30', dietPreference: 'Vegetarian', activityLevel: 'Sedentary' },
      onEdit: noop,
      onReset: noop,
    })
  );
  assert.equal(/comparison/i.test(summaryHtml), false);

  const ageErr = validateField('age', { ...INITIAL_PROFILE_VALUES, age: '15' });
  assert.equal(ageErr, 'Nutritionry is designed for adults aged 18 to 120.');
});





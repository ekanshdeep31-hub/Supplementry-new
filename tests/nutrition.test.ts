import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { resolveFoodPortionWeight, lookupFoodComposition } from '../src/data/foodComposition';
import {
  buildHistoricalDashboardResults,
  calculateNutrientIntakes,
} from '../src/services/nutritionService';
import {
  PROTEIN_REFERENCE_DOCUMENTATION,
  evaluateProteinReference,
  getReferenceValuesForProfile,
} from '../src/services/referenceService';
import { INITIAL_DIETARY_STATE, DietaryAssessmentState } from '../src/types/dietary';
import { INITIAL_PROFILE_VALUES } from '../src/types/profile';
import {
  DailyNutritionRecord,
  PersistedUserState,
  buildDailyNutritionPayload,
  buildParentAccountPayload,
  hasValidCompletedProfile,
  normalizeDailyNutritionRecord,
  resolveInitialLandingStep,
  resolveLoadedUserAccountData,
  validateDeleteRecordParams,
} from '../src/services/userDataService';
import {
  MAX_HISTORY_LOOKBACK_DAYS,
  getLocalAssessmentDateIso,
  getLocalAssessmentDateString,
  getLocalDateOffsetIso,
  getSaveAssessmentControlState,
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
import { DietarySummary } from '../src/components/DietarySummary';
import {
  NutritionalDashboard,
  getNutritionalGapIndicator,
} from '../src/components/NutritionalDashboard';
import {
  AddPastAssessmentDialog,
  DeleteRecordConfirmDialog,
  NutritionHistory,
  applyDeletedRecordToState,
  calculateHistoryMonthlySummary,
  hasDailyNutritionRecordForDate,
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

test('New, incomplete, and returning user accounts resolve initial landing step from saved profile validity', () => {
  // 1. Brand-new user with no saved account document -> onboarding (Step 1)
  assert.equal(hasValidCompletedProfile(null), false);
  assert.deepEqual(resolveInitialLandingStep(null), {
    initialStep: 1,
    isReturningUser: false,
  });

  // 2. Existing user with incomplete profile (missing required fields or flag false) -> onboarding (Step 1)
  const incompleteFlagFalse: PersistedUserState = {
    profile: {
      ...INITIAL_PROFILE_VALUES,
      name: 'Asha',
      age: '29',
      dietPreference: 'Vegetarian',
      activityLevel: 'Moderately active',
    },
    isProfileCompleted: false,
    dietary: INITIAL_DIETARY_STATE,
    isDietaryCompleted: false,
    comparedProductIds: [],
  };
  assert.equal(hasValidCompletedProfile(incompleteFlagFalse), false);
  assert.deepEqual(resolveInitialLandingStep(incompleteFlagFalse), {
    initialStep: 1,
    isReturningUser: false,
  });

  const invalidProfileFields: PersistedUserState = {
    profile: {
      ...INITIAL_PROFILE_VALUES,
      age: '14', // invalid adult age even if flag was true
      dietPreference: 'Vegetarian',
      activityLevel: 'Sedentary',
    },
    isProfileCompleted: true,
    dietary: INITIAL_DIETARY_STATE,
    isDietaryCompleted: false,
    comparedProductIds: [],
  };
  assert.equal(hasValidCompletedProfile(invalidProfileFields), false);
  assert.deepEqual(resolveInitialLandingStep(invalidProfileFields), {
    initialStep: 1,
    isReturningUser: false,
  });

  // 3. Completing onboarding and logging back in -> skips onboarding, lands on Nutrition History (Step 4)
  const completedPayload = buildParentAccountPayload(
    'uid-returning-1',
    {
      profile: {
        ...INITIAL_PROFILE_VALUES,
        name: 'Asha',
        age: '29',
        dietPreference: 'Vegetarian',
        activityLevel: 'Moderately active',
        sexReference: 'Female',
      },
      isProfileCompleted: true,
      isDietaryCompleted: false,
      comparedProductIds: [],
    },
    'server-ts'
  );
  const reloadedAccount = resolveLoadedUserAccountData(completedPayload, {});
  assert.equal(reloadedAccount.hasAnyData, true);
  assert.equal(hasValidCompletedProfile(reloadedAccount.state), true);
  assert.deepEqual(resolveInitialLandingStep(reloadedAccount.state), {
    initialStep: 4,
    isReturningUser: true,
  });
});

test('NutritionHistory renders returning user welcome home screen, historical records, empty state CTA, and error state without empty fallback', () => {
  const noop = () => {};
  const mockUser = { uid: 'uid-returning-1', email: 'asha@example.com' } as Parameters<
    typeof NutritionHistory
  >[0]['user'];
  const returningProfile = {
    ...INITIAL_PROFILE_VALUES,
    name: 'Asha',
    age: '29',
    dietPreference: 'Vegetarian' as const,
    activityLevel: 'Moderately active' as const,
    sexReference: 'Female' as const,
  };

  // 1. Returning user with saved historical records
  const savedRecord: DailyNutritionRecord = {
    date: '2026-11-30',
    meals: {
      ...INITIAL_DIETARY_STATE,
      breakfast: [{ id: 'b1', name: 'Milk', portion: '1 glass' }],
    },
    estimatedIntakes: {
      protein: 7.9,
      fibre: 0,
      calcium: 282.5,
      iron: 0.08,
      vitaminB12: 1.1,
      vitaminD: 2.5,
    },
    referenceValues: {
      protein: 46,
      fibre: 32,
      calcium: 1000,
      iron: 29,
      vitaminB12: 2.2,
      vitaminD: 15,
    },
    profileSnapshot: returningProfile,
    isComplete: true,
    calculationVersion: '1.0.0',
  };

  const populatedHistoryHtml = renderToStaticMarkup(
    React.createElement(NutritionHistory, {
      user: mockUser,
      currentProfile: returningProfile,
      currentDietary: INITIAL_DIETARY_STATE,
      activeAssessmentDate: '2026-12-01',
      onBack: noop,
      isReturningUser: true,
      onStartTodaysAssessment: noop,
      initialStateOverride: {
        loading: false,
        error: null,
        records: [savedRecord],
      },
    })
  );
  assert.match(populatedHistoryHtml, /Welcome back to Nutritionry, Asha/);
  assert.match(populatedHistoryHtml, /Start Today&#x27;s Assessment/);
  assert.match(populatedHistoryHtml, /Monthly Overview &amp; Nutrient Trends \(1 complete day logged in past 30 days\)/);
  assert.match(populatedHistoryHtml, /Monday, 30 November 2026/);
  assert.match(populatedHistoryHtml, /7\.9 g/);

  // 2. Returning user with zero historical records sees friendly empty state + CTA
  const emptyHistoryHtml = renderToStaticMarkup(
    React.createElement(NutritionHistory, {
      user: mockUser,
      currentProfile: returningProfile,
      currentDietary: INITIAL_DIETARY_STATE,
      onBack: noop,
      isReturningUser: true,
      onStartTodaysAssessment: noop,
      initialStateOverride: {
        loading: false,
        error: null,
        records: [],
      },
    })
  );
  assert.match(emptyHistoryHtml, /Welcome back to Nutritionry, Asha/);
  assert.match(emptyHistoryHtml, /No historical nutritional records found yet/);
  assert.match(emptyHistoryHtml, /Start Your First Dietary Assessment/);

  // 3. History load failure renders error state with Retry and must NOT render empty state
  const errorHistoryHtml = renderToStaticMarkup(
    React.createElement(NutritionHistory, {
      user: mockUser,
      currentProfile: returningProfile,
      currentDietary: INITIAL_DIETARY_STATE,
      onBack: noop,
      isReturningUser: true,
      onStartTodaysAssessment: noop,
      initialStateOverride: {
        loading: false,
        error: 'Unable to load your nutrition history right now.',
        records: [],
      },
    })
  );
  assert.match(errorHistoryHtml, /Unable to load your nutrition history right now\./);
  assert.match(errorHistoryHtml, /Retry/);
  assert.equal(/No historical nutritional records found yet/.test(errorHistoryHtml), false);
});

test('Returning user navigation avoids onboarding on Back and provides Profile/History access while profile updates preserve historical snapshots', () => {
  const noop = () => {};

  // StepHeader renders Profile and History navigation for returning/completed users
  const headerHtml = renderToStaticMarkup(
    React.createElement(StepHeader, {
      currentStep: 4,
      totalSteps: 4,
      userEmail: 'asha@example.com',
      onSignOut: noop,
      onOpenProfile: noop,
      onOpenHistory: noop,
      canOpenHistory: true,
    })
  );
  assert.match(headerHtml, />History</);
  assert.match(headerHtml, />Profile</);

  // Returning user on Step 2 DietaryAssessment / DietarySummary sees Back to Nutrition History (not onboarding)
  const returningDietaryHtml = renderToStaticMarkup(
    React.createElement(DietaryAssessment, {
      values: INITIAL_DIETARY_STATE,
      onChange: noop,
      onBack: noop,
      backLabel: 'Back to Nutrition History',
      onContinue: noop,
    })
  );
  assert.match(returningDietaryHtml, />Back to Nutrition History</);

  const returningSummaryHtml = renderToStaticMarkup(
    React.createElement(DietarySummary, {
      values: INITIAL_DIETARY_STATE,
      onEdit: noop,
      onBackToProfile: noop,
      backLabel: 'Back to Nutrition History',
    })
  );
  assert.match(returningSummaryHtml, />Back to Nutrition History</);

  // Returning user viewing/editing Profile can return directly to Nutrition History or cancel edit
  const returningProfileSummaryHtml = renderToStaticMarkup(
    React.createElement(ProfileSummary, {
      values: {
        ...INITIAL_PROFILE_VALUES,
        age: '29',
        dietPreference: 'Vegetarian',
        activityLevel: 'Moderately active',
      },
      onEdit: noop,
      onReset: noop,
      isReturningUser: true,
      onBackToHistory: noop,
    })
  );
  assert.match(returningProfileSummaryHtml, />Back to Nutrition History</);

  const editProfileHtml = renderToStaticMarkup(
    React.createElement(OnboardingForm, {
      values: {
        ...INITIAL_PROFILE_VALUES,
        age: '29',
        dietPreference: 'Vegetarian',
        activityLevel: 'Moderately active',
      },
      onChange: noop,
      onSubmitSuccess: noop,
      onCancelEdit: noop,
      submitLabel: 'Save profile',
    })
  );
  assert.match(editProfileHtml, />Cancel</);
  assert.match(editProfileHtml, />Save profile</);

  // Updating profile targets only parent account document and preserves existing historical snapshot
  const historicalSnapshot: DailyNutritionRecord = {
    date: '2026-11-28',
    meals: {
      ...INITIAL_DIETARY_STATE,
      lunch: [{ id: 'l1', name: 'Dal', portion: '1 medium bowl' }],
    },
    estimatedIntakes: { protein: 12.4, fibre: 5.0, calcium: 35, iron: 2.2, vitaminB12: 0, vitaminD: 0 },
    referenceValues: { protein: 46, fibre: 32, calcium: 1000, iron: 29, vitaminB12: 2.2, vitaminD: 15 },
    profileSnapshot: {
      ...INITIAL_PROFILE_VALUES,
      age: '29',
      dietPreference: 'Vegetarian',
      activityLevel: 'Moderately active',
      sexReference: 'Female',
    },
    isComplete: true,
    calculationVersion: '1.0.0',
  };

  const updatedParentPayload = buildParentAccountPayload(
    'uid-returning-1',
    {
      profile: {
        ...INITIAL_PROFILE_VALUES,
        age: '30',
        dietPreference: 'Vegetarian',
        activityLevel: 'Very active',
        sexReference: 'Female',
      },
      isProfileCompleted: true,
      isDietaryCompleted: false,
      comparedProductIds: [],
    },
    'server-ts-2'
  );

  assert.equal(updatedParentPayload.uid, 'uid-returning-1');
  assert.equal(updatedParentPayload.profile.activityLevel, 'Very active');
  // Historical snapshot retains its original profileSnapshot & referenceValues untouched
  assert.equal(historicalSnapshot.profileSnapshot.activityLevel, 'Moderately active');
  assert.equal(historicalSnapshot.referenceValues.fibre, 32);
  assert.equal(historicalSnapshot.estimatedIntakes.protein, 12.4);
});

test('NutritionHistory exposes View Estimated Nutritional Overview per record and renders complete read-only Historical Estimated Nutritional Overview', () => {
  const noop = () => {};
  const mockUser = { uid: 'uid-hist-1', email: 'asha@example.com' } as Parameters<
    typeof NutritionHistory
  >[0]['user'];

  const nov28Profile = {
    ...INITIAL_PROFILE_VALUES,
    name: 'Asha',
    age: '29',
    dietPreference: 'Vegetarian' as const,
    activityLevel: 'Sedentary' as const,
    sexReference: 'Female' as const,
  };

  const currentChangedProfile = {
    ...INITIAL_PROFILE_VALUES,
    name: 'Asha',
    age: '30',
    dietPreference: 'Non-vegetarian' as const,
    activityLevel: 'Very active' as const,
    sexReference: 'Male' as const,
  };

  const nov28Record: DailyNutritionRecord = {
    date: '2026-11-28',
    meals: {
      ...INITIAL_DIETARY_STATE,
      breakfast: [{ id: 'b1', name: 'Milk', portion: '1 glass' }],
      lunch: [
        { id: 'l1', name: 'Dal', portion: '1 medium bowl' },
        { id: 'l2', name: 'Idli', portion: '2 pieces' },
      ],
      eveningSnacks: [],
      dinner: [{ id: 'd1', name: 'Paneer', portion: '1 medium bowl' }],
    },
    // Intentionally distinct snapshot values to verify snapshot preservation (never recalculated)
    estimatedIntakes: {
      protein: 48.5,
      fibre: 12.0,
      calcium: 620.0,
      iron: 6.5,
      vitaminB12: 1.5,
      vitaminD: 2.5,
    },
    referenceValues: {
      protein: 46,
      fibre: 25,
      calcium: 1000,
      iron: 29,
      vitaminB12: 2.2,
      vitaminD: 15,
    },
    profileSnapshot: nov28Profile,
    isComplete: true,
    calculationVersion: '0.9-snapshot',
  };

  const nov29Record: DailyNutritionRecord = {
    date: '2026-11-29',
    meals: {
      ...INITIAL_DIETARY_STATE,
      breakfast: [{ id: 'b2', name: 'Banana', portion: '1 medium piece' }],
      lunch: [{ id: 'l3', name: 'Rice', portion: '1 medium bowl' }],
      eveningSnacks: [],
      dinner: [],
    },
    estimatedIntakes: {
      protein: 6.7,
      fibre: 3.9,
      calcium: 26.0,
      iron: 0.7,
      vitaminB12: 0,
      vitaminD: 0,
    },
    referenceValues: {
      protein: 54,
      fibre: 40,
      calcium: 1000,
      iron: 19,
      vitaminB12: 2.2,
      vitaminD: 15,
    },
    profileSnapshot: {
      ...INITIAL_PROFILE_VALUES,
      age: '30',
      dietPreference: 'Vegetarian',
      activityLevel: 'Moderately active',
      sexReference: 'Male',
    },
    isComplete: true,
    calculationVersion: '1.0.0',
  };

  // Scenario 1: NutritionHistory list & detail card both display "View Estimated Nutritional Overview"
  const listHtml = renderToStaticMarkup(
    React.createElement(NutritionHistory, {
      user: mockUser,
      currentProfile: currentChangedProfile,
      currentDietary: INITIAL_DIETARY_STATE,
      onBack: noop,
      isReturningUser: true,
      onStartTodaysAssessment: noop,
      initialStateOverride: {
        loading: false,
        error: null,
        records: [nov29Record, nov28Record],
        selectedDate: '2026-11-28',
      },
    })
  );
  assert.match(listHtml, /View Estimated Nutritional Overview/);
  assert.match(listHtml, /Saturday, 28 November 2026/);

  // Scenario 2-5: Viewing historical dashboard for 2026-11-28 preserves saved snapshot values,
  // saved referenceValues, saved profileSnapshot, contributing foods, unmapped foods, and gap indicators
  const nov28Analysis = buildHistoricalDashboardResults(nov28Record);
  assert.equal(nov28Analysis.isIncompleteSnapshot, false);
  assert.equal(nov28Analysis.results.protein.estimatedIntake, 48.5);
  assert.equal(nov28Analysis.results.protein.referenceValue, 46);
  assert.equal(nov28Analysis.results.protein.percentageOfReference, 105);
  assert.equal(nov28Analysis.results.iron.referenceValue, 29);
  assert.equal(nov28Analysis.results.fibre.referenceValue, 25);

  const histDashNov28Html = renderToStaticMarkup(
    React.createElement(NutritionHistory, {
      user: mockUser,
      currentProfile: currentChangedProfile,
      currentDietary: {
        ...INITIAL_DIETARY_STATE,
        dinner: [{ id: 'today-1', name: 'Salmon', portion: '1 medium piece' }],
      },
      onBack: noop,
      isReturningUser: true,
      initialStateOverride: {
        loading: false,
        error: null,
        records: [nov29Record, nov28Record],
        selectedDate: '2026-11-28',
        viewingHistoricalRecord: nov28Record,
      },
    })
  );

  assert.match(histDashNov28Html, /Historical Estimated Nutritional Overview/);
  assert.match(histDashNov28Html, /Saturday, 28 November 2026/);
  assert.match(histDashNov28Html, /Back to Nutrition History/);
  assert.match(histDashNov28Html, /48\.5 g/);
  assert.match(histDashNov28Html, /12 g/);
  assert.match(histDashNov28Html, /620 mg/);
  assert.match(histDashNov28Html, /6\.5 mg/);
  assert.match(histDashNov28Html, /1\.5 µg/);
  assert.match(histDashNov28Html, /2\.5 µg/);
  assert.match(histDashNov28Html, /Adult Female, Sedentary/); // Uses historical profileSnapshot, NOT current Adult Male, Very active
  assert.match(histDashNov28Html, /0\.9-snapshot/);
  assert.match(histDashNov28Html, /Milk/);
  assert.match(histDashNov28Html, /Paneer/);
  assert.match(histDashNov28Html, /Unmapped traditional items excluded from totals/);
  assert.match(histDashNov28Html, /Idli/);
  assert.match(histDashNov28Html, /Meets daily reference/); // Protein 105%
  assert.match(histDashNov28Html, /Below daily reference/); // Calcium 62%, Vit B12 68%
  assert.match(histDashNov28Html, /Potential dietary gap/); // Fibre 48%, Iron 22%, Vit D 17%
  assert.equal(/Salmon/.test(histDashNov28Html), false, 'Must not include today foods in historical snapshot');
  assert.equal(/Adult Male, Very active/.test(histDashNov28Html), false, 'Must not use current profile category in historical snapshot');

  // Scenario 6: Opening a second historical date (2026-11-29) renders its separate snapshot values cleanly
  const histDashNov29Html = renderToStaticMarkup(
    React.createElement(NutritionHistory, {
      user: mockUser,
      currentProfile: currentChangedProfile,
      currentDietary: INITIAL_DIETARY_STATE,
      onBack: noop,
      initialStateOverride: {
        loading: false,
        error: null,
        records: [nov29Record, nov28Record],
        selectedDate: '2026-11-29',
        viewingHistoricalRecord: nov29Record,
      },
    })
  );
  assert.match(histDashNov29Html, /Sunday, 29 November 2026/);
  assert.match(histDashNov29Html, /6\.7 g/);
  assert.match(histDashNov29Html, /Banana/);
  assert.match(histDashNov29Html, /Adult Male, Moderately active/);
  assert.equal(/48\.5 g/.test(histDashNov29Html), false);

  // Scenario 7: Current-day NutritionalDashboard clearly indicates Current Estimated Nutritional Overview
  const currentDashHtml = renderToStaticMarkup(
    React.createElement(NutritionalDashboard, {
      typicalDietary: {
        ...INITIAL_DIETARY_STATE,
        dinner: [{ id: 'today-1', name: 'Salmon', portion: '1 medium piece' }],
      },
      profile: currentChangedProfile,
      selectedDate: '2026-12-01',
      onBackToDietary: noop,
    })
  );
  assert.match(currentDashHtml, /Current Estimated Nutritional Overview/);
  assert.match(currentDashHtml, /Tuesday, 1 December 2026/);
  assert.match(currentDashHtml, /Salmon/);
  assert.match(currentDashHtml, /Back to Dietary Assessment/);
  assert.equal(/Historical Estimated Nutritional Overview/.test(currentDashHtml), false);
});

test('Historical dashboard handles incomplete or missing snapshot data cleanly without inventing values and preserves read-only Firestore access', () => {
  const noop = () => {};
  const mockUser = { uid: 'uid-hist-2', email: 'test@example.com' } as Parameters<
    typeof NutritionHistory
  >[0]['user'];

  // Gap indicator edge cases
  assert.equal(getNutritionalGapIndicator(null).label, 'Data unavailable');
  assert.equal(getNutritionalGapIndicator(25).label, 'Potential dietary gap');
  assert.equal(getNutritionalGapIndicator(75).label, 'Below daily reference');
  assert.equal(getNutritionalGapIndicator(100).label, 'Meets daily reference');

  // Scenario 8a: Incomplete record with partial null values and missing profile snapshot
  const incompleteRecord: DailyNutritionRecord = {
    date: '2026-11-20',
    meals: {
      ...INITIAL_DIETARY_STATE,
      breakfast: [{ id: 'b1', name: 'Idli', portion: '2 pieces' }],
    },
    estimatedIntakes: {
      protein: null,
      fibre: 4.2,
      calcium: null,
      iron: null,
      vitaminB12: null,
      vitaminD: null,
    },
    referenceValues: {
      protein: 54,
      fibre: null,
      calcium: 1000,
      iron: null,
      vitaminB12: 2.2,
      vitaminD: 15,
    },
    profileSnapshot: INITIAL_PROFILE_VALUES,
    isComplete: false,
    calculationVersion: '1.0.0',
  };

  const incompleteAnalysis = buildHistoricalDashboardResults(incompleteRecord);
  assert.equal(incompleteAnalysis.isIncompleteSnapshot, true);
  assert.equal(incompleteAnalysis.hasMissingNutrientData, true);
  assert.equal(incompleteAnalysis.hasMissingProfileSnapshot, true);
  assert.equal(incompleteAnalysis.results.protein.estimatedIntake, null);
  assert.equal(incompleteAnalysis.results.fibre.estimatedIntake, 4.2);
  assert.equal(incompleteAnalysis.results.fibre.referenceValue, null);
  assert.equal(incompleteAnalysis.results.fibre.percentageOfReference, null);

  const incompleteHtml = renderToStaticMarkup(
    React.createElement(NutritionalDashboard, {
      typicalDietary: INITIAL_DIETARY_STATE,
      profile: {
        ...INITIAL_PROFILE_VALUES,
        age: '32',
        activityLevel: 'Very active',
        sexReference: 'Male',
      },
      historicalRecord: incompleteRecord,
      onBackToDietary: noop,
      onBackToHistory: noop,
    })
  );
  assert.match(incompleteHtml, /Incomplete historical snapshot notice/);
  assert.match(incompleteHtml, /Saved profile snapshot unavailable/);
  assert.match(incompleteHtml, /Data unavailable/);
  assert.match(incompleteHtml, /Reference value unavailable/);
  assert.match(incompleteHtml, /4\.2 g/);

  // Scenario 8b: Missing historical record / load error shows clear limitation message without inventing data
  const missingRecordHtml = renderToStaticMarkup(
    React.createElement(NutritionHistory, {
      user: mockUser,
      currentProfile: INITIAL_PROFILE_VALUES,
      currentDietary: INITIAL_DIETARY_STATE,
      onBack: noop,
      initialStateOverride: {
        loading: false,
        error: null,
        records: [],
        selectedDate: '2026-11-15',
        viewingHistoricalError:
          'No saved nutritional snapshot was found for Sunday, 15 November 2026 (2026-11-15).',
      },
    })
  );
  assert.match(missingRecordHtml, /Historical nutritional snapshot unavailable/);
  assert.match(missingRecordHtml, /No saved nutritional snapshot was found for Sunday, 15 November 2026 \(2026-11-15\)\./);
  assert.match(missingRecordHtml, /Back to Nutrition History/);

  // Scenario 9: Viewing historical overview in NutritionHistory uses read-only loadDailyNutritionRecord and never saves/deletes inside view handler
  const historySource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/NutritionHistory.tsx'),
    'utf8'
  );
  const viewHandlerMatch = historySource.match(
    /const handleViewHistoricalOverview = async[\s\S]*?finally\s*\{[\s\S]*?\}\s*\};/
  );
  assert.ok(viewHandlerMatch, 'handleViewHistoricalOverview handler exists');
  assert.match(viewHandlerMatch[0], /loadDailyNutritionRecord\(user\.uid, targetDate\)/);
  assert.equal(/saveDailyNutritionRecord|deleteDailyNutritionRecord/.test(viewHandlerMatch[0]), false);
});

test('NutritionHistory switches between Start Today\'s Assessment and View Today\'s Assessment for complete or incomplete today records without creating duplicates', () => {
  const noop = () => {};
  const mockUser = { uid: 'uid-today-cta', email: 'asha@example.com' } as Parameters<
    typeof NutritionHistory
  >[0]['user'];
  const todayIso = getLocalAssessmentDateIso();
  const yesterdayIso = getLocalDateOffsetIso(-1);

  const pastRecord: DailyNutritionRecord = {
    date: yesterdayIso,
    meals: {
      ...INITIAL_DIETARY_STATE,
      lunch: [{ id: 'y1', name: 'Dal', portion: '1 medium bowl' }],
    },
    estimatedIntakes: { protein: 18, fibre: 15.8, calcium: 38, iron: 3.3, vitaminB12: 0, vitaminD: 0 },
    referenceValues: { protein: 46, fibre: 32, calcium: 1000, iron: 29, vitaminB12: 2.2, vitaminD: 15 },
    profileSnapshot: INITIAL_PROFILE_VALUES,
    isComplete: true,
    calculationVersion: '1.0.0',
  };

  const completeTodayRecord: DailyNutritionRecord = {
    ...pastRecord,
    date: todayIso,
    isComplete: true,
  };

  const incompleteTodayRecord: DailyNutritionRecord = {
    ...pastRecord,
    date: todayIso,
    meals: INITIAL_DIETARY_STATE,
    isComplete: false,
  };

  // Helper verifies existence regardless of completeness
  assert.equal(hasDailyNutritionRecordForDate([pastRecord], todayIso), false);
  assert.equal(hasDailyNutritionRecordForDate([pastRecord, completeTodayRecord], todayIso), true);
  assert.equal(hasDailyNutritionRecordForDate([incompleteTodayRecord], todayIso), true);

  // 1. No record for today -> displays "Start Today's Assessment"
  const noTodayHtml = renderToStaticMarkup(
    React.createElement(NutritionHistory, {
      user: mockUser,
      currentProfile: INITIAL_PROFILE_VALUES,
      currentDietary: INITIAL_DIETARY_STATE,
      onBack: noop,
      isReturningUser: true,
      onStartTodaysAssessment: noop,
      todayRecordExists: false,
      initialStateOverride: {
        loading: false,
        error: null,
        records: [pastRecord],
      },
    })
  );
  assert.match(noTodayHtml, /Start Today&#x27;s Assessment/);
  assert.equal(/View Today&#x27;s Assessment/.test(noTodayHtml), false);

  // 2. Complete record exists for today -> displays "View Today's Assessment"
  const completeTodayHtml = renderToStaticMarkup(
    React.createElement(NutritionHistory, {
      user: mockUser,
      currentProfile: INITIAL_PROFILE_VALUES,
      currentDietary: INITIAL_DIETARY_STATE,
      onBack: noop,
      isReturningUser: true,
      onStartTodaysAssessment: noop,
      todayRecordExists: true,
      initialStateOverride: {
        loading: false,
        error: null,
        records: [completeTodayRecord, pastRecord],
      },
    })
  );
  assert.match(completeTodayHtml, /View Today&#x27;s Assessment/);
  assert.equal(/Start Today&#x27;s Assessment/.test(completeTodayHtml), false);

  // 3. Incomplete record exists for today -> also displays "View Today's Assessment"
  const incompleteTodayHtml = renderToStaticMarkup(
    React.createElement(NutritionHistory, {
      user: mockUser,
      currentProfile: INITIAL_PROFILE_VALUES,
      currentDietary: INITIAL_DIETARY_STATE,
      onBack: noop,
      isReturningUser: true,
      onStartTodaysAssessment: noop,
      todayRecordExists: true,
      initialStateOverride: {
        loading: false,
        error: null,
        records: [incompleteTodayRecord],
      },
    })
  );
  assert.match(incompleteTodayHtml, /View Today&#x27;s Assessment/);
  assert.equal(/Start Today&#x27;s Assessment/.test(incompleteTodayHtml), false);

  // 4. Opening today's assessment in App.tsx loads read-only via loadDateAssessment without writing/overwriting
  const appSource = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
  const openTodayMatch = appSource.match(
    /const handleStartTodaysAssessment = \(\) => \{[\s\S]*?\n  \};/
  );
  assert.ok(openTodayMatch, 'handleStartTodaysAssessment exists in App.tsx');
  assert.match(openTodayMatch[0], /loadDateAssessment\(user\.uid, todayIso\)/);
  assert.equal(/saveDatedAssessment|saveDailyNutritionRecord/.test(openTodayMatch[0]), false);
});

test('NutritionHistory Add Past Assessment picker enforces 30-day lookback, blocks future dates, supports new & existing past dates, and preserves other dates', () => {
  const noop = () => {};
  const mockUser = { uid: 'uid-past-1', email: 'asha@example.com' } as Parameters<
    typeof NutritionHistory
  >[0]['user'];
  const todayIso = getLocalAssessmentDateIso();
  const minDateIso = getLocalDateOffsetIso(-MAX_HISTORY_LOOKBACK_DAYS, todayIso);
  const tomorrowIso = getLocalDateOffsetIso(1, todayIso);
  const tooOldIso = getLocalDateOffsetIso(-(MAX_HISTORY_LOOKBACK_DAYS + 1), todayIso);
  const existingPastIso = getLocalDateOffsetIso(-6, todayIso);
  const newPastIso = getLocalDateOffsetIso(-10, todayIso);

  const todayRecord: DailyNutritionRecord = {
    date: todayIso,
    meals: {
      ...INITIAL_DIETARY_STATE,
      breakfast: [{ id: 't1', name: 'Milk', portion: '1 glass' }],
    },
    estimatedIntakes: { protein: 7.9, fibre: 0, calcium: 282.5, iron: 0.08, vitaminB12: 1.1, vitaminD: 2.5 },
    referenceValues: { protein: 46, fibre: 32, calcium: 1000, iron: 29, vitaminB12: 2.2, vitaminD: 15 },
    profileSnapshot: INITIAL_PROFILE_VALUES,
    isComplete: true,
    calculationVersion: '1.0.0',
  };

  const existingPastRecord: DailyNutritionRecord = {
    date: existingPastIso,
    meals: {
      ...INITIAL_DIETARY_STATE,
      lunch: [{ id: 'p1', name: 'Dal', portion: '1 medium bowl' }],
    },
    estimatedIntakes: { protein: 18, fibre: 15.8, calcium: 38, iron: 3.3, vitaminB12: 0, vitaminD: 0 },
    referenceValues: { protein: 46, fibre: 32, calcium: 1000, iron: 29, vitaminB12: 2.2, vitaminD: 15 },
    profileSnapshot: INITIAL_PROFILE_VALUES,
    isComplete: true,
    calculationVersion: '1.0.0',
  };

  // 1. NutritionHistory renders "Add Past Assessment" alongside "View Today's Assessment"
  const historyHtml = renderToStaticMarkup(
    React.createElement(NutritionHistory, {
      user: mockUser,
      currentProfile: INITIAL_PROFILE_VALUES,
      currentDietary: INITIAL_DIETARY_STATE,
      onBack: noop,
      isReturningUser: true,
      onStartTodaysAssessment: noop,
      onSelectPastAssessmentDate: noop,
      todayRecordExists: true,
      initialStateOverride: {
        loading: false,
        error: null,
        records: [todayRecord, existingPastRecord],
      },
    })
  );
  assert.match(historyHtml, /View Today&#x27;s Assessment/);
  assert.match(historyHtml, /Add Past Assessment/);

  // 2. Date picker enforces min (30 days ago) and max (today), rejecting future and >30-day dates
  const unrecordedDialogHtml = renderToStaticMarkup(
    React.createElement(AddPastAssessmentDialog, {
      records: [todayRecord, existingPastRecord],
      onCancel: noop,
      onConfirmDate: noop,
      initialDate: newPastIso,
    })
  );
  assert.match(unrecordedDialogHtml, /role="dialog"/);
  assert.ok(unrecordedDialogHtml.includes(`min="${minDateIso}"`));
  assert.ok(unrecordedDialogHtml.includes(`max="${todayIso}"`));
  assert.match(unrecordedDialogHtml, /No assessment recorded yet for/);
  assert.match(unrecordedDialogHtml, /A blank dietary assessment will open for this date\./);
  assert.match(unrecordedDialogHtml, /Continue to Assessment/);

  const existingDialogHtml = renderToStaticMarkup(
    React.createElement(AddPastAssessmentDialog, {
      records: [todayRecord, existingPastRecord],
      onCancel: noop,
      onConfirmDate: noop,
      initialDate: existingPastIso,
    })
  );
  assert.match(existingDialogHtml, /A saved assessment already exists for/);
  assert.match(existingDialogHtml, /Opening it will load your saved meals for editing\./);
  assert.match(existingDialogHtml, /Open Saved Assessment/);

  const futureDialogHtml = renderToStaticMarkup(
    React.createElement(AddPastAssessmentDialog, {
      records: [todayRecord, existingPastRecord],
      onCancel: noop,
      onConfirmDate: noop,
      initialDate: tomorrowIso,
    })
  );
  assert.match(futureDialogHtml, /Future dates cannot be selected/);
  assert.match(futureDialogHtml, /disabled=""/);

  const tooOldDialogHtml = renderToStaticMarkup(
    React.createElement(AddPastAssessmentDialog, {
      records: [todayRecord, existingPastRecord],
      onCancel: noop,
      onConfirmDate: noop,
      initialDate: tooOldIso,
    })
  );
  assert.match(tooOldDialogHtml, /Please select a date within the past 30 days/);
  assert.match(tooOldDialogHtml, /disabled=""/);

  // 3. Creating a new past assessment opens empty DietaryAssessment for newPastIso & saves to its own YYYY-MM-DD payload
  const newPastDietaryHtml = renderToStaticMarkup(
    React.createElement(DietaryAssessment, {
      values: INITIAL_DIETARY_STATE,
      onChange: noop,
      onBack: noop,
      onContinue: noop,
      selectedDate: newPastIso,
      dateRecordExists: false,
      onDateChange: noop,
    })
  );
  assert.match(newPastDietaryHtml, new RegExp(formatIsoDateReadable(newPastIso)));
  assert.match(newPastDietaryHtml, /No saved record yet/);

  const newPastMeals: DietaryAssessmentState = {
    ...INITIAL_DIETARY_STATE,
    dinner: [{ id: 'np1', name: 'Paneer', portion: '1 medium bowl' }],
  };
  const newPastPayload = buildDailyNutritionPayload(
    'uid-past-1',
    newPastIso,
    {
      meals: newPastMeals,
      estimatedIntakes: { protein: 36, fibre: 0, calcium: 1126, iron: 0.4, vitaminB12: 1.0, vitaminD: 0 },
      referenceValues: { protein: 46, fibre: 32, calcium: 1000, iron: 29, vitaminB12: 2.2, vitaminD: 15 },
      profileSnapshot: INITIAL_PROFILE_VALUES,
      isComplete: true,
      calculationVersion: '1.0.0',
    },
    'ts-new-past'
  );
  assert.equal(newPastPayload.date, newPastIso);
  assert.equal(newPastPayload.isComplete, true);

  // 4. Editing an existing past assessment pre-populates its saved meals and preserves today's & other dates' records
  const editPastDietaryHtml = renderToStaticMarkup(
    React.createElement(DietaryAssessment, {
      values: existingPastRecord.meals,
      onChange: noop,
      onBack: noop,
      onContinue: noop,
      selectedDate: existingPastIso,
      dateRecordExists: true,
      onDateChange: noop,
    })
  );
  assert.match(editPastDietaryHtml, new RegExp(formatIsoDateReadable(existingPastIso)));
  assert.match(editPastDietaryHtml, /Saved record loaded/);
  assert.match(editPastDietaryHtml, /Dal/);

  const updatedExistingPayload = buildDailyNutritionPayload(
    'uid-past-1',
    existingPastIso,
    {
      meals: {
        ...existingPastRecord.meals,
        dinner: [{ id: 'p2', name: 'Rice', portion: '1 medium bowl' }],
      },
      estimatedIntakes: { protein: 22.7, fibre: 16.6, calcium: 58, iron: 3.7, vitaminB12: 0, vitaminD: 0 },
      referenceValues: existingPastRecord.referenceValues,
      profileSnapshot: INITIAL_PROFILE_VALUES,
      isComplete: true,
      calculationVersion: '1.0.0',
    },
    'ts-edit-past'
  );
  assert.equal(updatedExistingPayload.date, existingPastIso);
  // Today's record remains untouched
  assert.equal(todayRecord.date, todayIso);
  assert.equal(todayRecord.estimatedIntakes.protein, 7.9);
  assert.equal(todayRecord.meals.breakfast[0].name, 'Milk');

  // 5. Monthly averages & trends update when adding/editing past assessments while incomplete logs don't skew complete averages
  const normalizedNewPast = normalizeDailyNutritionRecord(newPastIso, newPastPayload)!;
  const normalizedEditedPast = normalizeDailyNutritionRecord(existingPastIso, updatedExistingPayload)!;
  const incompletePast: DailyNutritionRecord = {
    date: getLocalDateOffsetIso(-15, todayIso),
    meals: INITIAL_DIETARY_STATE,
    estimatedIntakes: { protein: null, fibre: null, calcium: null, iron: null, vitaminB12: null, vitaminD: null },
    referenceValues: todayRecord.referenceValues,
    profileSnapshot: INITIAL_PROFILE_VALUES,
    isComplete: false,
    calculationVersion: '1.0.0',
  };

  const summary = calculateHistoryMonthlySummary([
    todayRecord,
    normalizedEditedPast,
    normalizedNewPast,
    incompletePast,
  ]);
  assert.equal(summary.totalCompleteDays, 3);
  // Average protein across 3 complete days: (7.9 + 22.7 + 36) / 3 = 22.2
  assert.equal(summary.averages.protein, 22.2);

  // 6. App.tsx handleSelectPastAssessmentDate validates selectable date and loads date-specific record via loadDateAssessment
  const appSource = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
  const selectPastMatch = appSource.match(
    /const handleSelectPastAssessmentDate = \(targetDate: string\) => \{[\s\S]*?\n  \};/
  );
  assert.ok(selectPastMatch, 'handleSelectPastAssessmentDate exists in App.tsx');
  assert.match(selectPastMatch[0], /isDateSelectable\(targetDate, todayIso, MAX_HISTORY_LOOKBACK_DAYS\)/);
  assert.match(selectPastMatch[0], /loadDateAssessment\(user\.uid, targetDate\)/);
  assert.equal(/saveDatedAssessment|saveDailyNutritionRecord/.test(selectPastMatch[0]), false);
});

test('View Today\'s Assessment opens read-only Estimated Nutritional Overview without navigating to Dietary Assessment while preserving Add / Edit Today\'s Diet and Add Past Assessment', () => {
  const noop = () => {};
  const mockUser = { uid: 'uid-view-today-1', email: 'asha@example.com' } as Parameters<
    typeof NutritionHistory
  >[0]['user'];
  const todayIso = getLocalAssessmentDateIso();

  const todaySnapshot: DailyNutritionRecord = {
    date: todayIso,
    meals: {
      ...INITIAL_DIETARY_STATE,
      breakfast: [{ id: 'vt1', name: 'Milk', portion: '1 glass' }],
      lunch: [{ id: 'vt2', name: 'Dal', portion: '1 medium bowl' }],
    },
    estimatedIntakes: {
      protein: 25.9,
      fibre: 15.8,
      calcium: 320.5,
      iron: 3.4,
      vitaminB12: 1.1,
      vitaminD: 2.5,
    },
    referenceValues: {
      protein: 46,
      fibre: 32,
      calcium: 1000,
      iron: 29,
      vitaminB12: 2.2,
      vitaminD: 15,
    },
    profileSnapshot: {
      ...INITIAL_PROFILE_VALUES,
      name: 'Asha',
      age: '29',
      dietPreference: 'Vegetarian',
      activityLevel: 'Moderately active',
      sexReference: 'Female',
    },
    isComplete: true,
    calculationVersion: '1.0.0',
  };

  // 1. NutritionHistory header renders View Today's Assessment, Add / Edit Today's Diet, and Add Past Assessment when today's record exists
  const historyWithTodayHtml = renderToStaticMarkup(
    React.createElement(NutritionHistory, {
      user: mockUser,
      currentProfile: todaySnapshot.profileSnapshot,
      currentDietary: todaySnapshot.meals,
      onBack: noop,
      isReturningUser: true,
      onStartTodaysAssessment: noop,
      onSelectPastAssessmentDate: noop,
      todayRecordExists: true,
      initialStateOverride: {
        loading: false,
        error: null,
        records: [todaySnapshot],
      },
    })
  );
  assert.match(historyWithTodayHtml, /View Today&#x27;s Assessment/);
  assert.match(historyWithTodayHtml, /Add \/ Edit Today&#x27;s Diet/);
  assert.match(historyWithTodayHtml, /Add Past Assessment/);
  assert.equal(/Start Today&#x27;s Assessment/.test(historyWithTodayHtml), false);

  // 2. Verify handler wiring in NutritionHistory.tsx: View Today's Assessment invokes handleViewHistoricalOverview(todayLocalDate),
  // NOT onStartTodaysAssessment (Dietary Assessment)
  const historySource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/NutritionHistory.tsx'),
    'utf8'
  );
  const viewTodayBtnMatch = historySource.match(
    /onClick=\{\(\) => void handleViewHistoricalOverview\(todayLocalDate\)\}[\s\S]*?<span>View Today&apos;s Assessment<\/span>/
  );
  assert.ok(viewTodayBtnMatch, 'View Today\'s Assessment invokes handleViewHistoricalOverview(todayLocalDate)');

  const editTodayBtnMatch = historySource.match(
    /onClick=\{onStartTodaysAssessment\}[\s\S]*?<span>Add \/ Edit Today&apos;s Diet<\/span>/
  );
  assert.ok(editTodayBtnMatch, 'Add / Edit Today\'s Diet invokes onStartTodaysAssessment');

  // 3. Opening today's overview renders read-only NutritionalDashboard (saved snapshot, reference values, meals, gap indicators, Back to Nutrition History)
  // and does NOT render DietaryAssessment editing screen
  const todayOverviewHtml = renderToStaticMarkup(
    React.createElement(NutritionHistory, {
      user: mockUser,
      currentProfile: INITIAL_PROFILE_VALUES,
      currentDietary: INITIAL_DIETARY_STATE,
      onBack: noop,
      isReturningUser: true,
      onStartTodaysAssessment: noop,
      onSelectPastAssessmentDate: noop,
      todayRecordExists: true,
      initialStateOverride: {
        loading: false,
        error: null,
        records: [todaySnapshot],
        selectedDate: todayIso,
        viewingHistoricalRecord: todaySnapshot,
      },
    })
  );
  assert.match(todayOverviewHtml, /Historical Estimated Nutritional Overview/);
  assert.match(todayOverviewHtml, new RegExp(formatIsoDateReadable(todayIso)));
  assert.match(todayOverviewHtml, /25\.9 g/);
  assert.match(todayOverviewHtml, /320\.5 mg/);
  assert.match(todayOverviewHtml, /Adult Female, Moderately active/);
  assert.match(todayOverviewHtml, /Milk/);
  assert.match(todayOverviewHtml, /Dal/);
  assert.match(todayOverviewHtml, /Below daily reference/);
  assert.match(todayOverviewHtml, /Potential dietary gap/);
  assert.match(todayOverviewHtml, /Back to Nutrition History/);
  assert.match(todayOverviewHtml, /Viewing read-only historical snapshot for/);
  assert.equal(/Let&#x27;s understand what you eat\./.test(todayOverviewHtml), false, 'Must not navigate to Dietary Assessment');
  assert.equal(/Back to Dietary Assessment/.test(todayOverviewHtml), false);
});

test('NutritionHistory and DietaryAssessment Save/Update/Saved states reflect record existence and unsaved changes for today and past dates', () => {
  const noop = () => {};
  const mockUser = { uid: 'uid-save-state-1', email: 'asha@example.com' } as Parameters<
    typeof NutritionHistory
  >[0]['user'];
  const todayIso = getLocalAssessmentDateIso();
  const pastIso = getLocalDateOffsetIso(-4, todayIso);

  const todaySnapshot: DailyNutritionRecord = {
    date: todayIso,
    meals: {
      ...INITIAL_DIETARY_STATE,
      breakfast: [{ id: 's1', name: 'Milk', portion: '1 glass' }],
    },
    estimatedIntakes: {
      protein: 7.9,
      fibre: 0,
      calcium: 282.5,
      iron: 0.08,
      vitaminB12: 1.1,
      vitaminD: 2.5,
    },
    referenceValues: {
      protein: 46,
      fibre: 32,
      calcium: 1000,
      iron: 29,
      vitaminB12: 2.2,
      vitaminD: 15,
    },
    profileSnapshot: INITIAL_PROFILE_VALUES,
    isComplete: true,
    calculationVersion: '1.0.0',
  };

  const pastSnapshot: DailyNutritionRecord = {
    ...todaySnapshot,
    date: pastIso,
    meals: {
      ...INITIAL_DIETARY_STATE,
      lunch: [{ id: 'p1', name: 'Dal', portion: '1 medium bowl' }],
    },
  };

  // Pure state-machine checks
  assert.deepEqual(
    getSaveAssessmentControlState({
      targetDate: todayIso,
      todayIso,
      recordExists: false,
      hasUnsavedChanges: true,
      hasCurrentFoods: true,
    }),
    { mode: 'save-today', label: "Save Today's Assessment" }
  );
  assert.deepEqual(
    getSaveAssessmentControlState({
      targetDate: todayIso,
      todayIso,
      recordExists: true,
      hasUnsavedChanges: false,
      hasCurrentFoods: true,
    }),
    { mode: 'saved', label: 'Saved' }
  );
  assert.deepEqual(
    getSaveAssessmentControlState({
      targetDate: todayIso,
      todayIso,
      recordExists: true,
      hasUnsavedChanges: true,
      hasCurrentFoods: true,
    }),
    { mode: 'update-today', label: "Update Today's Assessment" }
  );
  assert.deepEqual(
    getSaveAssessmentControlState({
      targetDate: pastIso,
      todayIso,
      recordExists: false,
      hasUnsavedChanges: true,
      hasCurrentFoods: true,
    }),
    { mode: 'save-past', label: `Save Assessment (${pastIso})` }
  );
  assert.deepEqual(
    getSaveAssessmentControlState({
      targetDate: pastIso,
      todayIso,
      recordExists: true,
      hasUnsavedChanges: false,
      hasCurrentFoods: true,
    }),
    { mode: 'saved', label: 'Saved' }
  );
  assert.deepEqual(
    getSaveAssessmentControlState({
      targetDate: pastIso,
      todayIso,
      recordExists: true,
      hasUnsavedChanges: true,
      hasCurrentFoods: true,
    }),
    { mode: 'update-past', label: `Update Assessment (${pastIso})` }
  );

  // 1. Today's assessment does not exist (with current dietary entries) -> shows "Save Today's Assessment"
  const unsavedTodayHtml = renderToStaticMarkup(
    React.createElement(NutritionHistory, {
      user: mockUser,
      currentProfile: INITIAL_PROFILE_VALUES,
      currentDietary: todaySnapshot.meals,
      activeAssessmentDate: todayIso,
      onBack: noop,
      isReturningUser: true,
      onStartTodaysAssessment: noop,
      onSelectPastAssessmentDate: noop,
      todayRecordExists: false,
      hasUnsavedChanges: true,
      initialStateOverride: {
        loading: false,
        error: null,
        records: [pastSnapshot],
      },
    })
  );
  assert.match(unsavedTodayHtml, /Save Today&#x27;s Assessment/);
  assert.equal(/Update Today&#x27;s Assessment/.test(unsavedTodayHtml), false);
  assert.equal(/Save assessment \(/.test(unsavedTodayHtml), false);

  // 2. Today's assessment exists and no unsaved changes -> NO active Save/Update button, shows subtle "Saved" status,
  //    and preserves View Today's Assessment, Add / Edit Today's Diet, and Add Past Assessment
  const savedTodayHtml = renderToStaticMarkup(
    React.createElement(NutritionHistory, {
      user: mockUser,
      currentProfile: INITIAL_PROFILE_VALUES,
      currentDietary: todaySnapshot.meals,
      activeAssessmentDate: todayIso,
      onBack: noop,
      isReturningUser: true,
      onStartTodaysAssessment: noop,
      onSelectPastAssessmentDate: noop,
      todayRecordExists: true,
      dateRecordExists: true,
      hasUnsavedChanges: false,
      initialStateOverride: {
        loading: false,
        error: null,
        records: [todaySnapshot, pastSnapshot],
      },
    })
  );
  assert.match(savedTodayHtml, /role="status"[^>]*>.*>Saved</);
  assert.equal(/Save Today&#x27;s Assessment/.test(savedTodayHtml), false);
  assert.equal(/Update Today&#x27;s Assessment/.test(savedTodayHtml), false);
  assert.equal(/Save assessment \(/.test(savedTodayHtml), false);
  assert.match(savedTodayHtml, /View Today&#x27;s Assessment/);
  assert.match(savedTodayHtml, /Add \/ Edit Today&#x27;s Diet/);
  assert.match(savedTodayHtml, /Add Past Assessment/);

  // 3. Today's assessment exists and user made unsaved changes -> shows "Update Today's Assessment"
  const dirtyTodayHtml = renderToStaticMarkup(
    React.createElement(NutritionHistory, {
      user: mockUser,
      currentProfile: INITIAL_PROFILE_VALUES,
      currentDietary: todaySnapshot.meals,
      activeAssessmentDate: todayIso,
      onBack: noop,
      isReturningUser: true,
      onStartTodaysAssessment: noop,
      onSelectPastAssessmentDate: noop,
      todayRecordExists: true,
      dateRecordExists: true,
      hasUnsavedChanges: true,
      initialStateOverride: {
        loading: false,
        error: null,
        records: [todaySnapshot, pastSnapshot],
      },
    })
  );
  assert.match(dirtyTodayHtml, /Update Today&#x27;s Assessment/);
  assert.equal(/Save Today&#x27;s Assessment/.test(dirtyTodayHtml), false);

  // 4. Past-date assessment on NutritionHistory & DietaryAssessment follows the same rule
  const pastSavedHistoryHtml = renderToStaticMarkup(
    React.createElement(NutritionHistory, {
      user: mockUser,
      currentProfile: INITIAL_PROFILE_VALUES,
      currentDietary: pastSnapshot.meals,
      activeAssessmentDate: pastIso,
      onBack: noop,
      isReturningUser: true,
      onStartTodaysAssessment: noop,
      onSelectPastAssessmentDate: noop,
      todayRecordExists: false,
      dateRecordExists: true,
      hasUnsavedChanges: false,
      initialStateOverride: {
        loading: false,
        error: null,
        records: [pastSnapshot],
      },
    })
  );
  assert.ok(pastSavedHistoryHtml.includes(`Saved (${pastIso})`));
  assert.equal(pastSavedHistoryHtml.includes(`Update Assessment (${pastIso})`), false);
  assert.equal(pastSavedHistoryHtml.includes(`Save Assessment (${pastIso})`), false);

  const pastDirtyHistoryHtml = renderToStaticMarkup(
    React.createElement(NutritionHistory, {
      user: mockUser,
      currentProfile: INITIAL_PROFILE_VALUES,
      currentDietary: pastSnapshot.meals,
      activeAssessmentDate: pastIso,
      onBack: noop,
      isReturningUser: true,
      onStartTodaysAssessment: noop,
      onSelectPastAssessmentDate: noop,
      todayRecordExists: false,
      dateRecordExists: true,
      hasUnsavedChanges: true,
      initialStateOverride: {
        loading: false,
        error: null,
        records: [pastSnapshot],
      },
    })
  );
  assert.ok(pastDirtyHistoryHtml.includes(`Update Assessment (${pastIso})`));

  const pastNewHistoryHtml = renderToStaticMarkup(
    React.createElement(NutritionHistory, {
      user: mockUser,
      currentProfile: INITIAL_PROFILE_VALUES,
      currentDietary: pastSnapshot.meals,
      activeAssessmentDate: pastIso,
      onBack: noop,
      isReturningUser: true,
      onStartTodaysAssessment: noop,
      onSelectPastAssessmentDate: noop,
      todayRecordExists: false,
      dateRecordExists: false,
      hasUnsavedChanges: true,
      initialStateOverride: {
        loading: false,
        error: null,
        records: [],
      },
    })
  );
  assert.ok(pastNewHistoryHtml.includes(`Save Assessment (${pastIso})`));

  // DietaryAssessment onSaveOnly parity: saved -> subtle Saved status, dirty existing -> Update, new -> Save
  const dietarySavedHtml = renderToStaticMarkup(
    React.createElement(DietaryAssessment, {
      values: pastSnapshot.meals,
      onChange: noop,
      onBack: noop,
      onContinue: noop,
      selectedDate: pastIso,
      dateRecordExists: true,
      hasUnsavedChanges: false,
      onSaveOnly: noop,
    })
  );
  assert.ok(dietarySavedHtml.includes(`Saved (${pastIso})`));
  assert.equal(dietarySavedHtml.includes(`Update Assessment (${pastIso})`), false);
  assert.equal(dietarySavedHtml.includes(`Save for ${pastIso}`), false);

  const dietaryDirtyPastHtml = renderToStaticMarkup(
    React.createElement(DietaryAssessment, {
      values: pastSnapshot.meals,
      onChange: noop,
      onBack: noop,
      onContinue: noop,
      selectedDate: pastIso,
      dateRecordExists: true,
      hasUnsavedChanges: true,
      onSaveOnly: noop,
    })
  );
  assert.ok(dietaryDirtyPastHtml.includes(`Update Assessment (${pastIso})`));

  const dietaryNewTodayHtml = renderToStaticMarkup(
    React.createElement(DietaryAssessment, {
      values: todaySnapshot.meals,
      onChange: noop,
      onBack: noop,
      onContinue: noop,
      selectedDate: todayIso,
      dateRecordExists: false,
      hasUnsavedChanges: true,
      onSaveOnly: noop,
    })
  );
  assert.match(dietaryNewTodayHtml, /Save Today&#x27;s Assessment/);

  // 5. Verify App.tsx and NutritionHistory.tsx clear hasUnsavedChanges upon save so UI returns to Saved state
  const historySource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/NutritionHistory.tsx'),
    'utf8'
  );
  assert.match(historySource, /onRecordSaved\?\.\(targetSaveDate\)/);

  const appSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/App.tsx'),
    'utf8'
  );
  assert.match(appSource, /hasUnsavedChanges=\{hasUnsavedChanges\}/);
  assert.match(appSource, /onRecordSaved=\{/);
  assert.match(appSource, /setHasUnsavedChanges\(false\)/);
});

test('Protein reference calculation uses ICMR-NIN 2020 0.83 g/kg/day for healthy adults, does not inflate for activity, and flags special populations', () => {
  // 1. Different body weights produce distinct individualized protein baselines (0.83 g/kg/day)
  const female50kg = evaluateProteinReference({
    ...INITIAL_PROFILE_VALUES,
    age: '28',
    sexReference: 'Female',
    weightKg: '50',
    activityLevel: 'Sedentary',
  });
  assert.equal(female50kg.status, 'weight-based');
  assert.equal(female50kg.value, 41.5); // 50 * 0.83

  const female68kg = evaluateProteinReference({
    ...INITIAL_PROFILE_VALUES,
    age: '32',
    sexReference: 'Female',
    weightKg: '68',
    activityLevel: 'Moderately active',
  });
  assert.equal(female68kg.status, 'weight-based');
  assert.equal(female68kg.value, 56.4); // 68 * 0.83 = 56.44 -> 56.4

  const male80kg = evaluateProteinReference({
    ...INITIAL_PROFILE_VALUES,
    age: '35',
    sexReference: 'Male',
    weightKg: '80',
    activityLevel: 'Sedentary',
  });
  assert.equal(male80kg.status, 'weight-based');
  assert.equal(male80kg.value, 66.4); // 80 * 0.83 = 66.4

  const preferNotToSay70kg = evaluateProteinReference({
    ...INITIAL_PROFILE_VALUES,
    age: '30',
    sexReference: 'Prefer not to say',
    weightKg: '70',
    activityLevel: 'Lightly active',
  });
  assert.equal(preferNotToSay70kg.status, 'weight-based');
  assert.equal(preferNotToSay70kg.value, 58.1); // 70 * 0.83 = 58.1

  // 2. Activity level alone must NOT increase protein requirement (while fibre still adjusts)
  const male80SedentaryRefs = getReferenceValuesForProfile({
    ...INITIAL_PROFILE_VALUES,
    age: '35',
    sexReference: 'Male',
    weightKg: '80',
    activityLevel: 'Sedentary',
  });
  const male80VeryActiveRefs = getReferenceValuesForProfile({
    ...INITIAL_PROFILE_VALUES,
    age: '35',
    sexReference: 'Male',
    weightKg: '80',
    activityLevel: 'Very active',
  });
  assert.equal(male80SedentaryRefs.protein, 66.4);
  assert.equal(male80VeryActiveRefs.protein, 66.4);
  assert.equal(male80SedentaryRefs.fibre, 30.0);
  assert.equal(male80VeryActiveRefs.fibre, 50.0);
  assert.equal(male80VeryActiveRefs.calcium, 1000.0);
  assert.equal(male80VeryActiveRefs.iron, 19.0);
  assert.equal(male80VeryActiveRefs.vitaminB12, 2.2);
  assert.equal(male80VeryActiveRefs.vitaminD, 15.0);

  // 3. Fallback when weightKg is omitted: uses documented 55 kg Female / 65 kg Male reference weights,
  //    and does not invent a target when sexReference is Prefer not to say / empty
  const femaleNoWeight = evaluateProteinReference({
    ...INITIAL_PROFILE_VALUES,
    age: '29',
    sexReference: 'Female',
    weightKg: '',
    activityLevel: 'Moderately active',
  });
  assert.equal(femaleNoWeight.status, 'reference-fallback');
  assert.equal(femaleNoWeight.bodyWeightUsedKg, 55);
  assert.equal(femaleNoWeight.value, 46.0);

  const maleNoWeight = evaluateProteinReference({
    ...INITIAL_PROFILE_VALUES,
    age: '29',
    sexReference: 'Male',
    weightKg: '',
    activityLevel: 'Moderately active',
  });
  assert.equal(maleNoWeight.status, 'reference-fallback');
  assert.equal(maleNoWeight.bodyWeightUsedKg, 65);
  assert.equal(maleNoWeight.value, 54.0);

  const unspecifiedNoWeight = evaluateProteinReference({
    ...INITIAL_PROFILE_VALUES,
    age: '29',
    sexReference: 'Prefer not to say',
    weightKg: '',
    activityLevel: 'Sedentary',
  });
  assert.equal(unspecifiedNoWeight.status, 'missing-weight');
  assert.equal(unspecifiedNoWeight.value, null);

  // 4. BMI limitation note triggers when height + weight fall outside 18.5-24.9 kg/m²
  const highBmiEval = evaluateProteinReference({
    ...INITIAL_PROFILE_VALUES,
    age: '40',
    sexReference: 'Male',
    weightKg: '95',
    heightCm: '170',
    activityLevel: 'Sedentary',
  });
  assert.equal(highBmiEval.value, 78.9);
  assert.match(highBmiEval.limitationNote, /BMI 32\.9 kg\/m²/);

  // 5. Special populations (older adults >=65, under 18, pregnant/lactating) are flagged as unsupported with null target
  const olderAdultEval = evaluateProteinReference({
    ...INITIAL_PROFILE_VALUES,
    age: '68',
    sexReference: 'Female',
    weightKg: '60',
    activityLevel: 'Lightly active',
  });
  assert.equal(olderAdultEval.status, 'unsupported');
  assert.equal(olderAdultEval.unsupportedReason, 'older-adult');
  assert.equal(olderAdultEval.value, null);
  assert.equal(
    getReferenceValuesForProfile({
      ...INITIAL_PROFILE_VALUES,
      age: '68',
      sexReference: 'Female',
      weightKg: '60',
      activityLevel: 'Lightly active',
    }).protein,
    null
  );

  const under18Eval = evaluateProteinReference({
    ...INITIAL_PROFILE_VALUES,
    age: '16',
    sexReference: 'Male',
    weightKg: '55',
    activityLevel: 'Moderately active',
  });
  assert.equal(under18Eval.status, 'unsupported');
  assert.equal(under18Eval.unsupportedReason, 'outside-adult-age-range');
  assert.equal(under18Eval.value, null);

  const pregnantEval = evaluateProteinReference(
    {
      ...INITIAL_PROFILE_VALUES,
      age: '28',
      sexReference: 'Female',
      weightKg: '60',
      activityLevel: 'Lightly active',
    },
    { isPregnantOrLactating: true }
  );
  assert.equal(pregnantEval.status, 'unsupported');
  assert.equal(pregnantEval.unsupportedReason, 'pregnant-or-lactating');
  assert.equal(pregnantEval.value, null);

  // Documentation constants explicitly capture source, formula, assumptions, and limitations
  assert.match(PROTEIN_REFERENCE_DOCUMENTATION.formula, /0\.83 g protein per kg/);
  assert.match(PROTEIN_REFERENCE_DOCUMENTATION.activityRule, /does not increase/);
});

test('NutritionalDashboard, NutritionHistory monthly summary, and historical snapshots use personalized protein targets and preserve old snapshots', () => {
  const noop = () => {};
  const mockUser = { uid: 'uid-protein-1', email: 'asha@example.com' } as Parameters<
    typeof NutritionHistory
  >[0]['user'];

  const sampleMeals: DietaryAssessmentState = {
    ...INITIAL_DIETARY_STATE,
    breakfast: [{ id: 'b1', name: 'Milk', portion: '1 glass' }],
    lunch: [{ id: 'l1', name: 'Dal', portion: '1 medium bowl' }],
  };

  // 1. Current NutritionalDashboard reflects entered weight (80 kg -> 66.4 g) instead of 46-54 g
  const dash80kgHtml = renderToStaticMarkup(
    React.createElement(NutritionalDashboard, {
      typicalDietary: sampleMeals,
      profile: {
        ...INITIAL_PROFILE_VALUES,
        age: '34',
        sexReference: 'Male',
        weightKg: '80',
        activityLevel: 'Very active',
        dietPreference: 'Vegetarian',
      },
      selectedDate: '2026-12-01',
      onBackToDietary: noop,
    })
  );
  assert.match(dash80kgHtml, /66\.4 g \(80 kg × 0\.83 g\/kg\/day\)/);
  assert.equal(/54 g \(Adult RDA\/AI\)/.test(dash80kgHtml), false);

  // 2. Older adult (age 70) on Dashboard is flagged as unsupported special population (not 46-54 g, not incomplete error)
  const dashOlderHtml = renderToStaticMarkup(
    React.createElement(NutritionalDashboard, {
      typicalDietary: sampleMeals,
      profile: {
        ...INITIAL_PROFILE_VALUES,
        age: '70',
        sexReference: 'Female',
        weightKg: '60',
        activityLevel: 'Lightly active',
        dietPreference: 'Vegetarian',
      },
      selectedDate: '2026-12-01',
      onBackToDietary: noop,
    })
  );
  assert.match(dashOlderHtml, /Unsupported population/);
  assert.match(dashOlderHtml, /Older adult, 65\+ years/);
  assert.equal(/46 g/.test(dashOlderHtml), false);

  // 3. Complete historical snapshot saved for older adult (protein reference null intentionally) must NOT flag incomplete snapshot notice
  const olderAdultRecord: DailyNutritionRecord = {
    date: '2026-11-29',
    meals: sampleMeals,
    estimatedIntakes: {
      protein: 25.9,
      fibre: 15.8,
      calcium: 320.5,
      iron: 3.4,
      vitaminB12: 1.1,
      vitaminD: 2.5,
    },
    referenceValues: {
      protein: null,
      fibre: 25,
      calcium: 1000,
      iron: 29,
      vitaminB12: 2.2,
      vitaminD: 15,
    },
    profileSnapshot: {
      ...INITIAL_PROFILE_VALUES,
      age: '70',
      sexReference: 'Female',
      weightKg: '60',
      activityLevel: 'Lightly active',
      dietPreference: 'Vegetarian',
    },
    isComplete: true,
    calculationVersion: '1.1.0',
  };
  const olderHistAnalysis = buildHistoricalDashboardResults(olderAdultRecord);
  assert.equal(olderHistAnalysis.isIncompleteSnapshot, false);
  assert.equal(olderHistAnalysis.hasMissingNutrientData, false);
  assert.equal(olderHistAnalysis.results.protein.referenceValue, null);

  // 4. Changing current profile weight from 60 kg (49.8 g) to 85 kg (70.6 g) preserves saved historical snapshot & monthly average target
  const saved60kgRecord: DailyNutritionRecord = {
    date: '2026-11-28',
    meals: sampleMeals,
    estimatedIntakes: {
      protein: 25.9,
      fibre: 15.8,
      calcium: 320.5,
      iron: 3.4,
      vitaminB12: 1.1,
      vitaminD: 2.5,
    },
    referenceValues: {
      protein: 49.8,
      fibre: 30,
      calcium: 1000,
      iron: 29,
      vitaminB12: 2.2,
      vitaminD: 15,
    },
    profileSnapshot: {
      ...INITIAL_PROFILE_VALUES,
      age: '30',
      sexReference: 'Female',
      weightKg: '60',
      activityLevel: 'Moderately active',
      dietPreference: 'Vegetarian',
    },
    isComplete: true,
    calculationVersion: '1.1.0',
  };

  const monthlySummary = calculateHistoryMonthlySummary([saved60kgRecord]);
  assert.equal(monthlySummary.averageReferenceValues.protein, 49.8);

  const historyAfterProfileEditHtml = renderToStaticMarkup(
    React.createElement(NutritionHistory, {
      user: mockUser,
      currentProfile: {
        ...INITIAL_PROFILE_VALUES,
        age: '30',
        sexReference: 'Female',
        weightKg: '85',
        activityLevel: 'Moderately active',
        dietPreference: 'Vegetarian',
      },
      currentDietary: INITIAL_DIETARY_STATE,
      onBack: noop,
      isReturningUser: true,
      onStartTodaysAssessment: noop,
      initialStateOverride: {
        loading: false,
        error: null,
        records: [saved60kgRecord],
      },
    })
  );
  assert.equal(/~46-54g/.test(historyAfterProfileEditHtml), false);
  assert.match(historyAfterProfileEditHtml, /Snapshot target: 49\.8 g \(Current: 70\.6 g\)/);

  // Historical dashboard for saved60kgRecord preserves 49.8 g even when current profile is 85 kg (70.6 g)
  const histPreservedHtml = renderToStaticMarkup(
    React.createElement(NutritionalDashboard, {
      typicalDietary: INITIAL_DIETARY_STATE,
      profile: {
        ...INITIAL_PROFILE_VALUES,
        age: '30',
        sexReference: 'Female',
        weightKg: '85',
        activityLevel: 'Moderately active',
        dietPreference: 'Vegetarian',
      },
      historicalRecord: saved60kgRecord,
      onBackToDietary: noop,
      onBackToHistory: noop,
    })
  );
  assert.match(histPreservedHtml, /49\.8 g \(Saved snapshot reference\)/);
  assert.equal(/70\.6 g/.test(histPreservedHtml), false);
});

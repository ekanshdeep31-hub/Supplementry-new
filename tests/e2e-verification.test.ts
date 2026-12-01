import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { StepHeader } from '../src/components/StepHeader.tsx';
import { OnboardingForm } from '../src/components/OnboardingForm.tsx';
import { ProfileSummary } from '../src/components/ProfileSummary.tsx';
import { DietaryAssessment } from '../src/components/DietaryAssessment.tsx';
import { DietarySummary } from '../src/components/DietarySummary.tsx';
import { NutritionalDashboard } from '../src/components/NutritionalDashboard.tsx';
import { SupplementDiscovery } from '../src/components/SupplementDiscovery.tsx';
import { NutrientDetail } from '../src/components/NutrientDetail.tsx';
import { ProductVerification } from '../src/components/ProductVerification.tsx';
import { ProductDetail } from '../src/components/ProductDetail.tsx';
import { ProductComparison } from '../src/components/ProductComparison.tsx';

import {
  INITIAL_PROFILE_VALUES,
  UserProfileFormValues,
} from '../src/types/profile.ts';
import { validateField, validateProfileForm } from '../src/utils/validation.ts';
import {
  DietaryAssessmentState,
  FoodEntry,
  INITIAL_DIETARY_STATE,
  MAX_FOOD_ENTRIES_PER_MEAL,
  SAMPLE_INDIAN_FOODS,
  STANDARD_PORTIONS,
} from '../src/types/dietary.ts';
import {
  NUTRIENTS,
  getContributingFoodsForNutrient,
} from '../src/types/nutrients.ts';
import {
  DISCOVERY_NUTRIENTS,
  getContextualNutrientHighlights,
} from '../src/types/supplements.ts';
import {
  PRODUCT_CATEGORIES,
  SAMPLE_PRODUCTS,
} from '../src/types/products.ts';
import { AuthScreen } from '../src/components/AuthScreen.tsx';
import {
  firebaseConfigError,
  mapFirebaseAuthError,
  mapFirestoreErrorMessage,
} from '../src/lib/firebase.ts';
import {
  MEAL_KEYS,
  buildMealDocumentPayload,
  buildParentAccountPayload,
  isValidMealKey,
  normalizeLoadedUserData,
  resolveLoadedUserAccountData,
  sanitizeComparedIdsForStorage,
  sanitizeDietaryForStorage,
  sanitizeMealEntriesForStorage,
  sanitizeProfileForStorage,
} from '../src/services/userDataService.ts';

const noop = () => {};

test('Screen 1 validation: rejects missing required fields and invalid ranges, accepts valid values with empty optional fields', () => {
  const emptyErrors = validateProfileForm(INITIAL_PROFILE_VALUES);
  assert.ok(emptyErrors.age, 'Age is required');
  assert.ok(emptyErrors.dietPreference, 'Diet preference is required');
  assert.ok(emptyErrors.activityLevel, 'Activity level is required');
  assert.equal(emptyErrors.name, undefined, 'Name is optional');
  assert.equal(emptyErrors.heightCm, undefined, 'Height is optional');
  assert.equal(emptyErrors.weightKg, undefined, 'Weight is optional');
  assert.equal(emptyErrors.sexReference, undefined, 'Sex reference is optional');

  // Invalid age values
  assert.ok(
    validateField('age', { ...INITIAL_PROFILE_VALUES, age: '17' }),
    'Rejects age under 18'
  );
  assert.ok(
    validateField('age', { ...INITIAL_PROFILE_VALUES, age: '121' }),
    'Rejects age over 120'
  );
  assert.ok(
    validateField('age', { ...INITIAL_PROFILE_VALUES, age: '25.5' }),
    'Rejects non-integer age'
  );

  // Invalid height and weight values
  assert.ok(
    validateField('heightCm', { ...INITIAL_PROFILE_VALUES, heightCm: '40' }),
    'Rejects height < 50 cm'
  );
  assert.ok(
    validateField('heightCm', { ...INITIAL_PROFILE_VALUES, heightCm: '270' }),
    'Rejects height > 260 cm'
  );
  assert.ok(
    validateField('weightKg', { ...INITIAL_PROFILE_VALUES, weightKg: '15' }),
    'Rejects weight < 20 kg'
  );
  assert.ok(
    validateField('weightKg', { ...INITIAL_PROFILE_VALUES, weightKg: '320' }),
    'Rejects weight > 300 kg'
  );

  // Valid minimal profile (only required fields)
  const validMinimal: UserProfileFormValues = {
    name: '',
    age: '29',
    dietPreference: 'Vegetarian',
    heightCm: '',
    weightKg: '',
    activityLevel: 'Moderately active',
    sexReference: '',
  };
  assert.deepEqual(validateProfileForm(validMinimal), {});

  // Valid full profile
  const validFull: UserProfileFormValues = {
    name: 'Aarav Sharma',
    age: '34',
    dietPreference: 'Eggetarian',
    heightCm: '174',
    weightKg: '71.5',
    activityLevel: 'Lightly active',
    sexReference: 'Male',
  };
  assert.deepEqual(validateProfileForm(validFull), {});
});

test('Screen 1 components render expected copy, required/optional fields, and preserved summary values', () => {
  const formHtml = renderToStaticMarkup(
    React.createElement(OnboardingForm, {
      values: INITIAL_PROFILE_VALUES,
      onChange: noop,
      onSubmitSuccess: noop,
    })
  );
  assert.match(formHtml, /Let&#x27;s get to know you\./);
  assert.match(formHtml, /Welcome to Nutritionry/);
  assert.match(formHtml, /A few details will help us understand your nutritional needs/);
  assert.match(formHtml, /Continue/);

  const summaryHtml = renderToStaticMarkup(
    React.createElement(ProfileSummary, {
      values: {
        name: 'Meera Nair',
        age: '31',
        dietPreference: 'Vegetarian',
        heightCm: '162',
        weightKg: '',
        activityLevel: 'Very active',
        sexReference: 'Female',
      },
      onEdit: noop,
      onReset: noop,
    })
  );
  assert.match(summaryHtml, /Your profile is ready!/);
  assert.match(summaryHtml, /Meera Nair/);
  assert.match(summaryHtml, /31 years/);
  assert.match(summaryHtml, /162 cm/);
  assert.match(summaryHtml, /Not provided/);
  assert.match(summaryHtml, /Edit details/);
  assert.match(summaryHtml, /Start over/);
});

test('Screen 2 Typical Dietary Assessment includes all 4 meals, broad categories, specific food choices, 7 portions, and omits Daily Food Diary', () => {
  assert.ok(SAMPLE_INDIAN_FOODS.length >= 16);
  assert.equal(STANDARD_PORTIONS.length, 7);

  const sampleDietary: DietaryAssessmentState = {
    breakfast: [{ id: '1', name: 'Idli', portion: '2 pieces' }],
    lunch: [
      { id: '2', name: 'Dal', portion: '1 medium bowl' },
      { id: '3', name: 'Roti / Chapati', portion: '2 pieces' },
    ],
    eveningSnacks: [{ id: '4', name: 'Khichdi', portion: '1 small bowl', isCustom: true }],
    dinner: [{ id: '5', name: 'Paneer', portion: '1 medium bowl' }],
  };

  const assessmentHtml = renderToStaticMarkup(
    React.createElement(DietaryAssessment, {
      values: sampleDietary,
      onChange: noop,
      onBack: noop,
      onContinue: noop,
    })
  );
  assert.match(assessmentHtml, /Let&#x27;s understand what you eat\./);
  assert.match(assessmentHtml, /1\. Breakfast/);
  assert.match(assessmentHtml, /2\. Lunch/);
  assert.match(assessmentHtml, /3\. Evening snacks/);
  assert.match(assessmentHtml, /4\. Dinner/);
  assert.equal(
    /Daily food diary/i.test(assessmentHtml),
    false,
    'Daily Food Diary must not appear in MVP'
  );

  const summaryHtml = renderToStaticMarkup(
    React.createElement(DietarySummary, {
      values: sampleDietary,
      onEdit: noop,
      onBackToProfile: noop,
    })
  );
  assert.match(summaryHtml, /Idli/);
  assert.match(summaryHtml, /Khichdi/);
  assert.match(summaryHtml, /1 small bowl/);
});

test('Screen 3 Nutritional Dashboard reflects Screen 2 entries, shows all 6 nutrients, handles empty state, and avoids invented calculations', () => {
  assert.equal(NUTRIENTS.length, 6);

  const emptyHtml = renderToStaticMarkup(
    React.createElement(NutritionalDashboard, {
      typicalDietary: INITIAL_DIETARY_STATE,
      onBackToDietary: noop,
    })
  );
  assert.match(emptyHtml, /No typical-day foods recorded yet/);

  const populatedDietary: DietaryAssessmentState = {
    breakfast: [{ id: '1', name: 'Milk', portion: '1 glass' }],
    lunch: [
      { id: '2', name: 'Dal', portion: '1 medium bowl' },
      { id: '3', name: 'Vegetables', portion: '1 medium bowl' },
    ],
    eveningSnacks: [{ id: '4', name: 'Millet Ladoo', portion: '1 medium piece', isCustom: true }],
    dinner: [],
  };

  const proteinMatches = getContributingFoodsForNutrient(
    populatedDietary,
    NUTRIENTS.find((n) => n.id === 'protein')!
  );
  assert.deepEqual(
    proteinMatches.matchedFoods.map((f) => f.name),
    ['Milk', 'Dal']
  );
  assert.deepEqual(
    proteinMatches.customFoods.map((f) => f.name),
    ['Millet Ladoo']
  );

  const dashHtml = renderToStaticMarkup(
    React.createElement(NutritionalDashboard, {
      typicalDietary: populatedDietary,
      onBackToDietary: noop,
    })
  );
  for (const n of ['Protein', 'Fibre', 'Vitamin B12', 'Vitamin D', 'Calcium', 'Iron']) {
    assert.ok(dashHtml.includes(n), `Dashboard displays ${n}`);
  }
  assert.match(dashHtml, /ICMR-NIN 2020/);
  assert.match(dashHtml, /Millet Ladoo/);
  assert.equal(
    /Daily View/i.test(dashHtml),
    false,
    'Daily View must not appear in simplified MVP'
  );
});

test('Screen 4 Supplement Discovery uses profile/dietary context safely and NutrientDetail includes all 8 sections', () => {
  assert.equal(DISCOVERY_NUTRIENTS.length, 6);

  const veganProfile: UserProfileFormValues = {
    name: '',
    age: '28',
    dietPreference: 'Vegan',
    heightCm: '',
    weightKg: '',
    activityLevel: 'Lightly active',
    sexReference: '',
  };
  const plantDietary: DietaryAssessmentState = {
    breakfast: [{ id: '1', name: 'Poha', portion: '1 medium bowl' }],
    lunch: [{ id: '2', name: 'Dal', portion: '1 medium bowl' }],
    eveningSnacks: [{ id: '3', name: 'Nuts', portion: '1 small bowl' }],
    dinner: [{ id: '4', name: 'Vegetables', portion: '1 medium bowl' }],
  };

  const highlights = getContextualNutrientHighlights(veganProfile, plantDietary);
  assert.ok(highlights.length >= 2 && highlights.length <= 4);
  assert.ok(
    highlights.some((h) => h.nutrient.id === 'vitamin-b12'),
    'Highlights B12 context for vegan diet'
  );

  const discoveryHtml = renderToStaticMarkup(
    React.createElement(SupplementDiscovery, {
      profile: veganProfile,
      typicalDietary: plantDietary,
      onBackToDashboard: noop,
      onContinueToVerification: noop,
    })
  );
  assert.match(discoveryHtml, /Explore based on your nutrition profile/);
  assert.match(discoveryHtml, /Explore all nutrients/);
  assert.match(discoveryHtml, /Explore this nutrient/);
  assert.equal(/You need this supplement/i.test(discoveryHtml), false);

  for (const nutrient of DISCOVERY_NUTRIENTS) {
    const detailHtml = renderToStaticMarkup(
      React.createElement(NutrientDetail, {
        nutrient,
        onBack: noop,
      })
    );
    assert.match(detailHtml, /1\. What is this nutrient\?/);
    assert.match(detailHtml, /2\. Why is it important\?/);
    assert.match(detailHtml, /3\. Common dietary food sources/);
    assert.match(detailHtml, /4\. Factors affecting absorption/);
    assert.match(detailHtml, /5\. Overview of available supplement forms/);
    assert.match(detailHtml, /6\. General evidence and limitations/);
    assert.match(detailHtml, /7\. Safety considerations/);
    assert.match(
      detailHtml,
      /8\. Potential medication interactions and when to seek professional advice/
    );
  }
});

test('Screen 5 Product Verification & Comparison covers all 6 categories, never assigns Independently verified to fictional products, and compares up to 3 products', () => {
  assert.equal(PRODUCT_CATEGORIES.length, 6);
  for (const category of PRODUCT_CATEGORIES) {
    assert.ok(
      SAMPLE_PRODUCTS.some((p) => p.category === category),
      `Has sample products in ${category}`
    );
  }

  for (const product of SAMPLE_PRODUCTS) {
    assert.notEqual(
      product.labReport.verificationStatus as string,
      'Independently verified',
      `Fictional sample product ${product.id} must never display a real verified status`
    );
  }

  const verificationHtml = renderToStaticMarkup(
    React.createElement(ProductVerification, {
      comparedProductIds: [SAMPLE_PRODUCTS[0].id, SAMPLE_PRODUCTS[2].id],
      onChangeComparedIds: noop,
      onBackToDiscovery: noop,
    })
  );
  assert.match(verificationHtml, /Product verification/);
  assert.match(verificationHtml, /Product comparison \(2 of 3 selected\)/);
  assert.match(verificationHtml, /Back to Supplement Discovery/);

  const detailHtml = renderToStaticMarkup(
    React.createElement(ProductDetail, {
      product: SAMPLE_PRODUCTS[0],
      isCompared: false,
      canAddToCompare: false,
      onToggleCompare: noop,
      onBack: noop,
    })
  );
  assert.match(detailHtml, /Manufacturer-provided claims/);
  assert.match(detailHtml, /Laboratory report verification/);
  assert.match(detailHtml, /3 of 3 compared/);

  const comparisonHtml = renderToStaticMarkup(
    React.createElement(ProductComparison, {
      products: SAMPLE_PRODUCTS.slice(0, 3),
      onRemoveProduct: noop,
      onClearAll: noop,
      onViewProduct: noop,
    })
  );
  assert.match(comparisonHtml, /Product comparison \(3 of 3 selected\)/);
  assert.match(comparisonHtml, /no product is declared medically superior/);
});

test('StepHeader renders accurate Step 1-5 progress indicators', () => {
  for (const step of [1, 2, 3, 4, 5]) {
    const html = renderToStaticMarkup(
      React.createElement(StepHeader, {
        currentStep: step,
        totalSteps: 5,
      })
    );
    assert.match(html, new RegExp(`Step ${step} of 5`));
  }

  const authedHtml = renderToStaticMarkup(
    React.createElement(StepHeader, {
      currentStep: 2,
      totalSteps: 5,
      userEmail: 'ekansh@example.com',
      onSignOut: noop,
    })
  );
  assert.match(authedHtml, /ekansh@example\.com/);
  assert.match(authedHtml, /Sign out/);
});

test('AuthScreen renders Email/Password sign-in and registration controls and Firebase config is valid', () => {
  assert.equal(firebaseConfigError, null);
  const authHtml = renderToStaticMarkup(React.createElement(AuthScreen));
  assert.match(authHtml, /Sign in to Nutritionry/);
  assert.match(authHtml, /Understand your nutrition\. Track your progress\./);
  assert.match(authHtml, /Create account/);
  assert.match(authHtml, /Email address/);
  assert.match(authHtml, /Password/);
});

test('Firebase auth and Firestore error mappers return user-friendly messages', () => {
  assert.match(
    mapFirebaseAuthError({ code: 'auth/invalid-credential' }),
    /Incorrect email or password/
  );
  assert.match(
    mapFirebaseAuthError({ code: 'auth/email-already-in-use' }),
    /already exists/
  );
  assert.match(
    mapFirebaseAuthError({ code: 'auth/weak-password' }),
    /at least 6 characters/
  );
  assert.match(
    mapFirebaseAuthError({ code: 'auth/internal-error' }),
    /Unable to complete authentication right now \(auth\/internal-error\)\./
  );
  assert.match(
    mapFirestoreErrorMessage(new Error('Missing or insufficient permissions')),
    /permission/
  );
});

test('Firestore sanitization and normalization enforce schema bounds and recover missing fields safely', () => {
  const sanitizedProfile = sanitizeProfileForStorage({
    name: '  Riya  ',
    age: '29',
    dietPreference: 'Vegetarian',
    heightCm: '165',
    weightKg: '58',
    activityLevel: 'Moderately active',
    sexReference: 'Female',
  });
  assert.equal(sanitizedProfile.name, 'Riya');

  const sanitizedDietary = sanitizeDietaryForStorage({
    breakfast: [{ id: 'f1', name: '  Idli  ', portion: '2 pieces' }],
    lunch: [{ id: 'f2', name: 'Khichdi', portion: '1 medium bowl', isCustom: true }],
    eveningSnacks: [],
    dinner: [],
  });
  assert.equal(sanitizedDietary.breakfast[0].name, 'Idli');
  assert.equal('isCustom' in sanitizedDietary.breakfast[0], false);
  assert.equal(sanitizedDietary.lunch[0].isCustom, true);

  const validIds = SAMPLE_PRODUCTS.map((p) => p.id);
  const sanitizedCompared = sanitizeComparedIdsForStorage([
    validIds[0],
    validIds[0],
    'non-existent-id',
    validIds[1],
    validIds[2],
    validIds[3],
  ]);
  assert.deepEqual(sanitizedCompared, [validIds[0], validIds[1], validIds[2]]);

  const normalizedEmpty = normalizeLoadedUserData(null);
  assert.equal(normalizedEmpty.isProfileCompleted, false);
  assert.equal(normalizedEmpty.isDietaryCompleted, false);
  assert.deepEqual(normalizedEmpty.comparedProductIds, []);
});

test('Dietary sanitization enforces 12-entry limit and validates entries at index 0, middle, last permitted index (11), and beyond limit', () => {
  assert.equal(MAX_FOOD_ENTRIES_PER_MEAL, 12);

  // Build 13 valid entries (indices 0..12)
  const thirteenValidEntries: FoodEntry[] = Array.from({ length: 13 }, (_, idx) => ({
    id: `entry-${idx}`,
    name: `Food ${idx}`,
    portion: '1 medium bowl',
    ...(idx % 2 === 1 ? { isCustom: true } : {}),
  }));

  const sanitizedThirteen = sanitizeDietaryForStorage({
    breakfast: thirteenValidEntries,
    lunch: [],
    eveningSnacks: [],
    dinner: [],
  });

  // Keeps indices 0..11 (12 items), drops 13th entry beyond limit
  assert.equal(sanitizedThirteen.breakfast.length, 12);
  assert.equal(sanitizedThirteen.breakfast[0].id, 'entry-0');
  assert.equal(sanitizedThirteen.breakfast[5].id, 'entry-5');
  assert.equal(sanitizedThirteen.breakfast[11].id, 'entry-11');

  // Invalid entries at index 0, middle (index 5), and last permitted (index 11) are filtered out
  const invalidAtPositions = [
    { id: '', name: 'Invalid Index 0', portion: '1 medium bowl' },
    ...thirteenValidEntries.slice(1, 5),
    { id: 'bad-middle', name: '   ', portion: '1 medium bowl' },
    ...thirteenValidEntries.slice(6, 11),
    { id: 'bad-11', name: '', portion: '1 cup' },
  ] as unknown as FoodEntry[];

  const sanitizedInvalidPositions = sanitizeDietaryForStorage({
    breakfast: invalidAtPositions,
    lunch: [],
    eveningSnacks: [],
    dinner: [],
  });
  assert.equal(sanitizedInvalidPositions.breakfast.length, 9);
  assert.equal(sanitizedInvalidPositions.breakfast[0].id, 'entry-1');
  assert.equal(
    sanitizedInvalidPositions.breakfast.some((e) => e.id === 'bad-middle'),
    false
  );
  assert.equal(
    sanitizedInvalidPositions.breakfast.some((e) => e.id === 'bad-11'),
    false
  );
  assert.equal(
    sanitizedInvalidPositions.breakfast[sanitizedInvalidPositions.breakfast.length - 1].id,
    'entry-10'
  );
});

test('Compared product IDs sanitization validates indices 0, 1, 2 and rejects invalid IDs or 4th entry beyond limit', () => {
  const validIds = SAMPLE_PRODUCTS.map((p) => p.id);

  // Invalid entries at position 0, 1, and 2 are skipped while valid entries up to 3 are kept
  const withInvalidPositions = sanitizeComparedIdsForStorage([
    'invalid-id-0',
    validIds[0],
    'invalid id with spaces',
    validIds[1],
    validIds[2],
    validIds[3],
  ]);
  assert.deepEqual(withInvalidPositions, [
    validIds[0],
    validIds[1],
    validIds[2],
  ]);

  // Exactly 3 valid entries at indices 0, 1, 2
  const exactlyThree = sanitizeComparedIdsForStorage([
    validIds[0],
    validIds[4],
    validIds[8],
  ]);
  assert.deepEqual(exactlyThree, [validIds[0], validIds[4], validIds[8]]);
});

test('firestore.rules enforces /users/{uid} and /users/{uid}/meals/{mealType} security, 12-entry meal validation, and comparedProductIds checks', () => {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  const rulesText = fs.readFileSync(rulesPath, 'utf8');

  // Security boundaries preserved
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  assert.match(rulesText, /allow list: if false;/);
  assert.match(rulesText, /function isOwner\(userId\) \{\s*return isSignedIn\(\) && request\.auth\.uid == userId;/);

  // Subcollection match for meals with strict mealType validation and no listing
  assert.match(rulesText, /match \/meals\/\{mealType\} \{/);
  assert.match(rulesText, /function isValidMealType\(mealType\)/);
  for (const mealKey of ['breakfast', 'lunch', 'eveningSnacks', 'dinner']) {
    assert.ok(
      rulesText.includes(`'${mealKey}'`),
      `firestore.rules allows valid mealType '${mealKey}'`
    );
  }
  assert.match(rulesText, /function isValidMealDocument\(data, userId, mealType\)/);
  assert.match(rulesText, /data\.uid == request\.auth\.uid/);
  assert.match(rulesText, /data\.mealType == mealType/);
  assert.match(rulesText, /data\.updatedAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.uid == existing\(\)\.uid/);
  assert.match(rulesText, /incoming\(\)\.mealType == existing\(\)\.mealType/);

  // Legacy parent dietary backward-compatibility: forbidden on create, immutable if present on update
  assert.match(rulesText, /!\('dietary' in incoming\(\)\)/);
  assert.match(
    rulesText,
    /\(!\('dietary' in incoming\(\)\) \|\| \('dietary' in existing\(\) && incoming\(\)\.dietary == existing\(\)\.dietary\)\)/
  );

  // Max 12 meal entries and explicit checks for indices 0..11
  assert.match(rulesText, /items\.size\(\) <= 12/);
  for (let i = 0; i < 12; i += 1) {
    assert.ok(
      rulesText.includes(`isValidFoodEntry(items[${i}])`),
      `firestore.rules validates meal entry index ${i}`
    );
  }
  assert.equal(rulesText.includes('items[12]'), false);

  // Max 3 comparedProductIds and explicit checks for indices 0..2 with safe ID validation
  assert.match(rulesText, /ids\.size\(\) <= 3/);
  assert.match(rulesText, /function isValidProductId\(id\)/);
  assert.match(rulesText, /id\.size\(\) <= 64/);
  assert.match(rulesText, /id\.matches\('\^\[a-zA-Z0-9_\\\\-\]\+\$'\)/);
  for (let i = 0; i < 3; i += 1) {
    assert.ok(
      rulesText.includes(`isValidProductId(ids[${i}])`),
      `firestore.rules validates comparedProductIds index ${i}`
    );
  }
});

test('Option 1 payload builders separate parent account fields and individual meal documents cleanly', () => {
  const uid = 'user-uid-123';
  const validProductId = SAMPLE_PRODUCTS[0].id;
  const sentinelTime = { _methodName: 'serverTimestamp' };

  const parentPayload = buildParentAccountPayload(
    uid,
    {
      profile: {
        name: 'Aarav',
        age: '30',
        dietPreference: 'Vegetarian',
        heightCm: '175',
        weightKg: '70',
        activityLevel: 'Moderately active',
        sexReference: 'Male',
      },
      isProfileCompleted: true,
      isDietaryCompleted: true,
      comparedProductIds: [validProductId],
    },
    sentinelTime
  );

  assert.deepEqual(Object.keys(parentPayload).sort(), [
    'comparedProductIds',
    'isDietaryCompleted',
    'isProfileCompleted',
    'profile',
    'uid',
    'updatedAt',
  ]);
  assert.equal('dietary' in parentPayload, false);
  assert.equal(parentPayload.uid, uid);
  assert.deepEqual(parentPayload.comparedProductIds, [validProductId]);
  assert.equal(parentPayload.updatedAt, sentinelTime);

  assert.equal(isValidMealKey('breakfast'), true);
  assert.equal(isValidMealKey('brunch'), false);

  assert.throws(
    () =>
      buildMealDocumentPayload(
        uid,
        'brunch' as unknown as (typeof MEAL_KEYS)[number],
        [],
        sentinelTime
      ),
    /Invalid mealType/
  );

  const fourteenItems: FoodEntry[] = Array.from({ length: 14 }, (_, idx) => ({
    id: `item-${idx}`,
    name: `Food ${idx}`,
    portion: '1 medium bowl',
    isCustom: idx % 2 === 0,
  }));

  const mealPayload = buildMealDocumentPayload(
    uid,
    'lunch',
    fourteenItems,
    sentinelTime
  );
  assert.deepEqual(Object.keys(mealPayload).sort(), [
    'items',
    'mealType',
    'uid',
    'updatedAt',
  ]);
  assert.equal(mealPayload.uid, uid);
  assert.equal(mealPayload.mealType, 'lunch');
  assert.equal(mealPayload.items.length, 12);
  assert.equal(mealPayload.items[11].id, 'item-11');
  assert.equal(mealPayload.updatedAt, sentinelTime);

  const sanitizedBadMeal = sanitizeMealEntriesForStorage([
    { id: '', name: 'Missing ID', portion: '1 cup' },
    { id: 'ok-1', name: 'Poha', portion: '1 medium bowl' },
    { id: 'bad-portion', name: 'Dal', portion: 'invalid-portion' },
  ]);
  assert.equal(sanitizedBadMeal.length, 2);
  assert.equal(sanitizedBadMeal[0].id, 'ok-1');
  assert.equal(sanitizedBadMeal[1].portion, '1 medium bowl');
});

test('Backward-compatible loading migrates legacy parent dietary entries, prefers subcollection docs, and persists across reload', () => {
  const uid = 'user-legacy-1';
  const validIds = [SAMPLE_PRODUCTS[0].id, SAMPLE_PRODUCTS[1].id];

  // 1. Brand-new user with no documents
  const emptyResolved = resolveLoadedUserAccountData(null, {});
  assert.equal(emptyResolved.hasAnyData, false);
  assert.deepEqual(emptyResolved.mealsToMigrate, []);

  // 2. Legacy user: meals only exist inside parent /users/{uid}.dietary
  const legacyParent = {
    uid,
    profile: {
      name: 'Kavya',
      age: '27',
      dietPreference: 'Vegetarian',
      heightCm: '160',
      weightKg: '55',
      activityLevel: 'Lightly active',
      sexReference: 'Female',
    },
    isProfileCompleted: true,
    isDietaryCompleted: true,
    dietary: {
      breakfast: [{ id: 'b1', name: 'Poha', portion: '1 medium bowl' }],
      lunch: [{ id: 'l1', name: 'Dal', portion: '1 medium bowl' }],
      eveningSnacks: [],
      dinner: [{ id: 'd1', name: 'Roti / Chapati', portion: '2 pieces' }],
    },
    comparedProductIds: validIds,
  };

  const legacyResolved = resolveLoadedUserAccountData(legacyParent, {});
  assert.equal(legacyResolved.hasAnyData, true);
  assert.equal(legacyResolved.state.profile.name, 'Kavya');
  assert.equal(legacyResolved.state.dietary.breakfast[0].name, 'Poha');
  assert.equal(legacyResolved.state.dietary.lunch[0].name, 'Dal');
  assert.equal(legacyResolved.state.dietary.eveningSnacks.length, 0);
  assert.equal(legacyResolved.state.dietary.dinner[0].name, 'Roti / Chapati');
  assert.deepEqual(legacyResolved.state.comparedProductIds, validIds);
  assert.deepEqual(legacyResolved.mealsToMigrate, [
    'breakfast',
    'lunch',
    'dinner',
  ]);

  // 3. Partial migration: breakfast doc exists and overrides legacy breakfast; lunch still falls back
  const partialResolved = resolveLoadedUserAccountData(legacyParent, {
    breakfast: buildMealDocumentPayload(
      uid,
      'breakfast',
      [{ id: 'b-new', name: 'Idli', portion: '2 pieces' }],
      'ts'
    ),
  });
  assert.equal(partialResolved.state.dietary.breakfast[0].name, 'Idli');
  assert.equal(partialResolved.state.dietary.lunch[0].name, 'Dal');
  assert.deepEqual(partialResolved.mealsToMigrate, ['lunch', 'dinner']);

  // 4. Full round-trip reload after saving parent + all 4 subcollection docs (including Start over empty override)
  const resetParentPayload = buildParentAccountPayload(
    uid,
    {
      profile: INITIAL_PROFILE_VALUES,
      isProfileCompleted: false,
      isDietaryCompleted: false,
      comparedProductIds: [],
    },
    'ts'
  );
  const reloadedAfterReset = resolveLoadedUserAccountData(
    { ...legacyParent, ...resetParentPayload },
    {
      breakfast: buildMealDocumentPayload(uid, 'breakfast', [], 'ts'),
      lunch: buildMealDocumentPayload(uid, 'lunch', [], 'ts'),
      eveningSnacks: buildMealDocumentPayload(uid, 'eveningSnacks', [], 'ts'),
      dinner: buildMealDocumentPayload(uid, 'dinner', [], 'ts'),
    }
  );
  assert.equal(reloadedAfterReset.state.isProfileCompleted, false);
  assert.equal(reloadedAfterReset.state.isDietaryCompleted, false);
  assert.deepEqual(reloadedAfterReset.state.dietary, INITIAL_DIETARY_STATE);
  assert.deepEqual(reloadedAfterReset.mealsToMigrate, []);
});

test('Account-saved copy and saving indicators replace misleading session-only text in OnboardingForm, DietaryAssessment, and DietarySummary', () => {
  const onboardingHtml = renderToStaticMarkup(
    React.createElement(OnboardingForm, {
      values: INITIAL_PROFILE_VALUES,
      onChange: noop,
      onSubmitSuccess: noop,
      isSaving: true,
    })
  );
  assert.match(onboardingHtml, /Saved privately to your Nutritionry account/);
  assert.match(onboardingHtml, /Saving\.\.\./);
  assert.match(onboardingHtml, /disabled=""/);
  assert.equal(/No login required/i.test(onboardingHtml), false);
  assert.equal(/current browser session/i.test(onboardingHtml), false);

  const dietarySavingHtml = renderToStaticMarkup(
    React.createElement(DietaryAssessment, {
      values: INITIAL_DIETARY_STATE,
      onChange: noop,
      onBack: noop,
      onContinue: noop,
      isSaving: true,
    })
  );
  assert.match(dietarySavingHtml, /Saving\.\.\./);
  assert.match(dietarySavingHtml, /disabled=""/);

  const dietarySummaryHtml = renderToStaticMarkup(
    React.createElement(DietarySummary, {
      values: INITIAL_DIETARY_STATE,
      onEdit: noop,
      onBackToProfile: noop,
    })
  );
  assert.match(dietarySummaryHtml, /Step 2 details saved to your account/);
  assert.match(dietarySummaryHtml, /saved to your account/);
  assert.equal(/for this session/i.test(dietarySummaryHtml), false);
});




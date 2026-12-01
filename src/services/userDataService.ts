import { collection, deleteDoc, doc, getDoc, getDocs, orderBy, query, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  DietaryAssessmentState,
  FoodEntry,
  INITIAL_DIETARY_STATE,
  MAX_FOOD_ENTRIES_PER_MEAL,
  MealType,
  STANDARD_PORTIONS,
  StandardPortion,
} from '../types/dietary';
import { SAMPLE_PRODUCTS } from '../types/products';
import {
  ACTIVITY_LEVEL_OPTIONS,
  ActivityLevel,
  DIET_PREFERENCE_OPTIONS,
  DietPreference,
  INITIAL_PROFILE_VALUES,
  SEX_REFERENCE_OPTIONS,
  SexReference,
  UserProfileFormValues,
} from '../types/profile';
import { OperationType, auth, db, handleFirestoreError } from '../lib/firebase';
import { validateProfileForm } from '../utils/validation';

export interface PersistedUserState {
  profile: UserProfileFormValues;
  isProfileCompleted: boolean;
  dietary: DietaryAssessmentState;
  isDietaryCompleted: boolean;
  comparedProductIds: string[];
}

export interface SaveUserAccountOptions {
  includeParent?: boolean;
  meals?: MealType[];
}

export interface ResolvedLoadedUserAccount {
  hasAnyData: boolean;
  state: PersistedUserState;
  mealsToMigrate: MealType[];
}

export const MEAL_KEYS: MealType[] = [
  'breakfast',
  'lunch',
  'eveningSnacks',
  'dinner',
];

const VALID_MEAL_SET = new Set<string>(MEAL_KEYS);
const VALID_DIETS = new Set<string>(
  DIET_PREFERENCE_OPTIONS.map((item) => item.value)
);
const VALID_ACTIVITY = new Set<string>(
  ACTIVITY_LEVEL_OPTIONS.map((item) => item.value)
);
const VALID_SEX = new Set<string>(
  SEX_REFERENCE_OPTIONS.map((item) => item.value)
);
const VALID_PORTIONS = new Set<string>(STANDARD_PORTIONS);
const VALID_PRODUCT_IDS = new Set<string>(SAMPLE_PRODUCTS.map((p) => p.id));

export function isValidMealKey(value: string): value is MealType {
  return VALID_MEAL_SET.has(value);
}

export function sanitizeProfileForStorage(
  profile: UserProfileFormValues
): UserProfileFormValues {
  const dietPreference = VALID_DIETS.has(profile.dietPreference)
    ? (profile.dietPreference as DietPreference)
    : '';
  const activityLevel = VALID_ACTIVITY.has(profile.activityLevel)
    ? (profile.activityLevel as ActivityLevel)
    : '';
  const sexReference = VALID_SEX.has(profile.sexReference)
    ? (profile.sexReference as SexReference)
    : '';

  return {
    name: String(profile.name ?? '').trim().slice(0, 100),
    age: String(profile.age ?? '').trim().slice(0, 10),
    dietPreference,
    heightCm: String(profile.heightCm ?? '').trim().slice(0, 10),
    weightKg: String(profile.weightKg ?? '').trim().slice(0, 10),
    activityLevel,
    sexReference,
  };
}

function sanitizeFoodEntry(raw: unknown): FoodEntry | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const candidate = raw as Record<string, unknown>;

  const id = String(candidate.id ?? '')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, 128);
  const name = String(candidate.name ?? '')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, 80);
  const rawPortion = String(candidate.portion ?? '').trim();
  const portion: StandardPortion = VALID_PORTIONS.has(rawPortion)
    ? (rawPortion as StandardPortion)
    : '1 medium bowl';

  if (!id || !name) return null;

  const entry: FoodEntry = {
    id,
    name,
    portion,
  };

  if (typeof candidate.isCustom === 'boolean') {
    entry.isCustom = candidate.isCustom;
  }

  return entry;
}

export function sanitizeMealEntriesForStorage(rawList: unknown): FoodEntry[] {
  if (!Array.isArray(rawList)) return [];
  const cleaned: FoodEntry[] = [];
  for (const item of rawList) {
    if (cleaned.length >= MAX_FOOD_ENTRIES_PER_MEAL) break;
    const sanitized = sanitizeFoodEntry(item);
    if (sanitized) cleaned.push(sanitized);
  }
  return cleaned;
}

export function sanitizeDietaryForStorage(
  dietary: DietaryAssessmentState
): DietaryAssessmentState {
  return {
    breakfast: sanitizeMealEntriesForStorage(dietary.breakfast),
    lunch: sanitizeMealEntriesForStorage(dietary.lunch),
    eveningSnacks: sanitizeMealEntriesForStorage(dietary.eveningSnacks),
    dinner: sanitizeMealEntriesForStorage(dietary.dinner),
  };
}

export function sanitizeComparedIdsForStorage(ids: string[]): string[] {
  const unique: string[] = [];
  for (const id of ids) {
    if (typeof id !== 'string') continue;
    const trimmed = id.trim().slice(0, 64);
    if (
      trimmed &&
      VALID_PRODUCT_IDS.has(trimmed) &&
      !unique.includes(trimmed)
    ) {
      unique.push(trimmed);
    }
    if (unique.length >= 3) break;
  }
  return unique;
}

export function normalizeLoadedUserData(rawData: unknown): PersistedUserState {
  if (typeof rawData !== 'object' || rawData === null) {
    return {
      profile: INITIAL_PROFILE_VALUES,
      isProfileCompleted: false,
      dietary: INITIAL_DIETARY_STATE,
      isDietaryCompleted: false,
      comparedProductIds: [],
    };
  }

  const data = rawData as Record<string, unknown>;
  const rawProfile =
    typeof data.profile === 'object' && data.profile !== null
      ? (data.profile as UserProfileFormValues)
      : INITIAL_PROFILE_VALUES;
  const rawDietary =
    typeof data.dietary === 'object' && data.dietary !== null
      ? (data.dietary as DietaryAssessmentState)
      : INITIAL_DIETARY_STATE;
  const rawCompared = Array.isArray(data.comparedProductIds)
    ? data.comparedProductIds.filter(
        (item): item is string => typeof item === 'string'
      )
    : [];

  return {
    profile: sanitizeProfileForStorage(rawProfile),
    isProfileCompleted: Boolean(data.isProfileCompleted),
    dietary: sanitizeDietaryForStorage(rawDietary),
    isDietaryCompleted: Boolean(data.isDietaryCompleted),
    comparedProductIds: sanitizeComparedIdsForStorage(rawCompared),
  };
}

export function resolveLoadedUserAccountData(
  parentRaw: unknown | null,
  mealDocsRaw: Partial<Record<MealType, unknown | null>>
): ResolvedLoadedUserAccount {
  const hasParent = typeof parentRaw === 'object' && parentRaw !== null;
  const hasAnyMealDoc = MEAL_KEYS.some(
    (mealKey) =>
      typeof mealDocsRaw[mealKey] === 'object' && mealDocsRaw[mealKey] !== null
  );

  if (!hasParent && !hasAnyMealDoc) {
    return {
      hasAnyData: false,
      state: {
        profile: INITIAL_PROFILE_VALUES,
        isProfileCompleted: false,
        dietary: INITIAL_DIETARY_STATE,
        isDietaryCompleted: false,
        comparedProductIds: [],
      },
      mealsToMigrate: [],
    };
  }

  const normalizedParent = normalizeLoadedUserData(parentRaw);
  const parentRecord = hasParent ? (parentRaw as Record<string, unknown>) : {};
  const hasLegacyDietaryMap =
    typeof parentRecord.dietary === 'object' && parentRecord.dietary !== null;

  const resolvedDietary: DietaryAssessmentState = {
    breakfast: [],
    lunch: [],
    eveningSnacks: [],
    dinner: [],
  };
  const mealsToMigrate: MealType[] = [];

  for (const mealKey of MEAL_KEYS) {
    const mealDoc = mealDocsRaw[mealKey];
    if (typeof mealDoc === 'object' && mealDoc !== null) {
      const mealRecord = mealDoc as Record<string, unknown>;
      resolvedDietary[mealKey] = sanitizeMealEntriesForStorage(mealRecord.items);
    } else {
      resolvedDietary[mealKey] = normalizedParent.dietary[mealKey];
      if (hasLegacyDietaryMap && normalizedParent.dietary[mealKey].length > 0) {
        mealsToMigrate.push(mealKey);
      }
    }
  }

  return {
    hasAnyData: true,
    state: {
      profile: normalizedParent.profile,
      isProfileCompleted: normalizedParent.isProfileCompleted,
      dietary: resolvedDietary,
      isDietaryCompleted: normalizedParent.isDietaryCompleted,
      comparedProductIds: normalizedParent.comparedProductIds,
    },
    mealsToMigrate,
  };
}

export function buildParentAccountPayload(
  uid: string,
  state: Omit<PersistedUserState, 'dietary'>,
  timestampValue: unknown = serverTimestamp()
) {
  return {
    uid,
    profile: sanitizeProfileForStorage(state.profile),
    isProfileCompleted: Boolean(state.isProfileCompleted),
    isDietaryCompleted: Boolean(state.isDietaryCompleted),
    comparedProductIds: sanitizeComparedIdsForStorage(state.comparedProductIds),
    updatedAt: timestampValue,
  };
}

export function buildMealDocumentPayload(
  uid: string,
  mealType: MealType,
  items: FoodEntry[],
  timestampValue: unknown = serverTimestamp()
) {
  if (!isValidMealKey(mealType)) {
    throw new Error(`Invalid mealType: ${String(mealType)}`);
  }
  return {
    uid,
    mealType,
    items: sanitizeMealEntriesForStorage(items),
    updatedAt: timestampValue,
  };
}

export async function saveParentAccountData(
  uid: string,
  state: Omit<PersistedUserState, 'dietary'>
): Promise<void> {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }

  const path = `users/${uid}`;
  const payload = buildParentAccountPayload(uid, state);

  try {
    // Merge preserves any untouched legacy dietary field until migration is verified.
    await setDoc(doc(db, 'users', uid), payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveMealData(
  uid: string,
  mealType: MealType,
  items: FoodEntry[]
): Promise<void> {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }
  if (!isValidMealKey(mealType)) {
    throw new Error(`Invalid mealType: ${String(mealType)}`);
  }

  const path = `users/${uid}/meals/${mealType}`;
  const payload = buildMealDocumentPayload(uid, mealType, items);

  try {
    await setDoc(doc(db, 'users', uid, 'meals', mealType), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserAccountData(
  uid: string
): Promise<PersistedUserState | null> {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }

  const firestoreDb = db;
  const parentPath = `users/${uid}`;

  let parentSnap;
  try {
    parentSnap = await getDoc(doc(firestoreDb, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, parentPath);
  }

  const mealDocsRaw: Partial<Record<MealType, unknown | null>> = {};
  await Promise.all(
    MEAL_KEYS.map(async (mealKey) => {
      const mealPath = `users/${uid}/meals/${mealKey}`;
      try {
        const mealSnap = await getDoc(
          doc(firestoreDb, 'users', uid, 'meals', mealKey)
        );
        mealDocsRaw[mealKey] = mealSnap.exists() ? mealSnap.data() : null;
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, mealPath);
      }
    })
  );

  const resolved = resolveLoadedUserAccountData(
    parentSnap.exists() ? parentSnap.data() : null,
    mealDocsRaw
  );

  if (!resolved.hasAnyData) {
    return null;
  }

  // Non-destructive migration: backfill missing /users/{uid}/meals/{mealType} documents
  // from legacy parent dietary entries without deleting legacy parent data.
  if (resolved.mealsToMigrate.length > 0) {
    await Promise.all(
      resolved.mealsToMigrate.map((mealKey) =>
        saveMealData(uid, mealKey, resolved.state.dietary[mealKey]).catch(
          (migrationError) => {
            console.error(
              `Non-destructive migration pending for ${uid}/meals/${mealKey}:`,
              migrationError
            );
          }
        )
      )
    );
  }

  return resolved.state;
}

export async function saveUserAccountData(
  uid: string,
  state: PersistedUserState,
  options?: SaveUserAccountOptions
): Promise<void> {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }

  const includeParent = options?.includeParent !== false;
  const targetMeals = options?.meals ?? MEAL_KEYS;
  const uniqueMeals = Array.from(new Set(targetMeals)).filter(isValidMealKey);

  const tasks: Promise<void>[] = [];

  if (includeParent) {
    tasks.push(
      saveParentAccountData(uid, {
        profile: state.profile,
        isProfileCompleted: state.isProfileCompleted,
        isDietaryCompleted: state.isDietaryCompleted,
        comparedProductIds: state.comparedProductIds,
      })
    );
  }

  for (const mealKey of uniqueMeals) {
    tasks.push(saveMealData(uid, mealKey, state.dietary[mealKey]));
  }

  await Promise.all(tasks);
}

export interface DailyNutritionRecord {
  date: string; // YYYY-MM-DD
  meals: DietaryAssessmentState;
  estimatedIntakes: Record<string, number | null>;
  referenceValues: Record<string, number | null>;
  profileSnapshot: UserProfileFormValues;
  isComplete: boolean;
  calculationVersion?: string;
  updatedAt?: unknown;
}

export function buildDailyNutritionPayload(
  uid: string,
  dateStr: string,
  record: Omit<DailyNutritionRecord, 'date' | 'updatedAt'>,
  timestampValue: unknown = serverTimestamp()
) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new Error(`Invalid date format: ${String(dateStr)}`);
  }
  return {
    uid,
    date: dateStr,
    meals: sanitizeDietaryForStorage(record.meals),
    estimatedIntakes: record.estimatedIntakes,
    referenceValues: record.referenceValues,
    profileSnapshot: sanitizeProfileForStorage(record.profileSnapshot),
    isComplete: Boolean(record.isComplete),
    calculationVersion: record.calculationVersion ?? '1.0.0',
    updatedAt: timestampValue,
  };
}

export function normalizeDailyNutritionRecord(
  docId: string,
  rawData: unknown
): DailyNutritionRecord | null {
  if (typeof rawData !== 'object' || rawData === null) return null;
  const d = rawData as Record<string, unknown>;
  const rawMeals =
    typeof d.meals === 'object' && d.meals !== null
      ? (d.meals as DietaryAssessmentState)
      : INITIAL_DIETARY_STATE;

  return {
    date: String(d.date ?? docId),
    meals: sanitizeDietaryForStorage(rawMeals),
    estimatedIntakes:
      (d.estimatedIntakes as Record<string, number | null>) || {},
    referenceValues:
      (d.referenceValues as Record<string, number | null>) || {},
    profileSnapshot: sanitizeProfileForStorage(
      (d.profileSnapshot as UserProfileFormValues) || INITIAL_PROFILE_VALUES
    ),
    isComplete: Boolean(d.isComplete),
    calculationVersion: String(d.calculationVersion ?? '1.0.0'),
    updatedAt: d.updatedAt,
  };
}

export async function saveDailyNutritionRecord(
  uid: string,
  dateStr: string,
  record: Omit<DailyNutritionRecord, 'date' | 'updatedAt'>
): Promise<void> {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }
  const path = `users/${uid}/dailyNutrition/${dateStr}`;
  const payload = buildDailyNutritionPayload(uid, dateStr, record);

  try {
    await setDoc(doc(db, 'users', uid, 'dailyNutrition', dateStr), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadDailyNutritionRecord(
  uid: string,
  dateStr: string
): Promise<DailyNutritionRecord | null> {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new Error(`Invalid date format: ${String(dateStr)}`);
  }
  const path = `users/${uid}/dailyNutrition/${dateStr}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'dailyNutrition', dateStr));
    if (!snap.exists()) {
      return null;
    }
    return normalizeDailyNutritionRecord(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

export async function loadDailyNutritionHistory(
  uid: string
): Promise<DailyNutritionRecord[]> {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }
  const path = `users/${uid}/dailyNutrition`;
  try {
    const q = query(collection(db, 'users', uid, 'dailyNutrition'), orderBy('date', 'desc'));
    const snapshot = await getDocs(q);
    const records: DailyNutritionRecord[] = [];
    snapshot.forEach((docSnap) => {
      const normalized = normalizeDailyNutritionRecord(docSnap.id, docSnap.data());
      if (normalized) {
        records.push(normalized);
      }
    });
    return records;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export function validateDeleteRecordParams(
  authenticatedUid: string | null | undefined,
  targetUid: string,
  dateStr: string
): void {
  if (!authenticatedUid || !targetUid || authenticatedUid !== targetUid) {
    throw new Error('Unauthorized: you can only delete your own historical records.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new Error(`Invalid date format: ${String(dateStr)}`);
  }
}

export async function deleteDailyNutritionRecord(
  uid: string,
  dateStr: string
): Promise<void> {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }
  validateDeleteRecordParams(auth?.currentUser?.uid, uid, dateStr);
  const path = `users/${uid}/dailyNutrition/${dateStr}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'dailyNutrition', dateStr));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function hasValidCompletedProfile(
  accountData: PersistedUserState | null
): boolean {
  if (!accountData || !accountData.isProfileCompleted) {
    return false;
  }
  const validationErrors = validateProfileForm(accountData.profile);
  return Object.keys(validationErrors).length === 0;
}

export function resolveInitialLandingStep(
  accountData: PersistedUserState | null
): { initialStep: 1 | 4; isReturningUser: boolean } {
  if (hasValidCompletedProfile(accountData)) {
    return { initialStep: 4, isReturningUser: true };
  }
  return { initialStep: 1, isReturningUser: false };
}





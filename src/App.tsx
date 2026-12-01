import { useCallback, useEffect, useRef, useState } from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { DietaryAssessment } from './components/DietaryAssessment';
import { DietarySummary } from './components/DietarySummary';
import { NutritionalDashboard } from './components/NutritionalDashboard';
import { NutritionHistory } from './components/NutritionHistory';
import { OnboardingForm } from './components/OnboardingForm';
import { ProfileSummary } from './components/ProfileSummary';
import { StepHeader } from './components/StepHeader';
import {
  auth,
  firebaseConfigError,
  mapFirestoreErrorMessage,
} from './lib/firebase';
import {
  MEAL_KEYS,
  PersistedUserState,
  SaveUserAccountOptions,
  hasValidCompletedProfile,
  loadDailyNutritionRecord,
  loadUserAccountData,
  resolveInitialLandingStep,
  saveDailyNutritionRecord,
  saveUserAccountData,
} from './services/userDataService';
import { calculateNutrientIntakes } from './services/nutritionService';
import { getReferenceValuesForProfile } from './services/referenceService';
import { NUTRIENTS } from './types/nutrients';
import {
  DietaryAssessmentState,
  INITIAL_DIETARY_STATE,
} from './types/dietary';
import {
  INITIAL_PROFILE_VALUES,
  UserProfileFormValues,
} from './types/profile';
import {
  MAX_HISTORY_LOOKBACK_DAYS,
  getLocalAssessmentDateIso,
  isDateSelectable,
} from './utils/validation';

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface FailedSaveOperation {
  snapshot: PersistedUserState;
  options?: SaveUserAccountOptions;
  onSuccess?: () => void;
  tracksStepSubmit?: boolean;
}

export default function App() {
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const [dataLoading, setDataLoading] = useState(false);
  const [dataLoadError, setDataLoadError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSavingStep, setIsSavingStep] = useState(false);

  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);
  const [historyResetToken, setHistoryResetToken] = useState(0);
  const [isReturningUser, setIsReturningUser] = useState(false);
  const [profileValues, setProfileValues] = useState<UserProfileFormValues>(
    INITIAL_PROFILE_VALUES
  );
  const [isSubmitted, setIsSubmitted] = useState(false);

  const [dietaryValues, setDietaryValues] = useState<DietaryAssessmentState>(
    INITIAL_DIETARY_STATE
  );
  const [isDietarySubmitted, setIsDietarySubmitted] = useState(false);

  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getLocalAssessmentDateIso()
  );
  const [isDateLoading, setIsDateLoading] = useState(false);
  const [dateLoadError, setDateLoadError] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [dateRecordExists, setDateRecordExists] = useState(false);
  const [todayRecordExists, setTodayRecordExists] = useState(false);
  const [pendingDateChange, setPendingDateChange] = useState<string | null>(
    null
  );

  const savedProfileRef = useRef<UserProfileFormValues>(INITIAL_PROFILE_VALUES);
  const stateRef = useRef<PersistedUserState>({
    profile: INITIAL_PROFILE_VALUES,
    isProfileCompleted: false,
    dietary: INITIAL_DIETARY_STATE,
    isDietaryCompleted: false,
    comparedProductIds: [],
  });
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const activeUidRef = useRef<string | null>(null);
  const dateRequestSeqRef = useRef(0);
  const lastFailedSaveRef = useRef<FailedSaveOperation | null>(null);
  const lastFailedDateSaveRef = useRef<{
    dateIso: string;
    meals: DietaryAssessmentState;
    profile: UserProfileFormValues;
    onSuccess?: () => void;
  } | null>(null);

  const applyLocalState = useCallback((next: PersistedUserState) => {
    stateRef.current = next;
    setProfileValues(next.profile);
    setIsSubmitted(next.isProfileCompleted);
    setDietaryValues(next.dietary);
    setIsDietarySubmitted(next.isDietaryCompleted);
  }, []);

  const resetLocalState = useCallback(() => {
    const emptyState: PersistedUserState = {
      profile: INITIAL_PROFILE_VALUES,
      isProfileCompleted: false,
      dietary: INITIAL_DIETARY_STATE,
      isDietaryCompleted: false,
      comparedProductIds: [],
    };
    savedProfileRef.current = INITIAL_PROFILE_VALUES;
    applyLocalState(emptyState);
    lastFailedSaveRef.current = null;
    lastFailedDateSaveRef.current = null;
    setSelectedDate(getLocalAssessmentDateIso());
    setIsDateLoading(false);
    setDateLoadError(null);
    setHasUnsavedChanges(false);
    setDateRecordExists(false);
    setTodayRecordExists(false);
    setPendingDateChange(null);
    setIsReturningUser(false);
    setCurrentStep(1);
    setSaveStatus('idle');
    setSaveError(null);
    setDataLoadError(null);
    setIsSavingStep(false);
  }, [applyLocalState]);

  const loadDateAssessment = useCallback(
    async (uid: string, dateIso: string) => {
      const reqSeq = ++dateRequestSeqRef.current;
      setIsDateLoading(true);
      setDateLoadError(null);
      setPendingDateChange(null);
      try {
        const record = await loadDailyNutritionRecord(uid, dateIso);
        if (
          activeUidRef.current !== uid ||
          dateRequestSeqRef.current !== reqSeq
        ) {
          return;
        }
        setSelectedDate(dateIso);
        const resolvedMeals = record ? record.meals : INITIAL_DIETARY_STATE;
        setDietaryValues(resolvedMeals);
        stateRef.current = {
          ...stateRef.current,
          dietary: resolvedMeals,
        };
        setDateRecordExists(Boolean(record));
        if (dateIso === getLocalAssessmentDateIso()) {
          setTodayRecordExists(Boolean(record));
        }
        setHasUnsavedChanges(false);
        setIsDietarySubmitted(false);
        setSaveStatus('idle');
        setSaveError(null);
      } catch (error) {
        if (
          activeUidRef.current !== uid ||
          dateRequestSeqRef.current !== reqSeq
        ) {
          return;
        }
        setDateLoadError(
          `Unable to load saved assessment for ${dateIso}: ${mapFirestoreErrorMessage(error)}`
        );
      } finally {
        if (
          activeUidRef.current === uid &&
          dateRequestSeqRef.current === reqSeq
        ) {
          setIsDateLoading(false);
        }
      }
    },
    []
  );

  const loadForUser = useCallback(
    async (uid: string) => {
      setDataLoading(true);
      setDataLoadError(null);
      const todayIso = getLocalAssessmentDateIso();
      try {
        const loaded = await loadUserAccountData(uid);
        if (activeUidRef.current !== uid) return;

        let todayRecord = null;
        let todayLoadErr: string | null = null;
        try {
          todayRecord = await loadDailyNutritionRecord(uid, todayIso);
        } catch (err) {
          todayLoadErr = mapFirestoreErrorMessage(err);
        }
        if (activeUidRef.current !== uid) return;

        const { initialStep, isReturningUser: returning } =
          resolveInitialLandingStep(loaded);
        const profileValid = hasValidCompletedProfile(loaded);

        const baseProfileState: PersistedUserState = loaded ?? {
          profile: INITIAL_PROFILE_VALUES,
          isProfileCompleted: false,
          dietary: INITIAL_DIETARY_STATE,
          isDietaryCompleted: false,
          comparedProductIds: [],
        };

        const activeMeals = todayRecord
          ? todayRecord.meals
          : INITIAL_DIETARY_STATE;

        savedProfileRef.current = baseProfileState.profile;
        applyLocalState({
          ...baseProfileState,
          isProfileCompleted: profileValid,
          dietary: activeMeals,
          isDietaryCompleted: false,
        });

        setIsReturningUser(returning);
        setSelectedDate(todayIso);
        setDateRecordExists(Boolean(todayRecord));
        setTodayRecordExists(Boolean(todayRecord));
        setHasUnsavedChanges(false);
        setPendingDateChange(null);
        setDateLoadError(
          todayLoadErr
            ? `Unable to load saved assessment for ${todayIso}: ${todayLoadErr}`
            : null
        );
        lastFailedSaveRef.current = null;
        lastFailedDateSaveRef.current = null;
        setSaveStatus('idle');
        setSaveError(null);
        setCurrentStep(initialStep);
      } catch (error) {
        if (activeUidRef.current !== uid) return;
        setDataLoadError(mapFirestoreErrorMessage(error));
      } finally {
        if (activeUidRef.current === uid) {
          setDataLoading(false);
        }
      }
    },
    [applyLocalState]
  );

  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      activeUidRef.current = nextUser?.uid ?? null;
      setUser(nextUser);
      setAuthLoading(false);

      if (nextUser) {
        void loadForUser(nextUser.uid);
      } else {
        resetLocalState();
      }
    });

    return () => unsubscribe();
  }, [loadForUser, resetLocalState]);

  const persistSnapshot = useCallback(
    (
      snapshot: PersistedUserState,
      options?: SaveUserAccountOptions,
      onSuccess?: () => void,
      tracksStepSubmit = false
    ): Promise<boolean> => {
      const uid = activeUidRef.current;
      if (!uid) return Promise.resolve(false);

      stateRef.current = snapshot;
      setSaveStatus('saving');
      setSaveError(null);

      const nextTask = saveQueueRef.current
        .catch(() => undefined)
        .then(async () => {
          if (activeUidRef.current !== uid) return false;
          try {
            await saveUserAccountData(uid, snapshot, options);
            if (activeUidRef.current === uid) {
              lastFailedSaveRef.current = null;
              setSaveStatus('saved');
              onSuccess?.();
            }
            return true;
          } catch (error) {
            if (activeUidRef.current === uid) {
              lastFailedSaveRef.current = {
                snapshot,
                options,
                onSuccess,
                tracksStepSubmit,
              };
              setSaveStatus('error');
              setSaveError(mapFirestoreErrorMessage(error));
            }
            return false;
          }
        });

      saveQueueRef.current = nextTask.then(() => undefined);
      return nextTask;
    },
    []
  );

  const saveDatedAssessment = useCallback(
    async (
      dateIso: string,
      mealsToSave: DietaryAssessmentState,
      profileSnapshot: UserProfileFormValues,
      onSuccess?: () => void
    ): Promise<boolean> => {
      const uid = activeUidRef.current;
      if (!uid) return false;

      setSaveStatus('saving');
      setSaveError(null);
      try {
        const refVals = getReferenceValuesForProfile(profileSnapshot);
        const intakes = calculateNutrientIntakes(mealsToSave, refVals);
        const estimatedIntakes: Record<string, number | null> = {};
        const referenceValues: Record<string, number | null> = {};

        for (const n of NUTRIENTS) {
          estimatedIntakes[n.id] = intakes[n.id].estimatedIntake;
          referenceValues[n.id] = intakes[n.id].referenceValue;
        }

        const totalFoods = MEAL_KEYS.reduce(
          (sum, mealKey) => sum + mealsToSave[mealKey].length,
          0
        );
        const isComplete = totalFoods > 0;

        await saveDailyNutritionRecord(uid, dateIso, {
          meals: mealsToSave,
          estimatedIntakes,
          referenceValues,
          profileSnapshot,
          isComplete,
          calculationVersion: '1.1.0',
        });

        if (activeUidRef.current === uid) {
          lastFailedDateSaveRef.current = null;
          setSaveStatus('saved');
          if (selectedDate === dateIso) {
            setHasUnsavedChanges(false);
            setDateRecordExists(true);
          }
          if (dateIso === getLocalAssessmentDateIso()) {
            setTodayRecordExists(true);
          }
          onSuccess?.();
        }
        return true;
      } catch (error) {
        if (activeUidRef.current === uid) {
          lastFailedDateSaveRef.current = {
            dateIso,
            meals: mealsToSave,
            profile: profileSnapshot,
            onSuccess,
          };
          setSaveStatus('error');
          setSaveError(mapFirestoreErrorMessage(error));
        }
        return false;
      }
    },
    [selectedDate]
  );

  const handleRetrySave = async () => {
    if (lastFailedDateSaveRef.current) {
      const pendingDate = lastFailedDateSaveRef.current;
      setIsSavingStep(true);
      try {
        await saveDatedAssessment(
          pendingDate.dateIso,
          pendingDate.meals,
          pendingDate.profile,
          pendingDate.onSuccess
        );
      } finally {
        setIsSavingStep(false);
      }
      return;
    }

    const pending = lastFailedSaveRef.current;
    const snapshot = pending?.snapshot ?? stateRef.current;
    const options = pending?.options;
    const onSuccess = pending?.onSuccess;
    const tracksStep = Boolean(pending?.tracksStepSubmit);

    if (tracksStep) {
      setIsSavingStep(true);
    }
    try {
      await persistSnapshot(snapshot, options, onSuccess, tracksStep);
    } finally {
      if (tracksStep) {
        setIsSavingStep(false);
      }
    }
  };

  const handleSignOut = async () => {
    if (!auth) return;
    setIsSigningOut(true);
    try {
      await signOut(auth);
    } catch (error) {
      setSaveError(mapFirestoreErrorMessage(error));
    } finally {
      setIsSigningOut(false);
    }
  };

  const handleProfileValuesChange = (nextProfile: UserProfileFormValues) => {
    setProfileValues(nextProfile);
    stateRef.current = {
      ...stateRef.current,
      profile: nextProfile,
    };
  };

  const handleContinue = async () => {
    if (isSavingStep) return;
    setIsSavingStep(true);
    try {
      await persistSnapshot(
        {
          ...stateRef.current,
          profile: profileValues,
          isProfileCompleted: true,
        },
        { includeParent: true, meals: [] },
        () => {
          savedProfileRef.current = profileValues;
          setIsSubmitted(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        true
      );
    } finally {
      setIsSavingStep(false);
    }
  };

  const handleEdit = () => {
    setIsSubmitted(false);
  };

  const handleCancelProfileEdit = () => {
    setProfileValues(savedProfileRef.current);
    stateRef.current = {
      ...stateRef.current,
      profile: savedProfileRef.current,
    };
    setIsSubmitted(true);
  };

  const handleReset = async () => {
    if (isSavingStep) return;
    const clearedState: PersistedUserState = {
      profile: INITIAL_PROFILE_VALUES,
      isProfileCompleted: false,
      dietary: INITIAL_DIETARY_STATE,
      isDietaryCompleted: false,
      comparedProductIds: [],
    };
    setIsSavingStep(true);
    try {
      await persistSnapshot(
        clearedState,
        { includeParent: true, meals: MEAL_KEYS },
        () => {
          savedProfileRef.current = INITIAL_PROFILE_VALUES;
          applyLocalState(clearedState);
          setIsReturningUser(false);
          setCurrentStep(1);
        },
        true
      );
    } finally {
      setIsSavingStep(false);
    }
  };

  const handleDietaryChange = (nextDietary: DietaryAssessmentState) => {
    setDietaryValues(nextDietary);
    stateRef.current = {
      ...stateRef.current,
      dietary: nextDietary,
    };
    setHasUnsavedChanges(true);
    if (saveStatus === 'saved' || saveStatus === 'error') {
      setSaveStatus('idle');
      setSaveError(null);
    }
  };

  const handleDateChangeRequest = (nextDate: string) => {
    if (!user || nextDate === selectedDate) return;
    if (hasUnsavedChanges) {
      setPendingDateChange(nextDate);
      return;
    }
    void loadDateAssessment(user.uid, nextDate);
  };

  const handleSaveAndSwitchDate = async () => {
    if (!user || !pendingDateChange || isSavingStep) return;
    const targetNextDate = pendingDateChange;
    setIsSavingStep(true);
    try {
      const ok = await saveDatedAssessment(
        selectedDate,
        dietaryValues,
        profileValues
      );
      if (ok) {
        await loadDateAssessment(user.uid, targetNextDate);
      }
    } finally {
      setIsSavingStep(false);
    }
  };

  const handleDiscardAndSwitchDate = () => {
    if (!user || !pendingDateChange) return;
    const targetNextDate = pendingDateChange;
    setPendingDateChange(null);
    void loadDateAssessment(user.uid, targetNextDate);
  };

  const handleCancelDateSwitch = () => {
    setPendingDateChange(null);
  };

  const handleSaveOnly = async () => {
    if (isSavingStep) return;
    setIsSavingStep(true);
    try {
      await saveDatedAssessment(selectedDate, dietaryValues, profileValues);
    } finally {
      setIsSavingStep(false);
    }
  };

  const handleGoToStep2 = () => {
    setCurrentStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToStep1 = () => {
    setCurrentStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoToStep3 = () => {
    setCurrentStep(3);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToStep2 = () => {
    setIsDietarySubmitted(false);
    setCurrentStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoToStep4 = () => {
    setHistoryResetToken((prev) => prev + 1);
    setCurrentStep(4);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToStep3 = () => {
    setCurrentStep(3);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenProfile = () => {
    setCurrentStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenHistory = () => {
    if (!isSubmitted) return;
    setHistoryResetToken((prev) => prev + 1);
    setCurrentStep(4);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartTodaysAssessment = () => {
    const todayIso = getLocalAssessmentDateIso();
    setIsDietarySubmitted(false);
    setCurrentStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (user && (selectedDate !== todayIso || !hasUnsavedChanges)) {
      void loadDateAssessment(user.uid, todayIso);
    }
  };

  const handleSelectPastAssessmentDate = (targetDate: string) => {
    const todayIso = getLocalAssessmentDateIso();
    if (!isDateSelectable(targetDate, todayIso, MAX_HISTORY_LOOKBACK_DAYS)) {
      return;
    }
    setIsDietarySubmitted(false);
    setSelectedDate(targetDate);
    setCurrentStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (user) {
      void loadDateAssessment(user.uid, targetDate);
    }
  };

  const handleDietaryContinue = async () => {
    if (isSavingStep) return;
    setIsSavingStep(true);
    try {
      await saveDatedAssessment(
        selectedDate,
        dietaryValues,
        profileValues,
        () => {
          setIsDietarySubmitted(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      );
    } finally {
      setIsSavingStep(false);
    }
  };

  const handleDietaryEdit = () => {
    setIsDietarySubmitted(false);
  };

  const stepIsSaved =
    saveStatus !== 'saving' &&
    saveStatus !== 'error' &&
    (currentStep === 1
      ? isSubmitted
      : currentStep === 2 && (isDietarySubmitted || (dateRecordExists && !hasUnsavedChanges)));

  const isAuthenticated = Boolean(user);
  const canShowAppNav = isAuthenticated && !authLoading && !dataLoading && !dataLoadError;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8F7] text-slate-900">
      <StepHeader
        currentStep={currentStep}
        totalSteps={4}
        isSubmitted={stepIsSaved}
        hideStepProgress={!isAuthenticated || authLoading || dataLoading}
        userEmail={user?.email ?? null}
        onSignOut={isAuthenticated ? handleSignOut : undefined}
        isSigningOut={isSigningOut}
        onOpenProfile={canShowAppNav ? handleOpenProfile : undefined}
        onOpenHistory={canShowAppNav ? handleOpenHistory : undefined}
        canOpenHistory={isSubmitted}
      />

      <main className="flex-1 px-4 py-8 sm:px-8 sm:py-12">
        <div
          className={`mx-auto w-full ${
            isAuthenticated && currentStep >= 3 ? 'max-w-5xl' : 'max-w-3xl'
          }`}
        >
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_12px_32px_-12px_rgba(15,23,42,0.08)] sm:p-10">
            {firebaseConfigError ? (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50/70 p-5 text-sm text-red-900"
              >
                <AlertCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-red-700"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="font-semibold">
                    Firebase configuration issue
                  </p>
                  <p className="text-red-800">{firebaseConfigError}</p>
                </div>
              </div>
            ) : authLoading ? (
              <div
                role="status"
                aria-live="polite"
                className="flex flex-col items-center justify-center gap-3 py-14 text-center"
              >
                <Loader2
                  className="h-7 w-7 animate-spin text-emerald-700"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium text-slate-700">
                  Checking your account session...
                </p>
              </div>
            ) : !user ? (
              <AuthScreen />
            ) : dataLoading ? (
              <div
                role="status"
                aria-live="polite"
                className="flex flex-col items-center justify-center gap-3 py-14 text-center"
              >
                <Loader2
                  className="h-7 w-7 animate-spin text-emerald-700"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium text-slate-700">
                  Loading your saved Nutritionry data...
                </p>
              </div>
            ) : dataLoadError ? (
              <div
                role="alert"
                className="space-y-4 rounded-xl border border-red-200 bg-red-50/70 p-5 text-sm text-red-900"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-red-700"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="font-semibold">
                      Could not load your saved account data
                    </p>
                    <p className="text-red-800">{dataLoadError}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void loadForUser(user.uid)}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Retry loading</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer"
                  >
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {saveStatus === 'error' && saveError && (
                  <div
                    role="alert"
                    className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-xs text-red-900 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-2">
                      <AlertCircle
                        className="mt-0.5 h-4 w-4 shrink-0 text-red-700"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-semibold">Save failed</p>
                        <p>{saveError}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleRetrySave()}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-red-700 px-3 py-1 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer"
                      >
                        <RefreshCw className="h-3 w-3" aria-hidden="true" />
                        <span>Retry save</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSaveError(null);
                          setSaveStatus('idle');
                        }}
                        aria-label="Dismiss save error"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-700 hover:bg-red-100 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                {(saveStatus === 'saving' || saveStatus === 'saved') && (
                  <div className="flex items-center justify-end text-xs text-slate-500">
                    {saveStatus === 'saving' ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin text-emerald-700"
                          aria-hidden="true"
                        />
                        <span>Saving...</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-emerald-700">
                        <CheckCircle2
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        <span>Saved to your account</span>
                      </span>
                    )}
                  </div>
                )}

                {currentStep === 1 ? (
                  isSubmitted ? (
                    <div className="space-y-6">
                      <ProfileSummary
                        values={profileValues}
                        onEdit={handleEdit}
                        onReset={handleReset}
                        isReturningUser={isReturningUser}
                        onBackToHistory={handleGoToStep4}
                      />

                      <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="space-y-0.5">
                          <p className="text-sm font-semibold text-emerald-950">
                            {isReturningUser
                              ? 'Ready to log or review your nutrition?'
                              : 'Next: Step 2 of 4 · Dietary Assessment'}
                          </p>
                          <p className="text-xs text-slate-600">
                            {isReturningUser
                              ? 'Return to your Nutrition History or start an assessment for today.'
                              : 'Share your usual Indian meal habits to continue.'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={
                            isReturningUser
                              ? handleStartTodaysAssessment
                              : handleGoToStep2
                          }
                          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <span>
                            {isReturningUser
                              ? "Start Today's Assessment"
                              : 'Continue to Dietary Assessment'}
                          </span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <OnboardingForm
                      values={profileValues}
                      onChange={handleProfileValuesChange}
                      onSubmitSuccess={handleContinue}
                      isSaving={isSavingStep}
                      onCancelEdit={
                        isReturningUser ? handleCancelProfileEdit : undefined
                      }
                      submitLabel={isReturningUser ? 'Save profile' : 'Continue'}
                    />
                  )
                ) : currentStep === 2 ? (
                  isDietarySubmitted ? (
                    <div className="space-y-6">
                      <DietarySummary
                        values={dietaryValues}
                        selectedDate={selectedDate}
                        onEdit={handleDietaryEdit}
                        onBackToProfile={
                          isReturningUser ? handleGoToStep4 : handleBackToStep1
                        }
                        backLabel={
                          isReturningUser
                            ? 'Back to Nutrition History'
                            : 'Back to profile'
                        }
                      />

                      <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="space-y-0.5">
                          <p className="text-sm font-semibold text-emerald-950">
                            Next: Step 3 of 4 · Nutritional Dashboard
                          </p>
                          <p className="text-xs text-slate-600">
                            View how your food entries for {selectedDate} map to key nutrients.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleGoToStep3}
                          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <span>Continue to Nutritional Dashboard</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <DietaryAssessment
                      values={dietaryValues}
                      onChange={handleDietaryChange}
                      onBack={
                        isReturningUser ? handleGoToStep4 : handleBackToStep1
                      }
                      backLabel={
                        isReturningUser ? 'Back to Nutrition History' : 'Back'
                      }
                      onContinue={handleDietaryContinue}
                      isSaving={isSavingStep}
                      selectedDate={selectedDate}
                      onDateChange={handleDateChangeRequest}
                      isDateLoading={isDateLoading}
                      dateLoadError={dateLoadError}
                      onRetryDateLoad={() =>
                        user && void loadDateAssessment(user.uid, selectedDate)
                      }
                      hasUnsavedChanges={hasUnsavedChanges}
                      dateRecordExists={dateRecordExists}
                      onSaveOnly={handleSaveOnly}
                      pendingDateChange={pendingDateChange}
                      onSaveAndSwitchDate={handleSaveAndSwitchDate}
                      onDiscardAndSwitchDate={handleDiscardAndSwitchDate}
                      onCancelDateSwitch={handleCancelDateSwitch}
                    />
                  )
                ) : currentStep === 3 ? (
                  <div className="space-y-6">
                    <NutritionalDashboard
                      typicalDietary={dietaryValues}
                      profile={profileValues}
                      selectedDate={selectedDate}
                      onBackToDietary={handleBackToStep2}
                    />

                    <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-emerald-950">
                          Next: Step 4 of 4 · Nutrition History
                        </p>
                        <p className="text-xs text-slate-600">
                          Review your recorded nutritional assessments and intake trends over time.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleGoToStep4}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Continue to Nutrition History</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <NutritionHistory
                    user={user!}
                    currentProfile={profileValues}
                    currentDietary={dietaryValues}
                    activeAssessmentDate={selectedDate}
                    onBack={handleBackToStep3}
                    isReturningUser={isReturningUser}
                    onStartTodaysAssessment={handleStartTodaysAssessment}
                    onSelectPastAssessmentDate={handleSelectPastAssessmentDate}
                    todayRecordExists={todayRecordExists}
                    dateRecordExists={dateRecordExists}
                    hasUnsavedChanges={hasUnsavedChanges}
                    resetViewToken={historyResetToken}
                    onRecordSaved={(savedDate) => {
                      setSaveStatus('idle');
                      setSaveError(null);
                      if (savedDate === selectedDate) {
                        setHasUnsavedChanges(false);
                        setDateRecordExists(true);
                      }
                      if (savedDate === getLocalAssessmentDateIso()) {
                        setTodayRecordExists(true);
                      }
                    }}
                    onRecordDeleted={(deletedDate) => {
                      if (deletedDate === selectedDate) {
                        setDateRecordExists(false);
                        setIsDietarySubmitted(false);
                      }
                      if (deletedDate === getLocalAssessmentDateIso()) {
                        setTodayRecordExists(false);
                      }
                    }}
                  />
                )}
              </div>
            )}
          </div>

          <footer className="mt-6 text-center text-xs leading-relaxed text-slate-500">
            Nutritionry provides general nutritional information for adults and
            does not provide medical diagnoses or prescriptions.
          </footer>
        </div>
      </main>
    </div>
  );
}

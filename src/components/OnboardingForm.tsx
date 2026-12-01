import React, { useRef, useState } from 'react';
import { AlertCircle, ArrowRight, Check, Loader2 } from 'lucide-react';
import {
  ACTIVITY_LEVEL_OPTIONS,
  DIET_PREFERENCE_OPTIONS,
  FormFieldName,
  ProfileValidationErrors,
  SEX_REFERENCE_OPTIONS,
  UserProfileFormValues,
} from '../types/profile';
import { validateField, validateProfileForm } from '../utils/validation';

interface OnboardingFormProps {
  values: UserProfileFormValues;
  onChange: (nextValues: UserProfileFormValues) => void;
  onSubmitSuccess: () => void;
  isSaving?: boolean;
  onCancelEdit?: () => void;
  submitLabel?: string;
}

export function OnboardingForm({
  values,
  onChange,
  onSubmitSuccess,
  isSaving = false,
  onCancelEdit,
  submitLabel = 'Continue',
}: OnboardingFormProps) {
  const [errors, setErrors] = useState<ProfileValidationErrors>({});
  const [touched, setTouched] = useState<Partial<Record<FormFieldName, boolean>>>(
    {}
  );
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const ageInputRef = useRef<HTMLInputElement>(null);
  const heightInputRef = useRef<HTMLInputElement>(null);
  const weightInputRef = useRef<HTMLInputElement>(null);
  const dietFieldsetRef = useRef<HTMLFieldSetElement>(null);
  const activityFieldsetRef = useRef<HTMLFieldSetElement>(null);

  const updateField = <K extends FormFieldName>(
    field: K,
    value: UserProfileFormValues[K]
  ) => {
    const nextValues = { ...values, [field]: value };
    onChange(nextValues);

    if (touched[field] || submitAttempted) {
      const fieldError = validateField(field, nextValues);
      setErrors((prev) => {
        const next = { ...prev };
        if (fieldError) {
          next[field] = fieldError;
        } else {
          delete next[field];
        }
        return next;
      });
    }
  };

  const handleBlur = (field: FormFieldName) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const fieldError = validateField(field, values);
    setErrors((prev) => {
      const next = { ...prev };
      if (fieldError) {
        next[field] = fieldError;
      } else {
        delete next[field];
      }
      return next;
    });
  };

  const focusFirstError = (validationErrors: ProfileValidationErrors) => {
    if (validationErrors.age && ageInputRef.current) {
      ageInputRef.current.focus();
      return;
    }
    if (validationErrors.heightCm && heightInputRef.current) {
      heightInputRef.current.focus();
      return;
    }
    if (validationErrors.weightKg && weightInputRef.current) {
      weightInputRef.current.focus();
      return;
    }
    if (validationErrors.dietPreference && dietFieldsetRef.current) {
      dietFieldsetRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      return;
    }
    if (validationErrors.activityLevel && activityFieldsetRef.current) {
      activityFieldsetRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitAttempted(true);

    const validationErrors = validateProfileForm(values);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      focusFirstError(validationErrors);
      return;
    }

    onSubmitSuccess();
  };

  const errorCount = Object.keys(errors).length;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-8">
      {/* Intro Heading */}
      <div className="space-y-2 border-b border-slate-200/80 pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
          Welcome to Nutritionry · Understand your nutrition. Track your progress.
        </p>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
          Let&apos;s get to know you.
        </h1>
        <p className="text-base leading-relaxed text-slate-600">
          A few details will help us understand your nutritional needs, identify potential dietary gaps, and track your progress over time.
        </p>
      </div>

      {/* Section 1: Basic Information */}
      <section aria-labelledby="section-basic-details" className="space-y-5">
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="section-basic-details"
            className="font-display text-base font-semibold text-slate-900"
          >
            Basic details
          </h2>
          <span className="text-xs text-slate-500">* Required fields</span>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-12">
          {/* Name (Optional) */}
          <div className="sm:col-span-7 space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="profile-name"
                className="text-sm font-medium text-slate-800"
              >
                Name
              </label>
              <span className="text-xs text-slate-500">Optional</span>
            </div>
            <input
              id="profile-name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="e.g., Jordan Taylor"
              value={values.name}
              onChange={(e) => updateField('name', e.target.value)}
              onBlur={() => handleBlur('name')}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'error-name' : undefined}
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/20 ${
                errors.name
                  ? 'border-red-500 focus-visible:border-red-600 focus-visible:ring-red-600/15'
                  : 'border-slate-200 hover:border-slate-300 focus-visible:border-emerald-700'
              }`}
            />
            {errors.name && (
              <p
                id="error-name"
                className="flex items-center gap-1.5 text-xs font-medium text-red-700"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.name}</span>
              </p>
            )}
          </div>

          {/* Age (Required) */}
          <div className="sm:col-span-5 space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="profile-age"
                className="text-sm font-medium text-slate-800"
              >
                Age <span className="text-emerald-700">*</span>
              </label>
              <span className="text-xs text-slate-500">18–120</span>
            </div>
            <div className="relative">
              <input
                ref={ageInputRef}
                id="profile-age"
                name="age"
                type="number"
                inputMode="numeric"
                min={18}
                max={120}
                step={1}
                required
                placeholder="e.g., 32"
                value={values.age}
                onChange={(e) => updateField('age', e.target.value)}
                onBlur={() => handleBlur('age')}
                aria-required="true"
                aria-invalid={Boolean(errors.age)}
                aria-describedby={errors.age ? 'error-age' : undefined}
                className={`w-full rounded-xl border bg-white py-2.5 pl-3.5 pr-14 text-sm text-slate-900 tabular-nums placeholder:text-slate-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/20 ${
                  errors.age
                    ? 'border-red-500 focus-visible:border-red-600 focus-visible:ring-red-600/15'
                    : 'border-slate-200 hover:border-slate-300 focus-visible:border-emerald-700'
                }`}
              />
              <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs text-slate-400">
                years
              </span>
            </div>
            {errors.age && (
              <p
                id="error-age"
                className="flex items-center gap-1.5 text-xs font-medium text-red-700"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.age}</span>
              </p>
            )}
            {!errors.age && Number(values.age.trim()) >= 65 && (
              <p className="text-xs leading-relaxed text-amber-800">
                Older adults (65+ years) are currently flagged as unsupported for automatic adult protein targets (0.83 g/kg/day).
              </p>
            )}
          </div>
        </div>

        {/* Sex-related nutritional reference (Optional) */}
        <fieldset className="space-y-2 pt-1">
          <div className="flex items-baseline justify-between gap-2">
            <legend className="text-sm font-medium text-slate-800">
              Sex-related nutritional reference
            </legend>
            <div className="flex items-center gap-3">
              {values.sexReference && (
                <button
                  type="button"
                  onClick={() => updateField('sexReference', '')}
                  className="text-xs font-medium text-emerald-700 hover:text-emerald-800 underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded"
                >
                  Clear
                </button>
              )}
              <span className="text-xs text-slate-500">Optional</span>
            </div>
          </div>
          <p className="text-xs text-slate-500">
            Used only to align standard daily nutrient reference ranges for non-pregnant, non-lactating adults (18–64 years). Pregnant or lactating individuals and adults 65+ are not currently supported for personalized protein targets.
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 pt-1">
            {SEX_REFERENCE_OPTIONS.map((option) => {
              const isSelected = values.sexReference === option.value;
              return (
                <label
                  key={option.value}
                  className={`relative flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 focus-within:ring-2 focus-within:ring-emerald-700/25 ${
                    isSelected
                      ? 'border-emerald-700 bg-emerald-50/70 text-emerald-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/60'
                  }`}
                >
                  <input
                    type="radio"
                    name="sexReference"
                    value={option.value}
                    checked={isSelected}
                    onChange={() => updateField('sexReference', option.value)}
                    className="sr-only"
                  />
                  <span className="truncate">{option.label}</span>
                  <span
                    aria-hidden="true"
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isSelected
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isSelected && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      </section>

      <hr className="border-slate-200/80" />

      {/* Section 2: Body Measurements (Optional) */}
      <section aria-labelledby="section-measurements" className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="section-measurements"
            className="font-display text-base font-semibold text-slate-900"
          >
            Body measurements
          </h2>
          <span className="text-xs text-slate-500">Optional</span>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {/* Height in cm (Optional) */}
          <div className="space-y-1.5">
            <label
              htmlFor="profile-height"
              className="block text-sm font-medium text-slate-800"
            >
              Height
            </label>
            <div className="relative">
              <input
                ref={heightInputRef}
                id="profile-height"
                name="heightCm"
                type="number"
                inputMode="decimal"
                min={50}
                max={260}
                step="0.5"
                placeholder="e.g., 172"
                value={values.heightCm}
                onChange={(e) => updateField('heightCm', e.target.value)}
                onBlur={() => handleBlur('heightCm')}
                aria-invalid={Boolean(errors.heightCm)}
                aria-describedby={errors.heightCm ? 'error-height' : undefined}
                className={`w-full rounded-xl border bg-white py-2.5 pl-3.5 pr-12 text-sm text-slate-900 tabular-nums placeholder:text-slate-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/20 ${
                  errors.heightCm
                    ? 'border-red-500 focus-visible:border-red-600 focus-visible:ring-red-600/15'
                    : 'border-slate-200 hover:border-slate-300 focus-visible:border-emerald-700'
                }`}
              />
              <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-slate-400">
                cm
              </span>
            </div>
            {errors.heightCm && (
              <p
                id="error-height"
                className="flex items-center gap-1.5 text-xs font-medium text-red-700"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.heightCm}</span>
              </p>
            )}
          </div>

          {/* Weight in kg (Optional) */}
          <div className="space-y-1.5">
            <label
              htmlFor="profile-weight"
              className="block text-sm font-medium text-slate-800"
            >
              Weight
            </label>
            <div className="relative">
              <input
                ref={weightInputRef}
                id="profile-weight"
                name="weightKg"
                type="number"
                inputMode="decimal"
                min={20}
                max={300}
                step="0.5"
                placeholder="e.g., 68"
                value={values.weightKg}
                onChange={(e) => updateField('weightKg', e.target.value)}
                onBlur={() => handleBlur('weightKg')}
                aria-invalid={Boolean(errors.weightKg)}
                aria-describedby={errors.weightKg ? 'error-weight' : undefined}
                className={`w-full rounded-xl border bg-white py-2.5 pl-3.5 pr-12 text-sm text-slate-900 tabular-nums placeholder:text-slate-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/20 ${
                  errors.weightKg
                    ? 'border-red-500 focus-visible:border-red-600 focus-visible:ring-red-600/15'
                    : 'border-slate-200 hover:border-slate-300 focus-visible:border-emerald-700'
                }`}
              />
              <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-slate-400">
                kg
              </span>
            </div>
            {errors.weightKg && (
              <p
                id="error-weight"
                className="flex items-center gap-1.5 text-xs font-medium text-red-700"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.weightKg}</span>
              </p>
            )}
            <p className="text-xs text-slate-500">
              Used to calculate your personalized adult protein baseline (0.83 g/kg/day per ICMR-NIN 2020; does not increase with activity level alone).
            </p>
          </div>
        </div>
      </section>

      <hr className="border-slate-200/80" />

      {/* Section 3: Diet Preference (Required) */}
      <fieldset
        ref={dietFieldsetRef}
        aria-required="true"
        aria-invalid={Boolean(errors.dietPreference)}
        aria-describedby={errors.dietPreference ? 'error-diet' : undefined}
        className="space-y-3"
      >
        <div className="flex items-baseline justify-between gap-2">
          <legend className="font-display text-base font-semibold text-slate-900">
            Diet preference <span className="text-emerald-700">*</span>
          </legend>
          <span className="text-xs text-slate-500">Select one</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {DIET_PREFERENCE_OPTIONS.map((option) => {
            const isSelected = values.dietPreference === option.value;
            return (
              <label
                key={option.value}
                className={`relative flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-4 transition-colors duration-150 focus-within:ring-2 focus-within:ring-emerald-700/25 ${
                  isSelected
                    ? 'border-emerald-700 bg-emerald-50/70'
                    : errors.dietPreference
                      ? 'border-red-200 bg-white hover:border-red-300'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                }`}
              >
                <input
                  type="radio"
                  name="dietPreference"
                  value={option.value}
                  checked={isSelected}
                  onChange={() => updateField('dietPreference', option.value)}
                  className="sr-only"
                />
                <div className="space-y-1">
                  <span
                    className={`block text-sm font-semibold ${
                      isSelected ? 'text-emerald-950' : 'text-slate-900'
                    }`}
                  >
                    {option.label}
                  </span>
                  <span className="block text-xs leading-relaxed text-slate-600">
                    {option.description}
                  </span>
                </div>
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    isSelected
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {isSelected && <Check className="h-3 w-3" strokeWidth={3} />}
                </span>
              </label>
            );
          })}
        </div>

        {errors.dietPreference && (
          <p
            id="error-diet"
            className="flex items-center gap-1.5 text-xs font-medium text-red-700"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{errors.dietPreference}</span>
          </p>
        )}
      </fieldset>

      <hr className="border-slate-200/80" />

      {/* Section 4: Activity Level (Required) */}
      <fieldset
        ref={activityFieldsetRef}
        aria-required="true"
        aria-invalid={Boolean(errors.activityLevel)}
        aria-describedby={errors.activityLevel ? 'error-activity' : undefined}
        className="space-y-3"
      >
        <div className="flex items-baseline justify-between gap-2">
          <legend className="font-display text-base font-semibold text-slate-900">
            Activity level <span className="text-emerald-700">*</span>
          </legend>
          <span className="text-xs text-slate-500">Select one</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {ACTIVITY_LEVEL_OPTIONS.map((option) => {
            const isSelected = values.activityLevel === option.value;
            return (
              <label
                key={option.value}
                className={`relative flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-4 transition-colors duration-150 focus-within:ring-2 focus-within:ring-emerald-700/25 ${
                  isSelected
                    ? 'border-emerald-700 bg-emerald-50/70'
                    : errors.activityLevel
                      ? 'border-red-200 bg-white hover:border-red-300'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                }`}
              >
                <input
                  type="radio"
                  name="activityLevel"
                  value={option.value}
                  checked={isSelected}
                  onChange={() => updateField('activityLevel', option.value)}
                  className="sr-only"
                />
                <div className="space-y-1">
                  <span
                    className={`block text-sm font-semibold ${
                      isSelected ? 'text-emerald-950' : 'text-slate-900'
                    }`}
                  >
                    {option.label}
                  </span>
                  <span className="block text-xs leading-relaxed text-slate-600">
                    {option.description}
                  </span>
                </div>
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    isSelected
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {isSelected && <Check className="h-3 w-3" strokeWidth={3} />}
                </span>
              </label>
            );
          })}
        </div>

        {errors.activityLevel && (
          <p
            id="error-activity"
            className="flex items-center gap-1.5 text-xs font-medium text-red-700"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{errors.activityLevel}</span>
          </p>
        )}
      </fieldset>

      {/* Form Submission & Validation Alert */}
      <div className="space-y-4 border-t border-slate-200/80 pt-6">
        {submitAttempted && errorCount > 0 && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/70 px-4 py-3 text-sm text-red-800"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-red-700"
              aria-hidden="true"
            />
            <span>
              Please review the {errorCount}{' '}
              {errorCount === 1 ? 'field' : 'fields'} highlighted above before
              continuing.
            </span>
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Saved privately to your Nutritionry account
          </p>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
            {onCancelEdit && (
              <button
                type="button"
                onClick={onCancelEdit}
                disabled={isSaving}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <span>{submitLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

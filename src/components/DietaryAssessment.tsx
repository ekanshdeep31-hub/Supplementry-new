import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  DietaryAssessmentState,
  FoodEntry,
  MAX_FOOD_ENTRIES_PER_MEAL,
  MEAL_SECTIONS,
  MealType,
  SAMPLE_INDIAN_FOODS,
  STANDARD_PORTIONS,
  StandardPortion,
} from '../types/dietary';

interface DietaryAssessmentProps {
  values: DietaryAssessmentState;
  onChange: (nextValues: DietaryAssessmentState) => void;
  onBack: () => void;
  onContinue: () => void;
  isSaving?: boolean;
}

function createEntryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function DietaryAssessment({
  values,
  onChange,
  onBack,
  onContinue,
  isSaving = false,
}: DietaryAssessmentProps) {
  const [expandedMeal, setExpandedMeal] = useState<MealType | null>('breakfast');
  const [customFoodNames, setCustomFoodNames] = useState<Record<MealType, string>>({
    breakfast: '',
    lunch: '',
    eveningSnacks: '',
    dinner: '',
  });
  const [customPortions, setCustomPortions] = useState<
    Record<MealType, StandardPortion>
  >({
    breakfast: '1 medium bowl',
    lunch: '1 medium bowl',
    eveningSnacks: '1 small bowl',
    dinner: '1 medium bowl',
  });
  const [customInputErrors, setCustomInputErrors] = useState<
    Partial<Record<MealType, string>>
  >({});
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editingPortion, setEditingPortion] =
    useState<StandardPortion>('1 medium bowl');
  const [editingError, setEditingError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const totalEntriesCount = MEAL_SECTIONS.reduce(
    (sum, meal) => sum + values[meal.key].length,
    0
  );

  const addFoodToMeal = (
    mealKey: MealType,
    name: string,
    portion: StandardPortion,
    isCustom = false
  ) => {
    const newEntry: FoodEntry = {
      id: createEntryId(),
      name,
      portion,
      isCustom,
    };

    onChange({
      ...values,
      [mealKey]: [...values[mealKey], newEntry],
    });
    setValidationError(null);
  };

  const handleToggleSampleFood = (
    mealKey: MealType,
    foodName: string,
    defaultPortion: StandardPortion
  ) => {
    const existing = values[mealKey].find(
      (item) => !item.isCustom && item.name === foodName
    );
    if (existing) {
      onChange({
        ...values,
        [mealKey]: values[mealKey].filter((item) => item.id !== existing.id),
      });
      setCustomInputErrors((prev) => {
        if (!prev[mealKey]) return prev;
        const next = { ...prev };
        delete next[mealKey];
        return next;
      });
    } else {
      if (values[mealKey].length >= MAX_FOOD_ENTRIES_PER_MEAL) {
        setCustomInputErrors((prev) => ({
          ...prev,
          [mealKey]: `You can add up to ${MAX_FOOD_ENTRIES_PER_MEAL} foods per meal.`,
        }));
        return;
      }
      addFoodToMeal(mealKey, foodName, defaultPortion, false);
    }
  };

  const handleUpdatePortion = (
    mealKey: MealType,
    entryId: string,
    nextPortion: StandardPortion
  ) => {
    onChange({
      ...values,
      [mealKey]: values[mealKey].map((item) =>
        item.id === entryId ? { ...item, portion: nextPortion } : item
      ),
    });
  };

  const handleRemoveEntry = (mealKey: MealType, entryId: string) => {
    if (editingEntryId === entryId) {
      setEditingEntryId(null);
      setEditingError(null);
    }
    setCustomInputErrors((prev) => {
      if (!prev[mealKey]) return prev;
      const next = { ...prev };
      delete next[mealKey];
      return next;
    });
    onChange({
      ...values,
      [mealKey]: values[mealKey].filter((item) => item.id !== entryId),
    });
  };

  const startEditingEntry = (entry: FoodEntry) => {
    setEditingEntryId(entry.id);
    setEditingName(entry.name);
    setEditingPortion(entry.portion);
    setEditingError(null);
  };

  const cancelEditingEntry = () => {
    setEditingEntryId(null);
    setEditingError(null);
  };

  const saveEditedEntry = (mealKey: MealType, entryId: string) => {
    const trimmed = editingName.trim();
    if (!trimmed) {
      setEditingError('Food name cannot be empty.');
      return;
    }
    if (trimmed.length > 60) {
      setEditingError('Food name must be 60 characters or fewer.');
      return;
    }

    onChange({
      ...values,
      [mealKey]: values[mealKey].map((item) =>
        item.id === entryId
          ? {
              ...item,
              name: trimmed,
              portion: editingPortion,
              isCustom: item.isCustom || trimmed !== item.name,
            }
          : item
      ),
    });
    setEditingEntryId(null);
    setEditingError(null);
  };

  const handleAddCustomFood = (mealKey: MealType) => {
    if (values[mealKey].length >= MAX_FOOD_ENTRIES_PER_MEAL) {
      setCustomInputErrors((prev) => ({
        ...prev,
        [mealKey]: `You can add up to ${MAX_FOOD_ENTRIES_PER_MEAL} foods per meal.`,
      }));
      return;
    }

    const trimmedName = customFoodNames[mealKey].trim();
    if (!trimmedName) {
      setCustomInputErrors((prev) => ({
        ...prev,
        [mealKey]: 'Please enter a food name before adding.',
      }));
      return;
    }

    if (trimmedName.length > 60) {
      setCustomInputErrors((prev) => ({
        ...prev,
        [mealKey]: 'Food name must be 60 characters or fewer.',
      }));
      return;
    }

    addFoodToMeal(mealKey, trimmedName, customPortions[mealKey], true);
    setCustomFoodNames((prev) => ({ ...prev, [mealKey]: '' }));
    setCustomInputErrors((prev) => {
      const next = { ...prev };
      delete next[mealKey];
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (totalEntriesCount === 0) {
      setValidationError(
        'Please add at least one food item to any meal before continuing.'
      );
      return;
    }
    setValidationError(null);
    onContinue();
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-8">
      {/* Intro Heading */}
      <div className="space-y-2 border-b border-slate-200/80 pb-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
          Let&apos;s understand what you eat.
        </h1>
        <p className="text-base leading-relaxed text-slate-600">
          Tell us about your usual eating habits. You can update these details
          anytime.
        </p>
      </div>

      {/* Four Meal Sections */}
      <div className="divide-y divide-slate-200/80">
        {MEAL_SECTIONS.map((meal, index) => {
          const mealItems = values[meal.key];
          const isExpanded = expandedMeal === meal.key;

          return (
            <section
              key={meal.key}
              aria-labelledby={`meal-heading-${meal.key}`}
              className={index === 0 ? 'pb-7' : 'py-7'}
            >
              {/* Meal Header Row */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-baseline gap-2.5">
                    <h2
                      id={`meal-heading-${meal.key}`}
                      className="font-display text-base font-semibold text-slate-900 sm:text-lg"
                    >
                      {meal.number}. {meal.label}
                    </h2>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {mealItems.length === 0
                        ? 'No items yet'
                        : `${mealItems.length} ${
                            mealItems.length === 1 ? 'item' : 'items'
                          }`}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">{meal.subtitle}</p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setExpandedMeal((prev) =>
                      prev === meal.key ? null : meal.key
                    )
                  }
                  aria-expanded={isExpanded}
                  aria-controls={`meal-picker-${meal.key}`}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                    isExpanded
                      ? 'border-emerald-700 bg-emerald-50/70 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {isExpanded ? (
                    <>
                      <span>Hide food options</span>
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                      <span>Add food</span>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>

              {/* Expandable Food & Custom Entry Picker */}
              {isExpanded && (
                <div
                  id={`meal-picker-${meal.key}`}
                  className="mt-4 space-y-4 rounded-xl border border-slate-200/90 bg-slate-50/50 p-4 sm:p-5"
                >
                  <div className="space-y-2.5">
                    <p className="text-xs font-medium text-slate-700">
                      Select typical foods for {meal.label.toLowerCase()}
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {SAMPLE_INDIAN_FOODS.map((food) => {
                        const isSelected = mealItems.some(
                          (item) => !item.isCustom && item.name === food.name
                        );
                        return (
                          <button
                            key={food.name}
                            type="button"
                            onClick={() =>
                              handleToggleSampleFood(
                                meal.key,
                                food.name,
                                food.defaultPortion
                              )
                            }
                            aria-pressed={isSelected}
                            className={`flex min-h-[40px] items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                              isSelected
                                ? 'border-emerald-700 bg-emerald-50 text-emerald-950'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            <span className="truncate">{food.name}</span>
                            {isSelected ? (
                              <Check
                                className="h-3.5 w-3.5 shrink-0 text-emerald-700"
                                strokeWidth={2.5}
                                aria-hidden="true"
                              />
                            ) : (
                              <Plus
                                className="h-3.5 w-3.5 shrink-0 text-slate-400"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Custom Food Entry */}
                  <div className="space-y-2 border-t border-slate-200/80 pt-4">
                    <label
                      htmlFor={`custom-food-${meal.key}`}
                      className="block text-xs font-medium text-slate-700"
                    >
                      Or add another food
                    </label>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        id={`custom-food-${meal.key}`}
                        type="text"
                        placeholder="e.g., Khichdi, Sprouts, Paratha"
                        value={customFoodNames[meal.key]}
                        onChange={(e) => {
                          const nextVal = e.target.value;
                          setCustomFoodNames((prev) => ({
                            ...prev,
                            [meal.key]: nextVal,
                          }));
                          if (customInputErrors[meal.key]) {
                            setCustomInputErrors((prev) => {
                              const next = { ...prev };
                              delete next[meal.key];
                              return next;
                            });
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomFood(meal.key);
                          }
                        }}
                        aria-invalid={Boolean(customInputErrors[meal.key])}
                        aria-describedby={
                          customInputErrors[meal.key]
                            ? `custom-error-${meal.key}`
                            : undefined
                        }
                        className="min-h-[40px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/20"
                      />
                      <select
                        aria-label={`Portion for custom ${meal.label.toLowerCase()} food`}
                        value={customPortions[meal.key]}
                        onChange={(e) =>
                          setCustomPortions((prev) => ({
                            ...prev,
                            [meal.key]: e.target.value as StandardPortion,
                          }))
                        }
                        className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus-visible:border-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/20"
                      >
                        {STANDARD_PORTIONS.map((portion) => (
                          <option key={portion} value={portion}>
                            {portion}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleAddCustomFood(meal.key)}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Add</span>
                      </button>
                    </div>
                    {customInputErrors[meal.key] && (
                      <p
                        id={`custom-error-${meal.key}`}
                        className="flex items-center gap-1.5 text-xs font-medium text-red-700"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{customInputErrors[meal.key]}</span>
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Summary of Selected Foods Under Each Meal */}
              <div className="mt-4">
                {mealItems.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No foods selected for {meal.label.toLowerCase()}.
                  </p>
                ) : (
                  <ul
                    aria-label={`Selected foods for ${meal.label}`}
                    className="divide-y divide-slate-200/80 rounded-xl border border-slate-200 bg-white"
                  >
                    {mealItems.map((entry) => {
                      const isEditingThis = editingEntryId === entry.id;

                      if (isEditingThis) {
                        return (
                          <li
                            key={entry.id}
                            className="space-y-2.5 bg-emerald-50/30 p-3.5"
                          >
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                              <input
                                type="text"
                                aria-label="Edit food name"
                                value={editingName}
                                onChange={(e) => {
                                  setEditingName(e.target.value);
                                  if (editingError) setEditingError(null);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    saveEditedEntry(meal.key, entry.id);
                                  } else if (e.key === 'Escape') {
                                    cancelEditingEntry();
                                  }
                                }}
                                className="min-h-[38px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus-visible:border-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/20"
                              />
                              <select
                                aria-label="Edit food portion"
                                value={editingPortion}
                                onChange={(e) =>
                                  setEditingPortion(
                                    e.target.value as StandardPortion
                                  )
                                }
                                className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus-visible:border-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/20"
                              >
                                {STANDARD_PORTIONS.map((portion) => (
                                  <option key={portion} value={portion}>
                                    {portion}
                                  </option>
                                ))}
                              </select>
                              <div className="flex items-center justify-end gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    saveEditedEntry(meal.key, entry.id)
                                  }
                                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer"
                                >
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Save</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={cancelEditingEntry}
                                  aria-label="Cancel editing"
                                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer"
                                >
                                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Cancel</span>
                                </button>
                              </div>
                            </div>
                            {editingError && (
                              <p className="flex items-center gap-1.5 text-xs font-medium text-red-700">
                                <AlertCircle
                                  className="h-3.5 w-3.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{editingError}</span>
                              </p>
                            )}
                          </li>
                        );
                      }

                      return (
                        <li
                          key={entry.id}
                          className="flex flex-col gap-2.5 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                        >
                          <div className="flex items-baseline gap-2 min-w-0">
                            <span className="truncate text-sm font-medium text-slate-900">
                              {entry.name}
                            </span>
                            {entry.isCustom && (
                              <span className="text-xs text-slate-400 shrink-0">
                                Custom
                              </span>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-2 sm:justify-end shrink-0">
                            <label
                              className="sr-only"
                              htmlFor={`portion-${entry.id}`}
                            >
                              Portion for {entry.name}
                            </label>
                            <select
                              id={`portion-${entry.id}`}
                              value={entry.portion}
                              onChange={(e) =>
                                handleUpdatePortion(
                                  meal.key,
                                  entry.id,
                                  e.target.value as StandardPortion
                                )
                              }
                              className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 focus-visible:border-emerald-700 focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/20"
                            >
                              {STANDARD_PORTIONS.map((portion) => (
                                <option key={portion} value={portion}>
                                  {portion}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              onClick={() => startEditingEntry(entry)}
                              aria-label={`Edit ${entry.name} in ${meal.label}`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleRemoveEntry(meal.key, entry.id)
                              }
                              aria-label={`Remove ${entry.name} from ${meal.label}`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Form Footer, Validation & Navigation */}
      <div className="space-y-4 border-t border-slate-200/80 pt-6">
        {validationError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/70 px-4 py-3 text-sm text-red-800"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-red-700"
              aria-hidden="true"
            />
            <span>{validationError}</span>
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back</span>
          </button>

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
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}

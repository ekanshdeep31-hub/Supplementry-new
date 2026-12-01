import {
  FormFieldName,
  ProfileValidationErrors,
  UserProfileFormValues,
} from '../types/profile';

export function validateField(
  field: FormFieldName,
  values: UserProfileFormValues
): string | undefined {
  switch (field) {
    case 'name': {
      if (values.name.trim().length > 80) {
        return 'Name must be 80 characters or fewer.';
      }
      return undefined;
    }

    case 'age': {
      const trimmed = values.age.trim();
      if (!trimmed) {
        return 'Please enter your age.';
      }
      const parsed = Number(trimmed);
      if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) {
        return 'Please enter your age as a whole number.';
      }
      if (parsed < 18 || parsed > 120) {
        return 'Nutritionry is designed for adults aged 18 to 120.';
      }
      return undefined;
    }

    case 'dietPreference': {
      if (!values.dietPreference) {
        return 'Please select your diet preference.';
      }
      return undefined;
    }

    case 'heightCm': {
      const trimmed = values.heightCm.trim();
      if (!trimmed) {
        return undefined;
      }
      const parsed = Number(trimmed);
      if (!Number.isFinite(parsed) || parsed < 50 || parsed > 260) {
        return 'Please enter a valid height between 50 and 260 cm.';
      }
      return undefined;
    }

    case 'weightKg': {
      const trimmed = values.weightKg.trim();
      if (!trimmed) {
        return undefined;
      }
      const parsed = Number(trimmed);
      if (!Number.isFinite(parsed) || parsed < 20 || parsed > 300) {
        return 'Please enter a valid weight between 20 and 300 kg.';
      }
      return undefined;
    }

    case 'activityLevel': {
      if (!values.activityLevel) {
        return 'Please select your activity level.';
      }
      return undefined;
    }

    case 'sexReference':
      return undefined;

    default:
      return undefined;
  }
}

export function validateProfileForm(
  values: UserProfileFormValues
): ProfileValidationErrors {
  const fields: FormFieldName[] = [
    'name',
    'age',
    'dietPreference',
    'heightCm',
    'weightKg',
    'activityLevel',
    'sexReference',
  ];

  const errors: ProfileValidationErrors = {};
  for (const field of fields) {
    const error = validateField(field, values);
    if (error) {
      errors[field] = error;
    }
  }
  return errors;
}

export function getLocalAssessmentDateString(): string {
  const now = new Date();
  return now.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function getLocalAssessmentDateIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatIsoDateReadable(dateIso: string): string {
  if (!isValidLocalDateIso(dateIso)) return dateIso;
  const [yearStr, monthStr, dayStr] = dateIso.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10) - 1;
  const day = parseInt(dayStr, 10);
  const dateObj = new Date(year, month, day);
  return dateObj.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export const MAX_HISTORY_LOOKBACK_DAYS = 30;

export function isValidLocalDateIso(dateIso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return false;
  const [yearStr, monthStr, dayStr] = dateIso.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);
  const day = parseInt(dayStr, 10);
  const dateObj = new Date(year, month - 1, day);
  return (
    dateObj.getFullYear() === year &&
    dateObj.getMonth() === month - 1 &&
    dateObj.getDate() === day
  );
}

export function getLocalDateOffsetIso(
  daysOffset: number,
  baseIso: string = getLocalAssessmentDateIso()
): string {
  const [yearStr, monthStr, dayStr] = baseIso.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10) - 1;
  const day = parseInt(dayStr, 10);
  const dateObj = new Date(year, month, day);
  dateObj.setDate(dateObj.getDate() + daysOffset);
  const outYear = dateObj.getFullYear();
  const outMonth = String(dateObj.getMonth() + 1).padStart(2, '0');
  const outDay = String(dateObj.getDate()).padStart(2, '0');
  return `${outYear}-${outMonth}-${outDay}`;
}

export function isDateSelectable(
  dateIso: string,
  todayIso: string = getLocalAssessmentDateIso(),
  maxDaysBack: number = MAX_HISTORY_LOOKBACK_DAYS
): boolean {
  if (!isValidLocalDateIso(dateIso) || !isValidLocalDateIso(todayIso)) {
    return false;
  }
  const minIso = getLocalDateOffsetIso(-maxDaysBack, todayIso);
  return dateIso >= minIso && dateIso <= todayIso;
}

export type SaveAssessmentControlMode =
  | 'saved'
  | 'save-today'
  | 'save-past'
  | 'update-today'
  | 'update-past'
  | 'hidden';

export interface SaveAssessmentControlResult {
  mode: SaveAssessmentControlMode;
  label: string;
}

export function getSaveAssessmentControlState(params: {
  targetDate: string;
  todayIso: string;
  recordExists: boolean;
  hasUnsavedChanges: boolean;
  hasCurrentFoods: boolean;
  allowEmptySave?: boolean;
}): SaveAssessmentControlResult {
  const {
    targetDate,
    todayIso,
    recordExists,
    hasUnsavedChanges,
    hasCurrentFoods,
    allowEmptySave = false,
  } = params;
  const isToday = targetDate === todayIso;

  if (recordExists) {
    if (!hasUnsavedChanges) {
      return { mode: 'saved', label: 'Saved' };
    }
    return isToday
      ? { mode: 'update-today', label: "Update Today's Assessment" }
      : { mode: 'update-past', label: `Update Assessment (${targetDate})` };
  }

  if (!allowEmptySave && !hasCurrentFoods && !hasUnsavedChanges) {
    return { mode: 'hidden', label: '' };
  }

  return isToday
    ? { mode: 'save-today', label: "Save Today's Assessment" }
    : { mode: 'save-past', label: `Save Assessment (${targetDate})` };
}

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
        return 'Supplementry is designed for adults aged 18 to 120.';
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

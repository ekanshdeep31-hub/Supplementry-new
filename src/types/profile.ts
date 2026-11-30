export type DietPreference =
  | 'Vegetarian'
  | 'Non-vegetarian'
  | 'Eggetarian'
  | 'Vegan';

export type ActivityLevel =
  | 'Sedentary'
  | 'Lightly active'
  | 'Moderately active'
  | 'Very active';

export type SexReference = 'Male' | 'Female' | 'Prefer not to say';

export interface UserProfileFormValues {
  name: string;
  age: string;
  dietPreference: DietPreference | '';
  heightCm: string;
  weightKg: string;
  activityLevel: ActivityLevel | '';
  sexReference: SexReference | '';
}

export type FormFieldName = keyof UserProfileFormValues;

export type ProfileValidationErrors = Partial<Record<FormFieldName, string>>;

export interface OptionItem<T extends string> {
  value: T;
  label: string;
  description: string;
}

export const DIET_PREFERENCE_OPTIONS: OptionItem<DietPreference>[] = [
  {
    value: 'Vegetarian',
    label: 'Vegetarian',
    description: 'Plant-based foods and dairy, without meat, fish, or eggs',
  },
  {
    value: 'Non-vegetarian',
    label: 'Non-vegetarian',
    description: 'Includes plant foods along with meat, poultry, or seafood',
  },
  {
    value: 'Eggetarian',
    label: 'Eggetarian',
    description: 'Vegetarian diet that includes eggs and dairy products',
  },
  {
    value: 'Vegan',
    label: 'Vegan',
    description: 'Exclusively plant-based foods without animal products',
  },
];

export const ACTIVITY_LEVEL_OPTIONS: OptionItem<ActivityLevel>[] = [
  {
    value: 'Sedentary',
    label: 'Sedentary',
    description: 'Mostly seated daily routine with minimal structured exercise',
  },
  {
    value: 'Lightly active',
    label: 'Lightly active',
    description: 'Light daily movement or gentle exercise 1–3 days per week',
  },
  {
    value: 'Moderately active',
    label: 'Moderately active',
    description: 'Moderate exercise or brisk activity 3–5 days per week',
  },
  {
    value: 'Very active',
    label: 'Very active',
    description: 'Vigorous training or physically demanding routine most days',
  },
];

export const SEX_REFERENCE_OPTIONS: { value: SexReference; label: string }[] = [
  { value: 'Male', label: 'Male' },
  { value: 'Female', label: 'Female' },
  { value: 'Prefer not to say', label: 'Prefer not to say' },
];

export const INITIAL_PROFILE_VALUES: UserProfileFormValues = {
  name: '',
  age: '',
  dietPreference: '',
  heightCm: '',
  weightKg: '',
  activityLevel: '',
  sexReference: '',
};

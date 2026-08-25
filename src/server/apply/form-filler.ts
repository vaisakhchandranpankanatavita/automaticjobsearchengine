// Heuristic label -> profile field matching for Indeed Easy Apply forms.
// Kept as a small, extendable rule table rather than baked into the
// orchestration logic, since new question types show up regularly.

export interface ApplicantProfile {
  fullName: string;
  email: string;
  phone?: string | null;
  location?: string | null;
}

export interface FieldMatchRule {
  labelPattern: RegExp;
  resolve: (profile: ApplicantProfile) => string | null;
}

export const fieldMatchRules: FieldMatchRule[] = [
  {
    labelPattern: /full name|your name/i,
    resolve: (p) => p.fullName,
  },
  {
    labelPattern: /first name/i,
    resolve: (p) => p.fullName.split(" ")[0] ?? null,
  },
  {
    labelPattern: /last name/i,
    resolve: (p) => p.fullName.split(" ").slice(1).join(" ") || null,
  },
  {
    labelPattern: /e-?mail/i,
    resolve: (p) => p.email,
  },
  {
    labelPattern: /phone/i,
    resolve: (p) => p.phone ?? null,
  },
  {
    labelPattern: /city|location|address/i,
    resolve: (p) => p.location ?? null,
  },
];

export interface FieldFillResult {
  label: string;
  matchedRule: boolean;
  valueFilled: string | null;
}

export function matchFieldValue(
  label: string,
  profile: ApplicantProfile
): FieldFillResult {
  for (const rule of fieldMatchRules) {
    if (rule.labelPattern.test(label)) {
      const value = rule.resolve(profile);
      return { label, matchedRule: true, valueFilled: value };
    }
  }
  return { label, matchedRule: false, valueFilled: null };
}

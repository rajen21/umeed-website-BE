export type StudentLocationOption = {
  code: string;
  label: string;
};

export const DEFAULT_STUDENT_LOCATIONS: StudentLocationOption[] = [
  { code: "paldi", label: "Paldi" },
  { code: "chandkheda", label: "Chandkheda" },
];

export const STUDENT_LOCATIONS_SETTING_KEY = "student_locations";

export function parseStudentLocationsJson(
  value: string | null | undefined,
): StudentLocationOption[] {
  if (!value) return DEFAULT_STUDENT_LOCATIONS;
  try {
    const parsed = JSON.parse(value) as StudentLocationOption[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    /* use defaults */
  }
  return DEFAULT_STUDENT_LOCATIONS;
}

export function resolveStudentLocationCode(
  input: string,
  options: StudentLocationOption[] = DEFAULT_STUDENT_LOCATIONS,
): string | null {
  const normalized = input.trim().toLowerCase();
  const match = options.find(
    (loc) =>
      loc.code.toLowerCase() === normalized ||
      loc.label.trim().toLowerCase() === normalized,
  );
  return match?.code ?? null;
}

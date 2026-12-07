/** Same rules as the main server: 1-18 characters, at least one alphanumeric. */
export function toID(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

export function validateName(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const name = input.replace(/[|,;\s]+/g, " ").trim();
  if (!name.length || name.length > 18 || !toID(name)) return null;
  return name;
}

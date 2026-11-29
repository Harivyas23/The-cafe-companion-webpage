/**
 * Sanitizes free-text user input to strip HTML tags, control characters,
 * and common prompt-injection delimiters while enforcing a strict max length.
 */
export function sanitizeUserText(raw: string, maxLength: number): string {
  return raw
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function clampTableId(raw: string | undefined): number {
  const parsed = Number.parseInt(raw ?? '4', 10);
  if (Number.isNaN(parsed) || parsed < 1 || parsed > 12) {
    return 4;
  }
  return parsed;
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

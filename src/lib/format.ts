/** Formats a percentage for display, or an em dash when there is no data. */
export function formatPercent(value: number | null, digits = 1): string {
  return value === null ? "—" : `${value.toFixed(digits)}%`;
}

/** Formats a difference in percentage points with an explicit sign, e.g. "+3.2 pp". */
export function formatPoints(value: number | null, digits = 1): string {
  if (value === null) return "—";
  const rounded = Number(value.toFixed(digits));
  // Avoid "-0.0": anything that rounds to zero shows without a sign.
  if (rounded === 0) return `${(0).toFixed(digits)} pp`;
  const sign = rounded > 0 ? "+" : "−";
  return `${sign}${Math.abs(rounded).toFixed(digits)} pp`;
}
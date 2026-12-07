import type { CSSProperties } from "react";

/**
 * Chart styling from the design tokens in globals.css, so charts follow the
 * light and dark themes. chart-1 (indigo) is the main series, chart-2 (amber)
 * the second.
 */
export const CHART_COLORS = {
  primary: "var(--chart-1)",
  secondary: "var(--chart-2)",
} as const;

/** Very light gridlines. */
export const GRID_STROKE = "var(--border)";

export const AXIS_TICK = { fill: "var(--muted-foreground)", fontSize: 12 };

/** Tooltips look like small cards. */
export const TOOLTIP_STYLE: CSSProperties = {
  backgroundColor: "var(--popover)",
  color: "var(--popover-foreground)",
  border: "1px solid var(--border)",
  borderRadius: "calc(var(--radius) * 0.8)",
  boxShadow: "0 2px 8px rgb(0 0 0 / 0.06)",
  fontSize: 12,
};

export const TOOLTIP_LABEL_STYLE: CSSProperties = {
  color: "var(--popover-foreground)",
  fontWeight: 600,
};

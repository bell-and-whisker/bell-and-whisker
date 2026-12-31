/** Course display rounding for graph labels, equations, and alt text. */

export function formatTick(n: number): string {
  if (!Number.isFinite(n)) return "—";
  const abs = Math.abs(n);
  if (abs >= 1000) return Math.round(n).toLocaleString("en-US");
  if (Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n));
  if (abs >= 10) return n.toFixed(1).replace(/\.0$/, "");
  return Number(n.toPrecision(3)).toString();
}

export function formatCourseNumber(n: number): string {
  if (!Number.isFinite(n)) return "—";
  const abs = Math.abs(n);
  if (abs >= 100) return Math.round(n).toLocaleString("en-US");
  if (abs >= 10) return n.toFixed(1).replace(/\.0$/, "");
  if (abs >= 1) return n.toFixed(2).replace(/0$/, "").replace(/\.$/, "");
  return n.toFixed(3);
}

export function formatCorrelation(r: number): string {
  if (!Number.isFinite(r)) return "—";
  return r.toFixed(3);
}

export function regressionEquation(intercept: number, slope: number, r: number): string {
  const b0 = formatCourseNumber(intercept);
  const b1 = formatCourseNumber(Math.abs(slope));
  const sign = slope < 0 ? "−" : "+";
  return `ŷ = ${b0} ${sign} ${b1}x, r = ${formatCorrelation(r)}`;
}

const AXIS_LABELS: Record<string, string> = {
  Bachelors: "Adults with a bachelor's degree (%)",
  Income: "Median household income ($)",
  DurationMin: "Duration (minutes)",
  DistanceMi: "Distance (miles)",
  ModeGroup: "Travel mode",
  TripPurpose: "Trip purpose",
  TimeOfDay: "Time of day",
  Spending: "Health spending",
  LifeExp: "Life expectancy (years)",
  Temp: "Temperature",
  BikesRented: "Bikes rented",
  Sleep: "Sleep (hours)",
  TMAX: "Daily high temperature",
};

export function axisTitle(column: string): string {
  return AXIS_LABELS[column] ?? column;
}

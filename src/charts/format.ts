/** Compatibility re-export. Chart number formatting lives in src/format/number.ts. */
export {
  formatCorrelation,
  formatCourseNumber,
  formatTick,
  regressionEquation,
} from "../format/number";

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

// WCAG 2.1 contrast ratio verifier for Bell and Whisker themes (Office & Club)
// Run: node scripts/verify-contrast.mjs

function hexToRgb(hex) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(fg, bg) {
  const l1 = luminance(fg), l2 = luminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
const checks = [
  ["Office", "Body text on canvas (--text / --bg)", "#1B2A38", "#F5F7FA", 4.5],
  ["Office", "Body text on card (--text / --card)", "#1B2A38", "#FFFFFF", 4.5],
  ["Office", "Muted text on card (--text-muted / --card)", "#4B5B6B", "#FFFFFF", 4.5],
  ["Office", "Muted text on soft (--text-muted / --soft)", "#4B5B6B", "#EDF2F7", 4.5],
  ["Office", "Header text on header (--header-ink / --header-bg)", "#FFFFFF", "#1D354D", 4.5],
  ["Office", "Header eyebrow on header (--header-muted / --header-bg)", "#D9E8F5", "#1D354D", 4.5],
  ["Office", "Primary button text (--on-primary / --navy)", "#FFFFFF", "#1D4B7A", 4.5],
  ["Office", "Primary heading on card (--navy / --card)", "#1D4B7A", "#FFFFFF", 4.5],
  ["Office", "Secondary accent button text (--on-teal / --teal)", "#FFFFFF", "#006B5E", 4.5],
  ["Office", "Pill text on pill bg (--teal / --teal-soft)", "#006B5E", "#E6F5F2", 4.5],
  ["Office", "Alert text on alert bg (--crimson-ink / --crimson-soft)", "#7A1212", "#FDF2F2", 4.5],
  ["Office", "Disabled button text (--disabled-ink / --disabled-bg)", "#475563", "#E4E9EF", 4.5],
  ["Office", "Interactive border on card (--border / --card)", "#718090", "#FFFFFF", 3.0],
  ["Office", "Focus ring on card (--focus / --card)", "#9A5500", "#FFFFFF", 3.0],
  ["Office", "Focus ring on header (--focus-header / --header-bg)", "#FFCA6B", "#1D354D", 3.0],
  ["Office", "Chart series 1 Navy (--chart-1 / --card)", "#1D4B7A", "#FFFFFF", 3.0],
  ["Office", "Chart series 2 Teal (--chart-2 / --card)", "#007268", "#FFFFFF", 3.0],
  ["Office", "Chart series 3 Burnt Orange (--chart-3 / --card)", "#C45100", "#FFFFFF", 3.0],
  ["Office", "Chart series 4 Purple (--chart-4 / --card)", "#6B3FA0", "#FFFFFF", 3.0],
  ["Office", "Chart series 5 Berry (--chart-5 / --card)", "#A63268", "#FFFFFF", 3.0],
  ["Office", "Chart series 6 Slate (--chart-6 / --card)", "#5A6772", "#FFFFFF", 3.0],
  ["Office", "Mean marker on card (--mean-mark / --card)", "#C42B2B", "#FFFFFF", 3.0],
  ["Office", "Median marker on card (--median-mark / --card)", "#1B2A38", "#FFFFFF", 3.0],
  ["Club", "Body text on canvas (--text / --bg)", "#EEF4FF", "#0A0D14", 4.5],
  ["Club", "Body text on card (--text / --card)", "#EEF4FF", "#111622", 4.5],
  ["Club", "Muted text on card (--text-muted / --card)", "#9FB0CC", "#111622", 4.5],
  ["Club", "Muted text on soft (--text-muted / --soft)", "#9FB0CC", "#182032", 4.5],
  ["Club", "Header text on header (--header-ink / --header-bg)", "#EEF4FF", "#07090F", 4.5],
  ["Club", "Header eyebrow on header (--header-muted / --header-bg)", "#9FD8E8", "#07090F", 4.5],
  ["Club", "Header text on cyan gradient stop (--header-ink / --club-header-cyan)", "#EEF4FF", "#06313A", 4.5],
  ["Club", "Header text on magenta gradient stop (--header-ink / --club-header-magenta)", "#EEF4FF", "#471B43", 4.5],
  ["Club", "Header eyebrow on cyan gradient stop (--header-muted / --club-header-cyan)", "#9FD8E8", "#06313A", 4.5],
  ["Club", "Header eyebrow on magenta gradient stop (--header-muted / --club-header-magenta)", "#9FD8E8", "#471B43", 4.5],
  ["Club", "Primary button text (--on-primary / --navy Cyan)", "#06131A", "#00E5FF", 4.5],
  ["Club", "Primary heading on card (--navy Cyan / --card)", "#00E5FF", "#111622", 4.5],
  ["Club", "Secondary accent button text (--on-teal / --teal Magenta)", "#0D0512", "#FF4FD8", 4.5],
  ["Club", "Pill text on pill bg (--pill-ink / --teal-soft)", "#FF8AE6", "#2A122B", 4.5],
  ["Club", "Alert text on alert bg (--crimson-ink / --crimson-soft)", "#FFB3C1", "#2B1018", 4.5],
  ["Club", "Disabled button text (--disabled-ink / --disabled-bg)", "#8B9AB5", "#1C2436", 4.5],
  ["Club", "Interactive border on card (--border / --card)", "#6B7D9E", "#111622", 3.0],
  ["Club", "Focus ring on card (--focus / --card)", "#FFB800", "#111622", 3.0],
  ["Club", "Focus ring on header (--focus-header / --header-bg)", "#FFB800", "#07090F", 3.0],
  ["Club", "Chart series 1 Electric Cyan (--chart-1 / --card)", "#00E5FF", "#111622", 3.0],
  ["Club", "Chart series 2 Neon Magenta (--chart-2 / --card)", "#FF4FD8", "#111622", 3.0],
  ["Club", "Chart series 3 Laser Amber (--chart-3 / --card)", "#FFB800", "#111622", 3.0],
  ["Club", "Chart series 4 Volt Mint (--chart-4 / --card)", "#4ADE80", "#111622", 3.0],
  ["Club", "Chart series 5 Ultraviolet (--chart-5 / --card)", "#A78BFA", "#111622", 3.0],
  ["Club", "Chart series 6 Chrome Slate (--chart-6 / --card)", "#94A3B8", "#111622", 3.0],
  ["Club", "Mean marker on card (--mean-mark / --card)", "#FF4FD8", "#111622", 3.0],
  ["Club", "Median marker on card (--median-mark / --card)", "#FFB800", "#111622", 3.0],
];
let failed = 0;
console.log("| Theme | Pair | FG | BG | Ratio | Req | Status |");
console.log("|---|---|---|---|---:|---:|---|");
for (const [theme, label, fg, bg, req] of checks) {
  const r = contrast(fg, bg);
  const ok = r >= req;
  if (!ok) failed++;
  console.log("| " + theme + " | " + label + " | `" + fg + "` | `" + bg + "` | " + r.toFixed(2) + ":1 | " + req.toFixed(1) + ":1 | " + (ok ? "PASS" : "FAIL") + " |");
}
console.log("\nTotal: " + checks.length + " checks, " + failed + " failed.");
process.exit(failed ? 1 : 0);

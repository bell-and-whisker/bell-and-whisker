/** Vite base path for local builds and for GitHub Pages. */
export function pagesBase(env: NodeJS.ProcessEnv = process.env): string {
  if (env.GITHUB_PAGES !== "true") return "./";
  const raw = (env.PAGES_BASE ?? "/bell-and-whisker/").trim() || "/bell-and-whisker/";
  if (raw === "/") return "/";
  const lead = raw.startsWith("/") ? raw : `/${raw}`;
  return lead.endsWith("/") ? lead : `${lead}/`;
}

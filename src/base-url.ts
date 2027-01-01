/** Public URL prefix from the Vite base. Local builds use "./". Pages builds use PAGES_BASE. */
export function appBase(): string {
  return import.meta.env.BASE_URL || "./";
}

export function assetUrl(path: string): string {
  return `${appBase()}${path.replace(/^\.\//, "")}`;
}

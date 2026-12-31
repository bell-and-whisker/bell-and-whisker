/** Public URL prefix. Local builds use "./"; the Pages build uses "/bell-and-whisker/". */
export function appBase(): string {
  return import.meta.env.BASE_URL || "./";
}

export function assetUrl(path: string): string {
  return `${appBase()}${path.replace(/^\.\//, "")}`;
}

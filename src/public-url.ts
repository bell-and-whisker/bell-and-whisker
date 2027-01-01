/** Production origin for share links and course links. Local development keeps the current origin. */
export function publicOrigin(location: Pick<Location, "hostname" | "origin"> = window.location): string {
  if (location.hostname === "localhost" || location.hostname === "127.0.0.1") return location.origin;
  return "https://bellandwhisker.com";
}

export function publicPageUrl(search: string, hash: string, location: Pick<Location, "hostname" | "origin" | "pathname"> = window.location): string {
  const base = publicOrigin(location);
  const pathname = location.hostname === "localhost" || location.hostname === "127.0.0.1" ? location.pathname : "/";
  return `${base}${pathname}${search}${hash}`;
}

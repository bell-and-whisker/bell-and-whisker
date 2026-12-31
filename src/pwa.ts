import { appBase, assetUrl } from "./base-url";

export function registerServiceWorker(onUpdate: () => void): void {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register(assetUrl("sw.js"), { scope: appBase() }).then((reg) => {
      reg.addEventListener("updatefound", () => {
        const worker = reg.installing;
        worker?.addEventListener("statechange", () => {
          if (worker.state === "installed" && navigator.serviceWorker.controller) onUpdate();
        });
      });
    }).catch(() => undefined);
  });
}

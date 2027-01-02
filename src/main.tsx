import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { ViewStateProvider } from "./view/ViewState";
import { registerServiceWorker } from "./pwa";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ViewStateProvider>
      <App />
    </ViewStateProvider>
  </StrictMode>,
);

registerServiceWorker(() => {
  window.dispatchEvent(new Event("bw-update"));
});

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

const FOCUSABLE = "select, input, textarea, button, [href], [tabindex]:not([tabindex='-1'])";

function setAppInert(inert: boolean) {
  const root = document.getElementById("root");
  if (!root) return;
  if (inert) root.setAttribute("inert", "");
  else root.removeAttribute("inert");
}

/** Close the dialog and land on the results heading in the same turn, before NVDA reads the document. */
export function focusResultsHeading() {
  setAppInert(false);
  const dialog = document.querySelector("dialog[open]");
  if (dialog instanceof HTMLDialogElement) dialog.close();
  document.getElementById("results-h")?.focus();
}

export function ModalDialog(props: {
  labelledBy: string;
  onClose: () => void;
  returnFocus?: HTMLElement | null;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef(props.onClose);
  closeRef.current = props.onClose;
  const returnRef = useRef(props.returnFocus ?? null);
  returnRef.current = props.returnFocus ?? returnRef.current;

  useLayoutEffect(() => {
    const node = ref.current;
    const previous = returnRef.current ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setAppInert(true);
    if (node && !node.open) node.show();
    const focusable = node?.querySelector<HTMLElement>(FOCUSABLE);
    focusable?.focus();
    const onCancel = (event: Event) => {
      event.preventDefault();
      closeRef.current();
    };
    node?.addEventListener("cancel", onCancel);
    return () => {
      node?.removeEventListener("cancel", onCancel);
      setAppInert(false);
      if (node?.open) node.close();
      // Focus is restored by the caller after the dialog unmounts, so a
      // Strict Mode remount does not pull focus back out of the dialog.
      void previous;
    };
  }, []);

  return createPortal(
    <>
      <div className="modal-backdrop" aria-hidden="true" />
      <dialog
        ref={ref}
        className="modal"
        aria-labelledby={props.labelledBy}
        aria-modal="true"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            closeRef.current();
            return;
          }
          if (event.key !== "Tab") return;
          const node = ref.current;
          if (!node) return;
          const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)]
            .filter((el) => !el.hasAttribute("disabled") && el.tabIndex !== -1);
          if (items.length === 0) return;
          const first = items[0];
          const last = items[items.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }}
      >
        {props.children}
      </dialog>
    </>,
    document.body,
  );
}

import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from "react";
import { initialView, viewReducer, type ViewAction } from "./view-state";
import type { ActiveView } from "./types";

interface ViewStateValue {
  view: ActiveView;
  dispatch: Dispatch<ViewAction>;
}

const ViewStateContext = createContext<ViewStateValue | null>(null);

export function ViewStateProvider({ children }: { children: ReactNode }) {
  const [view, dispatch] = useReducer(viewReducer, initialView);
  return <ViewStateContext.Provider value={{ view, dispatch }}>{children}</ViewStateContext.Provider>;
}

export function useViewState(): ViewStateValue {
  const value = useContext(ViewStateContext);
  if (!value) throw new Error("View state is only available inside ViewStateProvider.");
  return value;
}

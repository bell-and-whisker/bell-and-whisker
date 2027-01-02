import { Component, type ErrorInfo, type ReactNode } from "react";
import { t } from "../i18n/runtime";

interface Props {
  resetKey: string;
  children: ReactNode;
}

interface State {
  failed: boolean;
}

/** Keeps a results-panel render error from blanking the whole app. */
export class ResultsErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  componentDidUpdate(prevProps: Props) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.failed) {
      this.setState({ failed: false });
    }
  }

  render() {
    if (this.state.failed) {
      return (
        <p className="alert" role="alert">
          {t("The results could not be shown. Choose the procedure again, or reload the page.")}
        </p>
      );
    }
    return this.props.children;
  }
}

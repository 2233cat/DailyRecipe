import { Component, type ErrorInfo, type ReactNode } from "react";
import { captureException } from "../lib/monitoring";
import styles from "./AppErrorBoundary.module.css";

interface Props {
  children: ReactNode;
}

interface State {
  failed: boolean;
}

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    captureException(error, { componentStack: info.componentStack });
  }

  render() {
    if (this.state.failed) {
      return (
        <main className={styles.fallback}>
          <h1>CookCook</h1>
          <p>页面暂时无法加载，请刷新后重试。</p>
          <button type="button" onClick={() => window.location.reload()}>
            重新加载
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}

import { Component, type ErrorInfo, type ReactNode } from "react";
import { whatsappLink } from "../data/site";

type Props = { children: ReactNode };
type State = { failed: boolean };

/**
 * If any page throws while rendering, show a friendly message with a way to
 * reach Dessora instead of a blank white screen.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Dessora page error:", error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main id="main-content" className="section-shell" style={{ padding: "4rem 0", textAlign: "center" }}>
        <h1>Something went wrong on this page.</h1>
        <p>Your order is still saved on this device. Reload the page, or message us and we'll take your order.</p>
        <div className="button-row" style={{ justifyContent: "center" }}>
          <button type="button" className="button button-primary" onClick={() => window.location.reload()}>
            Reload the page
          </button>
          <a
            className="button button-ghost"
            href={whatsappLink("Hello Dessora, I'd like to place an order.")}
            target="_blank"
            rel="noopener noreferrer"
          >
            Message us on WhatsApp
          </a>
        </div>
      </main>
    );
  }
}

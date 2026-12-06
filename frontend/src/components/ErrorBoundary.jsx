import { Component } from "react";
import "./ErrorBoundary.css";

export default class ErrorBoundary extends Component {
  state = { error: null };

  // React calls this when a child throws while rendering
  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("ErrorBoundary caught:", error, info.componentStack);
  }

  // Navigating to another page clears the error
  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  reset = () => this.setState({ error: null });

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="error-boundary" role="alert">
        <h1>Something went wrong</h1>
        <p>This page hit an unexpected error. You can try again, or head back to the listings.</p>
        {import.meta.env.DEV && <pre>{String(this.state.error?.message || this.state.error)}</pre>}
        <div className="error-boundary__actions">
          <button type="button" className="error-boundary__primary" onClick={this.reset}>
            Try again
          </button>
          <a href="/" className="error-boundary__secondary">Back to listings</a>
        </div>
      </div>
    );
  }
}
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ErrorBoundary from "./ErrorBoundary";

let shouldThrow = true;
function Maybe() {
  if (shouldThrow) throw new Error("kaboom");
  return <p>Recovered</p>;
}

describe("ErrorBoundary", () => {
  beforeEach(() => {
    shouldThrow = true;
    vi.spyOn(console, "error").mockImplementation(() => {}); // React logs caught errors
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders its children when nothing throws", () => {
    shouldThrow = false;
    render(<ErrorBoundary><Maybe /></ErrorBoundary>);
    expect(screen.getByText("Recovered")).toBeInTheDocument();
  });

  it("shows the recovery UI when a child throws while rendering", () => {
    render(<ErrorBoundary><Maybe /></ErrorBoundary>);
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to listings" })).toHaveAttribute("href", "/");
  });

  it("Try again re-renders the children once the problem is fixed", () => {
    render(<ErrorBoundary><Maybe /></ErrorBoundary>);
    shouldThrow = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByText("Recovered")).toBeInTheDocument();
  });

  it("clears the error when the resetKey changes", () => {
    const { rerender } = render(<ErrorBoundary resetKey="/a"><Maybe /></ErrorBoundary>);
    expect(screen.getByRole("alert")).toBeInTheDocument();

    shouldThrow = false;
    rerender(<ErrorBoundary resetKey="/b"><Maybe /></ErrorBoundary>);
    expect(screen.getByText("Recovered")).toBeInTheDocument();
  });
}); 
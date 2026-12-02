import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

window.scrollTo = vi.fn(); // jsdom doesn't implement it

afterEach(() => {
  cleanup();
});
import { describe, it, expect } from "vitest";
import { getPageNumbers, ELLIPSIS as E } from "./pagination";

describe("getPageNumbers", () => {
  it("shows every page when they all fit", () => {
    expect(getPageNumbers(1, 1)).toEqual([1]);
    expect(getPageNumbers(3, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(getPageNumbers(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("near the start: 1 2 3 4 5 ... last", () => {
    expect(getPageNumbers(1, 24)).toEqual([1, 2, 3, 4, 5, E, 24]);
    expect(getPageNumbers(4, 24)).toEqual([1, 2, 3, 4, 5, E, 24]);
  });

  it("in the middle: 1 ... prev current next ... last", () => {
    expect(getPageNumbers(5, 24)).toEqual([1, E, 4, 5, 6, E, 24]);
    expect(getPageNumbers(12, 24)).toEqual([1, E, 11, 12, 13, E, 24]);
    expect(getPageNumbers(20, 24)).toEqual([1, E, 19, 20, 21, E, 24]);
  });

  it("near the end: 1 ... last-4 ... last, with the last page exactly once", () => {
    expect(getPageNumbers(21, 24)).toEqual([1, E, 20, 21, 22, 23, 24]);
    expect(getPageNumbers(23, 24)).toEqual([1, E, 20, 21, 22, 23, 24]);
    expect(getPageNumbers(24, 24)).toEqual([1, E, 20, 21, 22, 23, 24]);
  });

  // This is the test that exposes the "last page twice" bug
  it("never repeats a page and always has a valid shape, for every page of every size", () => {
    for (let total = 1; total <= 40; total++) {
      for (let current = 1; current <= total; current++) {
        const items = getPageNumbers(current, total);
        const label = `page ${current} of ${total}: ${JSON.stringify(items)}`;
        const pages = items.filter((i) => i !== E);

        // numbers are strictly ascending, so there are no duplicates
        expect(pages, label).toEqual([...new Set(pages)].sort((a, b) => a - b));
        // first and last page always present, and so is the current page
        expect(pages[0], label).toBe(1);
        expect(pages[pages.length - 1], label).toBe(total);
        expect(pages, label).toContain(current);

        items.forEach((item, i) => {
          if (item !== E) return;
          // an ellipsis is never first, last, or next to another ellipsis
          expect(i, label).toBeGreaterThan(0);
          expect(i, label).toBeLessThan(items.length - 1);
          // and it hides at least two pages
          expect(items[i + 1] - items[i - 1], label).toBeGreaterThanOrEqual(3);
        });
      }
    }
  });
});
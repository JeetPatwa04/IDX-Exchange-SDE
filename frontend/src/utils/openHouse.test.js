import { describe, it, expect } from "vitest";
import { getRemarks, formatTime, formatDate } from "./openHouse";

describe("getRemarks", () => {
  it("reads OpenHouseRemarks from inside the all_data JSON string", () => {
    const row = { all_data: JSON.stringify({ OpenHouseRemarks: "Free coffee" }) };
    expect(getRemarks(row)).toBe("Free coffee");
  });

  it("returns null for null, empty, whitespace, or missing remarks", () => {
    for (const value of [null, "", "   "]) {
      expect(getRemarks({ all_data: JSON.stringify({ OpenHouseRemarks: value }) })).toBeNull();
    }
    expect(getRemarks({ all_data: JSON.stringify({ SomethingElse: 1 }) })).toBeNull();
  });

  it("returns null for malformed JSON, a missing all_data, or no row", () => {
    expect(getRemarks({ all_data: "{not json" })).toBeNull();
    expect(getRemarks({})).toBeNull();
    expect(getRemarks(undefined)).toBeNull();
  });
});

describe("formatTime", () => {
  it("formats 24-hour times as 12-hour times", () => {
    expect(formatTime("13:30:00")).toBe("1:30 PM");
    expect(formatTime("09:05:00")).toBe("9:05 AM");
    expect(formatTime("00:00:00")).toBe("12:00 AM");
    expect(formatTime("12:00:00")).toBe("12:00 PM");
  });

  it("returns TBD for bad values", () => {
    expect(formatTime(null)).toBe("TBD");
    expect(formatTime("nope")).toBe("TBD");
  });
});

describe("formatDate", () => {
  it("formats plain dates and ISO timestamps without shifting the day", () => {
    expect(formatDate("2026-09-27")).toContain("Sep 27, 2026");
    expect(formatDate("2027-01-16T06:00:00.000Z")).toContain("Jan 16, 2027");
  });

  it("returns a placeholder for bad values", () => {
    expect(formatDate(null)).toBe("Date TBD");
    expect(formatDate("soon")).toBe("Date TBD");
  });
});
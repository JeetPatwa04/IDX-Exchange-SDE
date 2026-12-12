import { describe, it, expect } from "vitest";
import { getPhotos, getFirstPhoto } from "./photos";

describe("getPhotos", () => {
  it("parses a JSON array string of URLs", () => {
    expect(getPhotos('["https://a.com/1.jpg","https://a.com/2.jpg"]')).toEqual([
      "https://a.com/1.jpg",
      "https://a.com/2.jpg",
    ]);
  });

  it("returns [] for null, undefined, empty, malformed, non-array, and empty-array values", () => {
    for (const bad of [null, undefined, "", "   ", "not json", '{"a":1}', "[]", 42]) {
      expect(getPhotos(bad)).toEqual([]);
    }
  });

  it("drops entries that are not http(s) URLs", () => {
    const raw = JSON.stringify(["https://a.com/1.jpg", "", null, 5, "ftp://x", "javascript:alert(1)"]);
    expect(getPhotos(raw)).toEqual(["https://a.com/1.jpg"]);
  });

  it("accepts an already-parsed array", () => {
    expect(getPhotos(["https://a.com/1.jpg"])).toEqual(["https://a.com/1.jpg"]);
  });

  it("getFirstPhoto returns the first URL or null", () => {
    expect(getFirstPhoto('["https://a.com/1.jpg","https://a.com/2.jpg"]')).toBe("https://a.com/1.jpg");
    expect(getFirstPhoto("")).toBeNull();
  });
});
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fetchProperties, fetchPropertyDetail, fetchOpenHouses } from "./client";

function jsonResponse(body, { ok = true, status = 200 } = {}) {
  return { ok, status, json: () => Promise.resolve(body) };
}

describe("api client", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("builds the query string from the params", async () => {
    fetch.mockResolvedValue(jsonResponse({ total: 0, results: [] }));
    await fetchProperties({ city: "Irvine", beds: "3", limit: 20 });
    expect(fetch).toHaveBeenCalledWith("/api/properties?city=Irvine&beds=3&limit=20");
  });

  it("does not send empty values", async () => {
    fetch.mockResolvedValue(jsonResponse({ total: 0, results: [] }));
    await fetchProperties({ city: "", minPrice: "", zipcode: undefined, baths: null, beds: "3" });
    expect(fetch).toHaveBeenCalledWith("/api/properties?beds=3");
  });

  it("passes sortBy and sortOrder through to the API", async () => {
    fetch.mockResolvedValue(jsonResponse({ total: 0, results: [] }));
    await fetchProperties({ sortBy: "L_SystemPrice", sortOrder: "desc", limit: 20 });
    expect(fetch).toHaveBeenCalledWith("/api/properties?sortBy=L_SystemPrice&sortOrder=desc&limit=20");
  });

  it("returns the parsed JSON on success", async () => {
    const body = { total: 1, limit: 20, offset: 0, results: [{ id: 1 }] };
    fetch.mockResolvedValue(jsonResponse(body));
    await expect(fetchProperties()).resolves.toEqual(body);
  });

  it("throws the backend's error message on a 400", async () => {
    fetch.mockResolvedValue(
      jsonResponse({ error: "minPrice must be a whole number" }, { ok: false, status: 400 })
    );
    await expect(fetchProperties({ minPrice: "abc" })).rejects.toThrow("minPrice must be a whole number");
  });

  it("throws a friendly message when the server is unreachable", async () => {
    fetch.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(fetchProperties()).rejects.toThrow("Cannot reach the server");
  });

  it("throws a friendly message on a 500 with no JSON body", async () => {
    fetch.mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.reject(new Error("not json")),
    });
    await expect(fetchProperties()).rejects.toThrow("Is the backend running?");
  });

  it("requests a single property by id", async () => {
    fetch.mockResolvedValue(jsonResponse({ id: 1 }));
    await fetchPropertyDetail("1189612705");
    expect(fetch).toHaveBeenCalledWith("/api/properties/1189612705");
  });

  it("requests open houses for a listing", async () => {
    fetch.mockResolvedValue(jsonResponse([]));
    await fetchOpenHouses("1189612705");
    expect(fetch).toHaveBeenCalledWith("/api/properties/1189612705/openhouses");
  });
});
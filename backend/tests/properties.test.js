const request = require("supertest");

// The routes only ever call pool.query(...), so a fake pool with a single jest.fn is
// enough. This keeps the tests fast and independent of Docker and MySQL.
jest.mock("../db", () => ({ query: jest.fn() }));

const pool = require("../db");
const app = require("../app");

// pool.query resolves to [rows, fields]. The list endpoint makes two calls:
// first COUNT(*), then the page of rows.
function mockList(total, rows = []) {
  pool.query
    .mockResolvedValueOnce([[{ total }], []])
    .mockResolvedValueOnce([rows, []]);
}

const countCall = () => pool.query.mock.calls[0]; // [sql, values]
const pageCall = () => pool.query.mock.calls[1];

const silenceConsoleError = () => jest.spyOn(console, "error").mockImplementation(() => {});

beforeEach(() => {
  pool.query.mockReset();
});

describe("GET /api/health", () => {
  it("reports ok when the database answers", async () => {
    pool.query.mockResolvedValueOnce([[{ 1: 1 }], []]);
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok", database: "connected" });
  });

  it("returns 500 (and does not crash) when the database is unreachable", async () => {
    const spy = silenceConsoleError();
    pool.query.mockRejectedValueOnce(new Error("connect ECONNREFUSED"));
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ status: "error", database: "disconnected" });
    spy.mockRestore();
  });
});

describe("GET /api/properties", () => {
  it("returns the list shape with default pagination", async () => {
    mockList(87, [{ id: 1 }, { id: 2 }]);
    const res = await request(app).get("/api/properties");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ total: 87, limit: 20, offset: 0, results: [{ id: 1 }, { id: 2 }] });
    expect(countCall()[0]).toContain("FROM rets_property");
    expect(countCall()[0]).not.toContain("WHERE");
    expect(pageCall()[1]).toEqual([20, 0]); // LIMIT, OFFSET
  });

  it("applies limit and offset", async () => {
    mockList(87, []);
    const res = await request(app).get("/api/properties?limit=10&offset=20");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ limit: 10, offset: 20 });
    expect(pageCall()[0]).toContain("LIMIT ? OFFSET ?");
    expect(pageCall()[1]).toEqual([10, 20]);
  });

  it("accepts the maximum page size of 100", async () => {
    mockList(5, []);
    const res = await request(app).get("/api/properties?limit=100");
    expect(res.status).toBe(200);
    expect(res.body.limit).toBe(100);
  });

  it("returns an empty page, not an error, when the offset is past the end", async () => {
    mockList(87, []);
    const res = await request(app).get("/api/properties?offset=1000");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 87, offset: 1000, results: [] });
  });

  describe("filters", () => {
    it.each([
      ["city", "city=Irvine", "LOWER(TRIM(L_City)) = LOWER(TRIM(?))", ["Irvine"]],
      ["zipcode", "zipcode=92618", "L_Zip = ?", ["92618"]],
      ["minPrice", "minPrice=300000", "L_SystemPrice >= ?", [300000]],
      ["maxPrice", "maxPrice=900000", "L_SystemPrice <= ?", [900000]],
      ["beds", "beds=3", "L_Keyword2 >= ?", [3]],
      ["baths", "baths=2.5", "LM_Dec_3 >= ?", [2.5]],
    ])("filters by %s", async (_name, query, fragment, values) => {
      mockList(1, [{ id: 1 }]);
      const res = await request(app).get(`/api/properties?${query}`);

      expect(res.status).toBe(200);
      // The count and the page must use the same WHERE clause and the same values
      expect(countCall()[0]).toContain(`WHERE ${fragment}`);
      expect(pageCall()[0]).toContain(`WHERE ${fragment}`);
      expect(countCall()[1]).toEqual(values);
      expect(pageCall()[1]).toEqual([...values, 20, 0]);
    });

    // Regression test for the "wrong count when filters combine" bug: each placeholder
    // must receive its own value, and the count query must not receive LIMIT/OFFSET.
    it("combines filters with AND and keeps values in placeholder order", async () => {
      mockList(3, []);
      await request(app).get(
        "/api/properties?city=Irvine&zipcode=92618&minPrice=300000&maxPrice=900000&beds=3&baths=2"
      );

      const expectedValues = ["Irvine", "92618", 300000, 900000, 3, 2];
      expect(countCall()[0]).toContain(
        "WHERE LOWER(TRIM(L_City)) = LOWER(TRIM(?)) AND L_Zip = ? AND L_SystemPrice >= ? " +
          "AND L_SystemPrice <= ? AND L_Keyword2 >= ? AND LM_Dec_3 >= ?"
      );
      expect(countCall()[1]).toEqual(expectedValues);
      expect(countCall()[1]).toHaveLength(6);
      expect(pageCall()[1]).toEqual([...expectedValues, 20, 0]);
    });

    it("trims whitespace around text filters", async () => {
      mockList(0, []);
      await request(app).get("/api/properties?city=%20Irvine%20&zipcode=%2092618%20");
      expect(countCall()[1]).toEqual(["Irvine", "92618"]);
    });
  });

  describe("sorting", () => {
    it("defaults to id order and keeps ORDER BY out of the count query", async () => {
      mockList(1, []);
      await request(app).get("/api/properties");
      expect(pageCall()[0]).toContain("ORDER BY id ASC");
      expect(countCall()[0]).not.toContain("ORDER BY");
    });

    it.each([
      ["price ascending", "sortBy=L_SystemPrice&sortOrder=asc", "L_SystemPrice ASC"],
      ["price descending", "sortBy=L_SystemPrice&sortOrder=desc", "L_SystemPrice DESC"],
      ["date listed", "sortBy=ListingContractDate&sortOrder=desc", "ListingContractDate DESC"],
      ["square footage (0 counts as missing)", "sortBy=LM_Int2_3&sortOrder=asc", "NULLIF(LM_Int2_3, 0) ASC"],
      ["beds", "sortBy=L_Keyword2&sortOrder=desc", "L_Keyword2 DESC"],
      ["an upper-case sortOrder", "sortBy=L_SystemPrice&sortOrder=DESC", "L_SystemPrice DESC"],
      ["ascending when sortOrder is omitted", "sortBy=L_SystemPrice", "L_SystemPrice ASC"],
    ])("sorts by %s", async (_name, query, fragment) => {
      mockList(1, []);
      const res = await request(app).get(`/api/properties?${query}`);
      expect(res.status).toBe(200);
      expect(pageCall()[0]).toContain(fragment);
      expect(pageCall()[0]).toContain("id"); // always has a tiebreaker so pages never repeat rows
    });
  });

  describe("invalid input", () => {
    it.each([
      ["minPrice=abc", "minPrice must be a whole number"],
      ["maxPrice=1.5", "maxPrice must be a whole number"],
      ["minPrice=500000&maxPrice=100000", "minPrice cannot be greater than maxPrice"],
      ["limit=0", "limit must be at least 1"],
      ["limit=200", "limit must be 100 or less"],
      ["limit=abc", "limit must be a whole number"],
      ["offset=-1", "offset must be a whole number"],
      ["beds=1.5", "beds must be a whole number"],
      ["baths=abc", "baths must be a non-negative number"],
      ["zipcode=926", "zipcode must be a 5-digit code"],
      ["zipcode=abcde", "zipcode must be a 5-digit code"],
      ["city=", "city cannot be empty"],
      ["city=a&city=b", "city must be a single value"],
      ["sortBy=ListPrice", "sortBy must be one of"],
      ["sortBy=id", "sortBy must be one of"],
      ["sortBy=l_systemprice", "sortBy must be one of"],
      ["sortBy=", "sortBy must be one of"],
      ["sortBy=L_SystemPrice;DROP%20TABLE%20rets_property", "sortBy must be one of"],
      ["sortBy=L_SystemPrice&sortBy=L_Keyword2", "sortBy must be a single value"],
      ["sortBy=L_SystemPrice&sortOrder=sideways", "sortOrder must be 'asc' or 'desc'"],
    ])("rejects ?%s with a 400 and never touches the database", async (query, message) => {
      const res = await request(app).get(`/api/properties?${query}`);
      expect(res.status).toBe(400);
      expect(res.body.error).toContain(message);
      expect(pool.query).not.toHaveBeenCalled();
    });
  });

  it("returns 500 without leaking details when the database fails, and keeps serving", async () => {
    const spy = silenceConsoleError();
    pool.query.mockRejectedValueOnce(new Error("connect ECONNREFUSED 127.0.0.1:3306"));

    const failed = await request(app).get("/api/properties");
    expect(failed.status).toBe(500);
    expect(failed.body).toEqual({ error: "Internal server error" });
    expect(JSON.stringify(failed.body)).not.toContain("ECONNREFUSED");

    mockList(1, [{ id: 1 }]);
    const next = await request(app).get("/api/properties");
    expect(next.status).toBe(200);
    spy.mockRestore();
  });
});

describe("GET /api/properties/:id", () => {
  it("returns the property", async () => {
    const row = { id: 5, L_ListingID: "1189612705", L_Address: "967 Calle Aragon" };
    pool.query.mockResolvedValueOnce([[row], []]);

    const res = await request(app).get("/api/properties/1189612705");
    expect(res.status).toBe(200);
    expect(res.body).toEqual(row);
    expect(pool.query.mock.calls[0][0]).toContain("WHERE L_ListingID = ?");
    expect(pool.query.mock.calls[0][1]).toEqual(["1189612705"]);
  });

  it("returns 404 with a helpful message for an unknown ID", async () => {
    pool.query.mockResolvedValueOnce([[], []]);
    const res = await request(app).get("/api/properties/9999999999");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "No property found with listing ID 9999999999" });
  });

  it.each([
    ["special characters", "abc%24%25"],
    ["a space", "has%20space"],
    ["markup", "%3Cscript%3E"],
    ["more than 50 characters", "a".repeat(51)],
  ])("rejects an ID with %s with a 400", async (_label, id) => {
    const res = await request(app).get(`/api/properties/${id}`);
    expect(res.status).toBe(400);
    expect(res.body.error).toContain("listing ID must be");
    expect(pool.query).not.toHaveBeenCalled();
  });

  it("accepts an ID of exactly 50 characters (and then finds nothing)", async () => {
    pool.query.mockResolvedValueOnce([[], []]);
    const res = await request(app).get(`/api/properties/${"a".repeat(50)}`);
    expect(res.status).toBe(404);
  });

  it("returns 500 when the database fails", async () => {
    const spy = silenceConsoleError();
    pool.query.mockRejectedValueOnce(new Error("boom"));
    const res = await request(app).get("/api/properties/1189612705");
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Internal server error" });
    spy.mockRestore();
  });
});

describe("GET /api/properties/:id/openhouses", () => {
  const propertyFound = [[{ L_ListingID: "1189612705" }], []];

  it("returns the open houses, ordered by date then start time", async () => {
    const rows = [{ id: 1, OpenHouseDate: "2027-01-16T06:00:00.000Z", OH_StartTime: "10:00:00" }];
    pool.query.mockResolvedValueOnce(propertyFound).mockResolvedValueOnce([rows, []]);

    const res = await request(app).get("/api/properties/1189612705/openhouses");
    expect(res.status).toBe(200);
    expect(res.body).toEqual(rows);

    // Proves the request reached the /openhouses route and not /:id (route order matters)
    expect(pool.query.mock.calls[0][0]).toContain("FROM rets_property");
    expect(pool.query.mock.calls[1][0]).toContain("FROM rets_openhouse");
    expect(pool.query.mock.calls[1][0]).toContain("ORDER BY OpenHouseDate, OH_StartTime");
    expect(pool.query.mock.calls[1][1]).toEqual(["1189612705"]);
  });

  it("returns an empty array, not an error, when there are no open houses", async () => {
    pool.query.mockResolvedValueOnce(propertyFound).mockResolvedValueOnce([[], []]);
    const res = await request(app).get("/api/properties/1189612705/openhouses");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("returns 404 for an unknown property without querying open houses", async () => {
    pool.query.mockResolvedValueOnce([[], []]);
    const res = await request(app).get("/api/properties/9999999999/openhouses");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "No property found with listing ID 9999999999" });
    expect(pool.query).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["special characters", "abc%24%25"],
    ["more than 50 characters", "a".repeat(51)],
  ])("rejects an ID with %s with a 400", async (_label, id) => {
    const res = await request(app).get(`/api/properties/${id}/openhouses`);
    expect(res.status).toBe(400);
    expect(pool.query).not.toHaveBeenCalled();
  });

  it("returns 500 when the open house query fails", async () => {
    const spy = silenceConsoleError();
    pool.query.mockResolvedValueOnce(propertyFound).mockRejectedValueOnce(new Error("boom"));
    const res = await request(app).get("/api/properties/1189612705/openhouses");
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Internal server error" });
    spy.mockRestore();
  });
});
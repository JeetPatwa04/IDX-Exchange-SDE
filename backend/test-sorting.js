// Run with the server and database up:  node test-sorting.js
const BASE = "http://localhost:5000/api/properties";

async function get(qs) {
  const res = await fetch(`${BASE}?${qs}`);
  return { status: res.status, body: await res.json() };
}

// Non-null values must be in order, and every missing value must come after every real value
function orderProblem(rows, field, dir) {
  let prev = null;
  let seenMissing = false;
  for (const row of rows) {
    const v = row[field];
    // For square footage, 0 means "no data", so it counts as missing (sorted last)
    const missing = v === null || v === undefined || (field === "LM_Int2_3" && v === 0);
    if (missing) {
      seenMissing = true;
      continue;
    }
    if (seenMissing) return `${field}: a real value appears after a missing one`;
    if (prev !== null && (dir === "asc" ? v < prev : v > prev)) {
      return `${field}: ${prev} then ${v} is out of order for ${dir}`;
    }
    prev = v;
  }
  return null;
}

let failures = 0;
function report(name, problem) {
  console.log(`${problem ? "FAIL" : "PASS"}  ${name}${problem ? "  -> " + problem : ""}`);
  if (problem) failures++;
}

async function main() {
  // 1. Every sortable column, both directions, checking the first and the last page
  for (const field of ["L_SystemPrice", "ListingContractDate", "LM_Int2_3", "L_Keyword2"]) {
    for (const dir of ["asc", "desc"]) {
      const first = await get(`sortBy=${field}&sortOrder=${dir}&limit=100`);
      if (first.status !== 200) {
        report(`sort ${field} ${dir}`, `status ${first.status}`);
        continue;
      }
      const offset = Math.max(0, first.body.total - 100);
      const last = await get(`sortBy=${field}&sortOrder=${dir}&limit=100&offset=${offset}`);
      report(
        `sort ${field} ${dir}`,
        orderProblem(first.body.results, field, dir) ||
          (last.status === 200 ? orderProblem(last.body.results, field, dir) : `last page status ${last.status}`)
      );
    }
  }

  // 2. No sort params still means id order
  const plain = await get("limit=100");
  const ids = plain.body.results.map((r) => r.id);
  report("default order is by id", ids.every((id, i) => i === 0 || id > ids[i - 1]) ? null : "ids out of order");

  // 3. Pages of tied values must not repeat or skip rows (beds has lots of ties)
  const seen = [];
  for (const offset of [0, 100, 200]) {
    const { body } = await get(`sortBy=L_Keyword2&sortOrder=asc&limit=100&offset=${offset}`);
    seen.push(...body.results.map((r) => r.id));
  }
  report("no row appears on two pages", new Set(seen).size === seen.length ? null : "duplicate row across pages");

  // 4. Sorting combines with filters and doesn't change the count
  const unsorted = await get("city=Irvine");
  const sorted = await get("city=Irvine&sortBy=L_SystemPrice&sortOrder=asc&limit=100");
  report(
    "sorting keeps the filtered total",
    unsorted.body.total === sorted.body.total ? null : `${unsorted.body.total} vs ${sorted.body.total}`
  );
  report("filtered + sorted rows are in order", orderProblem(sorted.body.results, "L_SystemPrice", "asc"));
  report(
    "filtered + sorted rows are all Irvine",
    sorted.body.results.every((r) => (r.L_City || "").trim().toLowerCase() === "irvine") ? null : "other city found"
  );

  // 5. Bad input is rejected with a 400
  const bad = [
    ["sortBy=ListPrice", "a RESO name"],
    ["sortBy=l_systemprice", "wrong letter case"],
    ["sortBy=id", "a real column that is not whitelisted"],
    ["sortBy=L_SystemPrice;DROP TABLE rets_property", "an injection attempt"],
    ["sortBy=", "an empty value"],
    ["sortBy=L_SystemPrice&sortOrder=sideways", "a bad sortOrder"],
    ["sortBy=L_SystemPrice&sortBy=L_Keyword2", "a repeated parameter"],
  ];
  for (const [qs, label] of bad) {
    const { status } = await get(qs);
    report(`400 for ${label}`, status === 400 ? null : `got ${status}`);
  }

  console.log(failures === 0 ? "\nAll sorting checks passed." : `\n${failures} check(s) failed.`);
  process.exitCode = failures === 0 ? 0 : 1;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
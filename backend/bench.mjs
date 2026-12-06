// Run with the server up:  node bench.mjs
const BASE = "http://localhost:5000/api/properties";
const RUNS = 30;

const cases = [
  ["city + price + beds", "city=Irvine&minPrice=300000&maxPrice=1500000&beds=3"],
  ["zip + price", "zipcode=92618&minPrice=300000&maxPrice=1500000"],
  ["price + beds", "minPrice=400000&maxPrice=900000&beds=3"],
  ["all filters", "city=Irvine&zipcode=92618&minPrice=300000&maxPrice=1500000&beds=3&baths=2"],
  ["sort price asc, no filters", "sortBy=L_SystemPrice&sortOrder=asc"],
  ["city + sort sqft desc", "city=Irvine&sortBy=LM_Int2_3&sortOrder=desc"],
];

async function timeOnce(qs) {
  const start = performance.now();
  const res = await fetch(`${BASE}?${qs}&limit=20`);
  await res.json();
  return { ms: performance.now() - start, status: res.status };
}

const percentile = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];

const rows = [];
for (const [name, qs] of cases) {
  await timeOnce(qs); // warm-up, not counted
  const times = [];
  let status = 200;
  for (let i = 0; i < RUNS; i++) {
    const r = await timeOnce(qs);
    times.push(r.ms);
    status = r.status;
  }
  times.sort((a, b) => a - b);
  rows.push({
    case: name,
    status,
    "median ms": percentile(times, 0.5).toFixed(1),
    "p95 ms": percentile(times, 0.95).toFixed(1),
  });
}
console.table(rows);
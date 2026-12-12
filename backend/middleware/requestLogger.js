// Request logger: method, URL, status, response time (ms), and size.
// Requests slower than SLOW_MS are flagged so they stand out in the terminal.
const SLOW_MS = 500;

module.exports = function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();
  res.on("finish", () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    const bytes = res.getHeader("content-length");
    const slow = ms >= SLOW_MS ? " SLOW" : "";
    console.log(
      `${new Date().toISOString()} ${req.method} ${req.originalUrl} ${res.statusCode} ` +
        `${ms.toFixed(1)}ms${bytes ? ` ${bytes}B` : ""}${slow}`
    );
  });
  next();
};
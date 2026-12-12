const mysql = require("mysql2/promise");

// A pool keeps up to `connectionLimit` connections open and hands them to requests as
// needed. Opening a new connection per request would pay a TCP + login handshake every
// time and could exhaust MySQL's connection limit under load.
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});

module.exports = pool;
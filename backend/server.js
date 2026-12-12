// dotenv must run before ./app is required: db.js reads process.env when it creates the pool.
require("dotenv").config();
const app = require("./app");

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
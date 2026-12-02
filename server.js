
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.disable("x-powered-by");

app.use(express.static(path.join(__dirname, "public")));

app.get("/health", (req, res) => {
  res.json({
    status: "online",
    app: "CHID TOOL",
    version: "1.0.0"
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("================================");
  console.log("       CHID TOOL ONLINE");
  console.log("================================");
  console.log(`Website: http://localhost:${PORT}`);
});

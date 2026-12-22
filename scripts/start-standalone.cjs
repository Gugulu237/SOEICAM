const { parseArgs } = require("node:util");

// Preserve the local preview port and accept the host's runtime settings.
const { values } = parseArgs({
  options: {
    port: { type: "string", short: "p" },
    hostname: { type: "string", short: "H" },
  },
});
process.env.PORT = values.port || process.env.PORT || "3010";
process.env.HOSTNAME = values.hostname || process.env.HOSTNAME || "0.0.0.0";
require("../.next/standalone/server.js");

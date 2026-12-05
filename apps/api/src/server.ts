import { createApp } from "./app";
import { readConfig } from "./config";
const config = readConfig(process.env);
createApp(config).listen(config.PORT, () =>
  console.log(`BriefReady listening at http://localhost:${config.PORT}`),
);

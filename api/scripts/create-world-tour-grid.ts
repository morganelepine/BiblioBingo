// Creates the "Tour du monde" thematic grid and its 24 country themes.
// Safe to run again: what already exists is left as it is.
//
//   npm run create-world-tour-grid -- --confirm-host=<host of DATABASE_URL>

import { createWorldTourGrid } from "./worldTourGrid/create.js";
import { runGridCreation } from "./yearlyGrid/run.js";

await runGridCreation(createWorldTourGrid);

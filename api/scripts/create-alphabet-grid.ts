// Creates the "De A à Z" thematic grid and its 26 letter themes.
// Safe to run again: what already exists is left as it is.
//
//   npm run create-alphabet-grid -- --confirm-host=<host of DATABASE_URL>

import { createAlphabetGrid } from "./alphabetGrid/create.js";
import { runGridCreation } from "./yearlyGrid/run.js";

await runGridCreation(createAlphabetGrid);

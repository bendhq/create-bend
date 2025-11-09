#!/usr/bin/env node
import('bendjs/dist/index.js').catch((err) => {
  console.error('[create-bend] Failed to launch bend CLI.');
  if (err && err.message) console.error(err.message);
  process.exit(1);
});

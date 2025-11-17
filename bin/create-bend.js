#!/usr/bin/env node
import { createRequire } from "module";
import path from "path";
import fs from "fs";
const require = createRequire(import.meta.url);

function tryRequire(id) {
  try {
    return require(id);
  } catch {
    return undefined;
  }
}

async function tryImport(spec) {
  try {
    return await import(spec);
  } catch {
    return undefined;
  }
}

function resolveLocalDevPaths() {
  const base = path.resolve(
    path.dirname(new URL(import.meta.url).pathname),
    "..",
    ".."
  );
  return [
    path.join(base, "dist", "cli", "index.cjs.js"),
    path.join(base, "dist", "cli", "index.esm.js"),
    path.join(base, "dist", "index.cjs.js"),
    path.join(base, "dist", "index.esm.js"),
  ];
}

async function loadBend() {
  let mod = tryRequire("bendjs");
  if (mod) return mod;
  mod = tryRequire("bendjs/run");
  if (mod) return mod;
  const localPaths = resolveLocalDevPaths();
  for (const p of localPaths) {
    try {
      if (!fs.existsSync(p)) continue;
      if (p.endsWith(".cjs.js") || p.endsWith(".cjs")) {
        const m = tryRequire(p);
        if (m) return m;
      } else {
        const m = await tryImport(`file://${p}`);
        if (m) return m;
      }
    } catch {}
  }
  const esmPkg = await tryImport("bendjs");
  if (esmPkg) return esmPkg;
  const distTry = await tryImport("bendjs/dist/index.js").catch(
    () => undefined
  );
  if (distTry) return distTry;
  return undefined;
}

(async function main() {
  try {
    const loaded = await loadBend();
    if (!loaded) {
      console.error("create-bend: unable to load bendjs");
      process.exit(1);
    }
    const run = loaded.run || loaded.default || loaded;
    if (typeof run !== "function") {
      console.error("create-bend: bendjs export is not callable");
      process.exit(1);
    }
    await Promise.resolve(run(process.argv)).catch((err) => {
      console.error("create-bend: error", err && err.stack ? err.stack : err);
      process.exit(1);
    });
  } catch (err) {
    console.error(
      "create-bend: unexpected error",
      err && err.stack ? err.stack : err
    );
    process.exit(1);
  }
})();

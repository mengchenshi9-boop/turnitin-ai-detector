#!/usr/bin/env node
// Writes the site's recipe stylesheet as a cached file, and
// lib/static-assets.json listing it by the hash of its exact text
// (lib/static-assets.ts reads it while the pages render).
//
// Why: PageRenderer inlined it, and Next serialized it a second and a third
// time into the page's React data (the page tree and the 404 boundary). Beat
// Maker's home page was 824 KB of HTML, most of it inlined sheets, re-sent
// with every page instead of fetched once (claude-seo audit, 2026-11-18).
//
// Runs as the site's prebuild and predev step. Fail-open per file: a module
// this script cannot import exactly (a syntax error, no recipeStyles export,
// a sheet with a relative url() that would resolve against the file's folder
// instead of the page) is left out of the list, and the page inlines it as
// before. Files are rewritten only when their bytes change, so a rebuild of
// the same tree touches nothing.
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import process from "node:process";

const execFileAsync = promisify(execFile);

export const STATIC_DIR = join("public", "__shipsite", "static");
export const STATIC_URL = "/__shipsite/static";
export const MANIFEST_PATH = join("lib", "static-assets.json");

/** Two FNV-1a passes over the UTF-16 code units; must equal staticAssetHash in lib/static-assets.ts. */
export function shipsiteAssetHash(text) {
  let a = 0x811c9dc5;
  let b = 0x9747b28c;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    a = Math.imul(a ^ code, 0x01000193) >>> 0;
    b = Math.imul(b ^ code, 0x5bd1e995) >>> 0;
  }
  return `${a.toString(16).padStart(8, "0")}${b.toString(16).padStart(8, "0")}`;
}

/** True when a sheet has a url() that would resolve against its file's folder instead of the page. */
export function hasRelativeCssUrl(css) {
  const withoutDataUris = String(css ?? "")
    .replace(/url\(\s*(["'])data:[\s\S]*?\1\s*\)/gi, "")
    .replace(/url\(\s*data:[^)]*\)/gi, "");
  return /url\(\s*["']?(?![\s"')]|\/|#|%23|data:|https?:|about:|blob:)/i.test(withoutDataUris);
}

async function readText(path) {
  try {
    return await readFile(path, "utf8");
  } catch {
    return null;
  }
}

/** The exact exported value of `recipeStyles`, read from the module itself.
 * Re-parsing the source text is not safe: the sheet is declared as a
 * multi-line concatenation of quoted strings, and a literal-by-literal read
 * took only the first segment (5.6 KB of a 14 KB sheet), so the manifest
 * hashed CSS no page ever rendered and every page kept inlining. */
async function recipeStylesFromModule(root) {
  const moduleHref = pathToFileURL(join(resolve(root), "components", "native", "recipe-styles.ts")).href;
  const { stdout } = await execFileAsync(
    process.execPath,
    [
      "--experimental-strip-types",
      "--no-warnings",
      "--input-type=module",
      "--eval",
      `import { recipeStyles } from ${JSON.stringify(moduleHref)};\nprocess.stdout.write(recipeStyles);\n`,
    ],
    { cwd: root, maxBuffer: 16 * 1024 * 1024 },
  );
  return stdout;
}

/** The texts to serve as files: [name, extension, text]. */
export async function collectStaticAssets(root = ".") {
  const assets = [];
  try {
    const recipeStyles = await recipeStylesFromModule(root);
    if (recipeStyles && !hasRelativeCssUrl(recipeStyles)) assets.push(["recipe", "css", recipeStyles]);
  } catch (error) {
    // Fail-open: the page inlines what has no file.
    console.warn(`emit-static-assets: recipe module not importable (${error?.message ?? error})`);
  }
  return assets;
}

export async function emitStaticAssets(root = ".") {
  const dir = join(root, STATIC_DIR);
  const manifest = {};
  const keep = new Set();
  for (const [name, extension, text] of await collectStaticAssets(root)) {
    const hash = shipsiteAssetHash(text);
    const file = `${name}.${hash}.${extension}`;
    keep.add(file);
    manifest[hash] = `${STATIC_URL}/${file}`;
    await mkdir(dir, { recursive: true });
    if ((await readText(join(dir, file))) !== text) await writeFile(join(dir, file), text);
  }
  // Files of an earlier build of this tree are never linked again.
  try {
    for (const entry of await readdir(dir)) {
      if (!keep.has(entry)) await rm(join(dir, entry), { force: true, recursive: true });
    }
  } catch {
    // No folder yet: nothing to prune.
  }
  const body = `${JSON.stringify(Object.fromEntries(Object.entries(manifest).sort(([left], [right]) => left.localeCompare(right, "en"))), null, 2)}\n`;
  if ((await readText(join(root, MANIFEST_PATH))) !== body) {
    await mkdir(join(root, "lib"), { recursive: true });
    await writeFile(join(root, MANIFEST_PATH), body);
  }
  return manifest;
}

if (process.argv[1] && /emit-static-assets\.mjs$/.test(process.argv[1])) {
  try {
    const manifest = await emitStaticAssets(process.argv[2] ?? ".");
    const files = Object.values(manifest);
    console.log(`emit-static-assets: ${files.length} cached file${files.length === 1 ? "" : "s"}${files.length ? ` (${files.join(", ")})` : ""}`);
  } catch (error) {
    // Never block a build: the pages inline what has no file.
    console.warn(`emit-static-assets: skipped (${error?.message ?? error})`);
  }
}

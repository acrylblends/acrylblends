#!/usr/bin/env bun
// validate: check every blends/<id>.yaml this repository holds. Run by .github/workflows/validate.yml on each pull request and push.
//
// Environment:
//   BLENDS_CORE  path to runtime/blends-core/src of acryldev/acryl at the site's pinned commit (default .acryl/runtime/blends-core/src)
//   SITE         path to a checkout of acrylblends/acrylblends.github.io (default .site): the taxonomy in src/lib/content.ts,
//                official-owners.json, blocklist.json and registry/index.json
//   GITHUB_TOKEN optional: the GitHub API calls are anonymous without it (60 an hour)
// Usage: bun scripts/validate.ts [blends folder] [--sources <file>]
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { checkListing, type Blocklist, type GitHubReader, type Official, type TaxonomyCategory } from "./listing.ts";

const argv = process.argv.slice(2);
const sourcesAt = argv.indexOf("--sources");
const sourcesFile = sourcesAt >= 0 ? argv[sourcesAt + 1] : undefined;
const folderArg = argv.find((arg, i) => i !== sourcesAt && i !== sourcesAt + 1) ?? "blends";
const folder = resolve(folderArg);
const core = resolve(process.env.BLENDS_CORE ?? ".acryl/runtime/blends-core/src");
const site = resolve(process.env.SITE ?? ".site");

const { buildRegistryIndex } = (await import(pathToFileURL(join(core, "registry.ts")).href)) as {
  buildRegistryIndex(sources: { path: string; manifestText: string }[]): {
    index: { entries: Record<string, unknown>[] };
    problems: { path: string; message: string }[];
  };
};
const { categories } = (await import(pathToFileURL(join(site, "src/lib/content.ts")).href)) as { categories: TaxonomyCategory[] };
const official = JSON.parse(readFileSync(join(site, "official-owners.json"), "utf8")) as Official;
const blocklist = JSON.parse(readFileSync(join(site, "blocklist.json"), "utf8")) as Blocklist;
const listed = new Set((JSON.parse(readFileSync(join(site, "registry/index.json"), "utf8")) as { entries: { id: string }[] }).entries.map(entry => entry.id));

const headers: Record<string, string> = {
  Accept: "application/vnd.github+json",
  "User-Agent": "acrylblends-registry-validate (+https://github.com/acrylblends/acrylblends)",
  ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
};
async function get(url: string, json = true): Promise<unknown> {
  const response = await fetch(url, { headers: json ? headers : { "User-Agent": headers["User-Agent"] as string }, signal: AbortSignal.timeout(20_000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return json ? response.json() : response.text();
}
const read: GitHubReader = { json: url => get(url), text: url => get(url, false) as Promise<string | null> };

let names: string[];
try {
  names = readdirSync(folder).sort();
} catch (cause) {
  console.error(`cannot read ${folderArg}: ${cause instanceof Error ? cause.message : String(cause)}`);
  process.exit(1);
}

const problems: string[] = [];
const sources: string[] = [];
// Files starting with _ (blends/_example.yaml) and blends/README.md are documentation, not listings.
for (const name of names) {
  if (name === "README.md" || name.startsWith("_")) continue;
  if (!name.endsWith(".yaml") || !statSync(join(folder, name)).isFile()) {
    problems.push(`${name}: blends/ holds only <id>.yaml files, _example.yaml and README.md`);
    continue;
  }
  const id = name.slice(0, -".yaml".length);
  const text = readFileSync(join(folder, name), "utf8");
  try {
    const checked = await checkListing(id, text, { read, buildRegistryIndex, taxonomy: categories, official, blocklist, listed });
    if ("reason" in checked) problems.push(`${name}: ${checked.reason}`);
    else {
      sources.push(checked.source);
      console.log(`ok ${name} (${checked.source})`);
    }
  } catch (cause) {
    problems.push(`${name}: ${cause instanceof Error ? cause.message : String(cause)}`);
  }
}
for (const problem of problems) console.log(`refused ${problem}`);
if (sourcesFile !== undefined) writeFileSync(sourcesFile, sources.length === 0 ? "" : `${sources.join("\n")}\n`);
if (problems.length > 0) {
  console.log(`${problems.length} problem${problems.length === 1 ? "" : "s"}; ${sources.length} valid listing${sources.length === 1 ? "" : "s"}`);
  process.exit(1);
}
console.log(`${sources.length} listing${sources.length === 1 ? "" : "s"} valid`);

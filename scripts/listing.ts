// One listing file, blends/<id>.yaml, checked against the Blend's own repository. The same rules as the site's sync (acrylblends.github.io,
// scripts/sync-blends.ts): schema, the repository and ref exist, blend.yaml validates with @acryl/blends-core and names a public licence,
// acryl.template.json and package.json are a startable app, and the category is one of the taxonomy's.
import { parse } from "yaml";

export interface Listing {
  readonly repository: string;
  readonly ref: string;
  readonly category: string;
  readonly subcategory?: string;
}

export interface TaxonomyCategory {
  readonly name: string;
  readonly slug: string;
  readonly subs: readonly { readonly name: string; readonly slug: string }[];
}

export interface Placement {
  readonly category: string;
  readonly subcategory?: string;
}

export interface Official {
  readonly owners: readonly { readonly login: string; readonly id: number }[];
  readonly reservedIdPrefixes: readonly string[];
}

export interface Blocklist {
  readonly owners: readonly string[];
  readonly repositories: readonly string[];
}

const FIELDS = ["repository", "ref", "category", "subcategory"];
const REPOSITORY = /^[A-Za-z0-9][A-Za-z0-9_.-]*\/[A-Za-z0-9][A-Za-z0-9_.-]*$/u;
const COMMIT = /^[0-9a-f]{40}$/u;

/** Parse and schema-check one blends/<id>.yaml; `{ listing }` or the reason it cannot be read. */
export function parseListing(text: string): { listing: Listing } | { reason: string } {
  let doc: unknown;
  try {
    doc = parse(text);
  } catch {
    return { reason: "is not valid YAML" };
  }
  if (typeof doc !== "object" || doc === null || Array.isArray(doc)) return { reason: "must be a YAML mapping with repository, ref and category" };
  const record = doc as Record<string, unknown>;
  const extra = Object.keys(record).filter(key => !FIELDS.includes(key));
  if (extra.length > 0) return { reason: `has unknown field${extra.length > 1 ? "s" : ""} ${extra.join(", ")}: only repository, ref, category and subcategory are read` };
  const { repository, ref, category, subcategory } = record;
  if (typeof repository !== "string" || !REPOSITORY.test(repository)) return { reason: "needs repository as owner/repo" };
  if (typeof ref !== "string" || ref.trim() === "" || /\s/u.test(ref)) return { reason: "needs ref as a tag or a full commit sha" };
  if (typeof category !== "string" || category.trim() === "") return { reason: "needs a category" };
  if (subcategory !== undefined && (typeof subcategory !== "string" || subcategory.trim() === "")) return { reason: "subcategory must be a category or subcategory name or address" };
  return { listing: { repository, ref, category, ...(subcategory === undefined ? {} : { subcategory }) } };
}

/** The taxonomy placement a listing names, category and optional subcategory by address or name. A string is why it cannot be placed. */
export function listingPlacement(listing: Pick<Listing, "category" | "subcategory">, taxonomy: readonly TaxonomyCategory[]): Placement | string {
  const wanted = listing.category.trim().toLowerCase();
  const found = taxonomy.find(c => c.slug === wanted || c.name.toLowerCase() === wanted);
  if (found === undefined) return `its category ${listing.category} is not one of the categories on acrylblends.github.io/blends (use the last part of a category's address, such as gaming)`;
  if (listing.subcategory === undefined) return { category: found.name };
  const subWanted = listing.subcategory.trim().toLowerCase();
  const sub = found.subs.find(s => s.slug === subWanted || s.name.toLowerCase() === subWanted);
  if (sub === undefined) return `its subcategory ${listing.subcategory} is not a subcategory of ${found.name}`;
  return { category: found.name, subcategory: sub.name };
}

export interface GitHubReader {
  json(url: string): Promise<unknown>;
  text(url: string): Promise<string | null>;
}

export interface ListingCheck {
  readonly read: GitHubReader;
  readonly buildRegistryIndex: (sources: { path: string; manifestText: string }[]) => {
    index: { entries: Record<string, unknown>[] };
    problems: { path: string; message: string }[];
  };
  readonly taxonomy: readonly TaxonomyCategory[];
  readonly official: Official;
  readonly blocklist: Blocklist;
  /** The ids already in the site's registry/blends/ (registry/index.json): an official entry wins over a listing with the same id. */
  readonly listed: ReadonlySet<string>;
}

interface Repository { full_name: string; html_url: string; private?: boolean; archived?: boolean; owner: { login: string; id: number } }

const originOf = (ownerId: number | undefined, official: Official): "official" | "community" =>
  official.owners.some(owner => owner.id === ownerId) ? "official" : "community";

function reservedIdReason(id: string, official: Official): string | undefined {
  const prefix = official.reservedIdPrefixes.find(reserved => id.toLowerCase().startsWith(reserved));
  return prefix === undefined ? undefined : `its id ${id} starts with ${prefix}, which only official repositories may use`;
}

function blockedReason(fullName: string, blocklist: Blocklist): string | undefined {
  const lower = fullName.toLowerCase();
  const owner = lower.split("/")[0];
  if (blocklist.owners.some(blocked => blocked.toLowerCase() === owner)) return `its owner ${owner} is on the blocklist`;
  if (blocklist.repositories.some(blocked => blocked.toLowerCase() === lower)) return "it is on the blocklist";
  return undefined;
}

/** Why ref is not a tag or a full commit sha in the repository; undefined when it is. */
async function refProblem(read: GitHubReader, name: string, ref: string): Promise<string | undefined> {
  if (COMMIT.test(ref)) {
    const commit = await read.json(`https://api.github.com/repos/${name}/commits/${ref}`);
    return commit === null ? `no commit ${ref} in ${name}` : undefined;
  }
  const refs = (await read.json(`https://api.github.com/repos/${name}/git/matching-refs/tags/${encodeURIComponent(ref)}`)) as { ref?: string }[] | null;
  const found = Array.isArray(refs) && refs.some(item => item.ref === `refs/tags/${ref}`);
  return found ? undefined : `no tag "${ref}" in ${name}: ref must be a tag or a full 40-character commit sha (a branch is not accepted)`;
}

/** The reason one blends/<id>.yaml cannot be listed, or undefined with the ref and source it resolves to when it can. */
export async function checkListing(fileId: string, text: string, deps: ListingCheck): Promise<{ source: string } | { reason: string }> {
  const parsed = parseListing(text);
  if ("reason" in parsed) return parsed;
  const { listing } = parsed;
  const blocked = blockedReason(listing.repository, deps.blocklist);
  if (blocked !== undefined) return { reason: blocked };
  let repository: Repository | null;
  try {
    repository = (await deps.read.json(`https://api.github.com/repos/${listing.repository}`)) as Repository | null;
  } catch (cause) {
    return { reason: cause instanceof Error ? cause.message : String(cause) };
  }
  if (repository === null) return { reason: `repository ${listing.repository} does not exist or is not public` };
  if (repository.private === true) return { reason: `repository ${repository.full_name} is private` };
  if (repository.archived === true) return { reason: `repository ${repository.full_name} is archived` };
  const name = repository.full_name;
  const origin = originOf(repository.owner.id, deps.official);
  const ref = await refProblem(deps.read, name, listing.ref);
  if (ref !== undefined) return { reason: ref };
  const rawAt = (file: string) => deps.read.text(`https://raw.githubusercontent.com/${name}/${encodeURIComponent(listing.ref)}/${file}`);
  const manifestText = await rawAt("blend.yaml");
  if (manifestText === null) return { reason: `no blend.yaml at ${name}#${listing.ref}` };
  let metadata: Record<string, unknown> = {};
  try {
    metadata = ((parse(manifestText) as { metadata?: Record<string, unknown> } | null)?.metadata) ?? {};
  } catch {
    metadata = {};
  }
  if (typeof metadata.id === "string" && metadata.id !== fileId) return { reason: `blend.yaml names id "${metadata.id}", but this file is blends/${fileId}.yaml` };
  const { index, problems } = deps.buildRegistryIndex([{ path: `blends/${fileId}`, manifestText }]);
  const entry = index.entries[0];
  if (problems.length > 0 || entry === undefined) return { reason: `blend.yaml at ${listing.ref}: ${problems.map(p => p.message).join("; ")}` };
  if (metadata.visibility !== "public") return { reason: "its blend.yaml is not visibility: public" };
  if (typeof metadata.description !== "string") return { reason: "its blend.yaml has no metadata.description" };
  const reserved = origin === "community" ? reservedIdReason(fileId, deps.official) : undefined;
  if (reserved !== undefined) return { reason: reserved };
  if (deps.listed.has(fileId)) return { reason: `${fileId} is already an official entry in registry/blends` };
  const template = await rawAt("acryl.template.json");
  if (template === null) return { reason: `no acryl.template.json at ${listing.ref}, so create-blends cannot start from it` };
  const pkg = await rawAt("package.json");
  const appProblems = [...templateProblems(template), ...(pkg === null ? ["has no package.json"] : packageProblems(pkg))];
  if (appProblems.length > 0) return { reason: appProblems.join("; ") };
  const placement = listingPlacement(listing, deps.taxonomy);
  if (typeof placement === "string") return { reason: placement };
  return { source: `github:${name}#${listing.ref}` };
}

const TEMPLATE_NAME = "acryl.template.json";
const LIFECYCLE = ["preinstall", "install", "postinstall", "prepublish", "preprepare", "prepare", "postprepare"];

function templateProblems(text: string): string[] {
  try {
    const manifest = JSON.parse(text) as Record<string, unknown>;
    const problems: string[] = [];
    if (typeof manifest.name !== "string" || manifest.name.trim() === "") problems.push(`${TEMPLATE_NAME} needs a "name"`);
    if (typeof manifest.description !== "string") problems.push(`${TEMPLATE_NAME} needs a "description"`);
    const plugins = manifest.plugins ?? [];
    if (!Array.isArray(plugins) || plugins.some(p => typeof p !== "string" || !/^[a-z][a-z0-9-]*$/.test(p))) problems.push(`"plugins" in ${TEMPLATE_NAME} is a list of plugin names`);
    return problems;
  } catch {
    return [`${TEMPLATE_NAME} is not valid JSON`];
  }
}

function packageProblems(text: string): string[] {
  try {
    const pkg = JSON.parse(text) as { scripts?: Record<string, string> };
    return LIFECYCLE.filter(script => typeof pkg.scripts?.[script] === "string").map(script => `package.json defines the install script "${script}"; a registry entry may not`);
  } catch {
    return ["package.json is not valid JSON"];
  }
}

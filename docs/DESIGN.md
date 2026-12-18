# Listing a Blend in the registry: design

This note records how the Blends registry works today and proposes how a pull
request in this repository reaches the catalog. It was written before any code.

## How the registry works today

The registry is built in `acrylblends/acrylblends.github.io` (the Blends site).

- `registry/blends/<id>/` holds the reviewed entries: the whole app (`blend.yaml`,
  `acryl.template.json`, `package.json`, `src/`, `plugins/`, ...).
  `scripts/registry-index.ts` validates each one with `@acryl/blends-core` (the
  format library of `acryldev/acryl`, checked out at a pinned commit) and the app
  checks in `scripts/lib/entry-checks.ts`, then writes `registry/index.json`
  (67 entries today, all `origin: official`). `scripts/sync-products.ts`
  regenerates `acryl.ade` and `acryl.control-center` from the `ade-v*` and
  `control-center-v*` tags of `acryldev/acryl`.
- `scripts/sync-blends.ts` runs on every deploy of the site's GitHub Pages
  workflow (`.github/workflows/deploy.yml`: on push, by hand, and every hour at
  `cron: '41 * * * *'`, which stays). It searches GitHub for public, non-archived
  repositories with the topic `acrylblends-blend`, plus every public repository
  of the `acrylblends` organization; reads each at its latest release (else its
  newest tag; an official owner's repository with neither is read at its default
  branch's head); validates it with the same checks as a registry entry; and
  writes `registry/discovered.json` (6 entries today: 3 official, 3 community).
- `scripts/build-catalog.ts` merges `registry/index.json` (first, and it wins on
  an id) with `registry/discovered.json`, adds each Blend's place in the
  taxonomy from `src/lib/placement-map.ts` or from the entry's own `placement`,
  and writes `registry/catalog.json`. The Blends site reads it at build time and
  acryl.dev fetches it live, so both sites show one list. `vite.config.ts` also
  writes `dist/registry/placement.json` and `dist/categories.json` from it.

### What a community Blend needs today to be discovered without a pull request

- a public, non-archived GitHub repository;
- the repository topic `acrylblends-blend`. This is the marker the scheduled scan
  searches for: GitHub repository search reads names, descriptions and topics,
  not file contents, so a package.json keyword alone cannot trigger discovery;
- its own latest release or a tag (a fork without one is skipped; a branch head
  is not accepted for a community Blend);
- at that release or tag: `blend.yaml` that passes `@acryl/blends-core`
  validation and names `metadata.visibility: public`, `metadata.license`,
  `metadata.description`, a `metadata.id` that does not start with a reserved
  prefix, and optionally `metadata.category`;
- a valid `acryl.template.json` (`name`, `description`, optional `plugins`) and a
  `package.json` without install lifecycle scripts (`preinstall`, `install`,
  `postinstall`, `prepare`, ...);
- a taxonomy placement: from the `package.json` keywords
  `acrylblends-category-<slug>` and `acrylblends-subcategory-<slug>` (the
  keywords ACRYL's Share writes together with `acrylblends-blend` and the
  repository topic), else from `blend.yaml` `metadata.category` (category
  address or name) with an optional repository topic matching one of that
  category's subcategory addresses;
- not on `blocklist.json`. A community id may not start with `acryl.`,
  `acrylblends.`, `acryldev.` or `cordisplugins.`.

A repository that passes appears on https://acrylblends.github.io/blends within
the hour (the next run at minute 41 of an hour), labelled **Community**: made
and maintained by @owner, not by ACRYL, listed automatically from its public
repository, and not reviewed.

### Official and community

- **Official**: the repository owner's numeric GitHub id is in
  `official-owners.json` (`acrylblends`, `acryldev`, `cordisplugins`). Decided by
  the owner id, never by a login or by anything the author writes. Official
  entries live in `registry/blends/` and win over a discovered entry with the
  same id.
- **Community**: everything else. Today this means automatic discovery only,
  which is not reviewed.

## Proposed: a pull request in acrylblends/acrylblends

This repository becomes the public place where anyone lists a Blend by pull
request, like a formula repository. It holds one small file per Blend,
`blends/<id>.yaml`, pointing at the Blend's own repository and version, with
its taxonomy placement. It does not copy the Blend's code and it is not a
second registry: the catalog stays the one list built by the site.

### The listing file: `blends/<id>.yaml`

```yaml
# <id> is the Blend's metadata.id in its own blend.yaml.
repository: owner/repo     # public GitHub repository that holds the Blend
ref: v0.1.0                # a tag, or a full 40-character commit sha
category: Application      # a taxonomy category, by name or address slug
subcategory: Productivity  # optional; a subcategory of that category
```

Nothing else is stored here. Name, version, licence, kind, description and
runtime come from the Blend's own `blend.yaml` at `ref`, read when the listing
is validated.

### Pull request CI (this repository)

`.github/workflows/validate.yml` runs `scripts/validate.ts` on every pull request
and push to main. For every `blends/<id>.yaml` it checks:

1. schema: a YAML object with only `repository`, `ref`, `category` and optional
   `subcategory`, all non-empty strings, `repository` as `owner/repo`;
2. the repository exists, is public and not archived, and is not on the site's
   `blocklist.json`;
3. `ref` exists as a tag or as a full 40-character commit sha (branches are
   refused, so a listing cannot change under the same ref);
4. the Blend's manifest at `ref`: `blend.yaml` passes `@acryl/blends-core`
   validation (the same pinned commit as the site), `metadata.id` equals the
   file's `<id>`, `metadata.visibility` is `public`, `metadata.license` is
   present, `metadata.description` is a string, a community id does not use a
   reserved prefix, and the id is not already an official entry in
   `registry/blends/`;
5. the Blend is a startable app: `acryl.template.json` is valid and
   `package.json` has no install lifecycle scripts (the same checks as
   `scripts/lib/entry-checks.ts`);
6. `category` and `subcategory` resolve in the taxonomy, read from the site's
   `src/lib/content.ts`;
7. `npm create @acryldev/blends` makes an app from `github:owner/repo#<ref>`
   (the `--from` source of the listing).

The workflow checks out `acryldev/acryl` at the site's pinned commit
(`runtime/blends-core`) and `acrylblends/acrylblends.github.io` at main (taxonomy,
`official-owners.json`, `blocklist.json`, `registry/index.json`). The site
validates listings again on every sync, so a listing whose repository, tag or
manifest later breaks is left out with its reason in the log instead of
breaking the site.

### How a merged pull request reaches the catalog

`scripts/sync-blends.ts` in `acrylblends/acrylblends.github.io` reads
`blends/*.yaml` from `acrylblends/acrylblends` main through the GitHub API in
the same hourly and per-deploy run that discovers repositories, validates each
file with the same rules as the pull request CI, and adds the entries to
`registry/discovered.json` with:

- `origin`: `community`, or `official` when the repository owner's numeric id is
  in `official-owners.json`;
- `publisher`, `repository`, `ref` and `source: github:owner/repo#<ref>` as for a
  discovered Blend;
- `placement`: from the listing file (`category`, `subcategory`);
- `listing: "pull-request"`, which the Blends site uses to say the listing was
  reviewed in this repository (the code is still not audited and the badge stays
  Community).

`registry/build-catalog.ts` needs no new input: the entry lands in the same
`registry/discovered.json` and `registry/catalog.json`, with the same
screenshot (`docs/screenshot.png` at `ref`), page and start command. Precedence
for one id: an official entry in `registry/blends/` wins, then a pull-request
listing, then automatic discovery (a repository with the same id is skipped).

### Automatic listing from npm

GitHub repository search reads names, descriptions and topics, not package.json,
but npm's registry search reads package.json keywords. So the same sync run
also queries `https://registry.npmjs.org/-/v1/search?text=keywords:acrylblends-blend`
(all pages, 250 per request). Each hit's `package.links.repository` is resolved
to its GitHub `owner/repo` (https, git+https, ssh, `github:owner/repo` forms),
the repository is read through the GitHub API, and it runs through the exact
same validation as a topic hit: latest release or newest tag, `blend.yaml`,
`acryl.template.json`, `package.json`, and placement from the repo's
`acrylblends-category-<slug>` / `acrylblends-subcategory-<slug>` keywords or
`blend.yaml` metadata. A package whose repository link names another host or
none is skipped with its reason; a repository already found by topic or in the
organization is not validated twice. The hit needs no topic, so a Blend
published to npm with the keyword appears as community within the hour.

No new file, no second index, no change to `sync-products.ts` or the
`41 * * * *` schedule. Official entries keep their home in
`registry/blends/<id>/` of the site repository.

### Site links and documentation

- The Blends site's Publish buttons (`/blends` and category pages) and the
  "Publish to acrylblends" docs page (`src/lib/doc-content.ts`) link to this
  repository and its CONTRIBUTING.md, and the docs page explains both ways: a
  pull request here, or automatic discovery by the topic and package.json
  keywords.
- acryl.dev/blends' "Publish here" button links to this repository.
- `registry/README.md` of the site repository points community listing here and
  keeps the official folder format.

### This repository

- Old framework content is removed from main in one commit: the README points to
  `acryldev/acryl/tree/main/framework` and the `framework-final` tag, and the
  LICENSE stays. History is not rewritten.
- New files: `README.md` (what a Blend is, the three ways to list one: pull
  request here, repository topic and npm keyword, official and community, how
  long until each appears), `CONTRIBUTING.md` (the pull request steps, CI
  checks, review rules: open-source licence, starts with
  `npm create @acryldev/blends`, a screenshot, a category from the taxonomy, no
  secrets), the add-a-Blend (also the default) and update-a-Blend pull request
  templates, structured issue forms to suggest a new Blend (label
  `blend-request`) and report a problem with a listed Blend, `.github/workflows/validate.yml`,
  `scripts/validate.ts`, `scripts/listing.ts` with its test, `package.json`
  (the `yaml` parser), `blends/README.md` and `blends/_example.yaml` (files
  starting with `_` are ignored by the checks and the sync).

## Proof plan

1. A small public test Blend repository in the `inboxxobni` test organization
   (no `acrylblends-blend` topic, so automatic discovery does not list it).
2. A test pull request from a branch adding `blends/<id>.yaml` against the
   feature branch: CI passes.
3. A broken entry (wrong category, missing licence, unknown ref): CI fails and
   names the reason.
4. The listing merged on a branch: a branch build of the site runs the sync
   against that branch and `registry/catalog.json` lists the Blend with
   `listing: "pull-request"`, without deploying production.
5. The test entry is removed afterwards.

Tests: the site repository covers the listing file parser, its taxonomy
placement and the full listing check against a fake GitHub reader, the catalog
entry it makes, and the npm search parsing against a recorded npm search
response (`scripts/lib/fixtures/npm-search-acrylblends-blend.json`); this
repository covers its own listing parser and placement.

# Contributing to the ACRYL BLENDS REGISTRY

Thank you for adding a Blend to the ACRYL BLENDS REGISTRY. Every listing is one
file, `blends/<id>.yaml`, added by pull request.

## Before you open a pull request

Your Blend needs:

- a public GitHub repository with a release or tag;
- at that ref, a `blend.yaml` with `metadata.id`, `name`, `version`, a
  `license` that is an open-source SPDX id, `visibility: public`, a
  `description`, and optionally `category`;
- an `acryl.template.json` (`name`, `description`, optional `plugins`) and a
  `package.json` without install lifecycle scripts (`preinstall`, `install`,
  `postinstall`, `prepare`, ...);
- `docs/screenshot.png`, and `docs/screenshots.json` when the Blend has several
  screens;
- no secrets.

## Steps

1. Fork this repository and create a branch.
2. Copy `blends/_example.yaml` to `blends/<id>.yaml`, where `<id>` is
   `metadata.id` in your Blend's `blend.yaml`, and edit:

   ```yaml
   repository: owner/repo     # the public GitHub repository that holds the Blend
   ref: v0.1.0                # a tag, or a full 40-character commit sha; a branch is refused
   category: Application      # a taxonomy category, by name or address slug
   subcategory: Productivity  # optional; a subcategory of that category
   ```

   The category and subcategory are on https://acrylblends.github.io/blends.
   Files starting with `_` are examples and are ignored.
3. Open a pull request. The add-a-Blend template asks for one line on what the
   Blend does, its repository and tag, category, licence and screenshot link.

One Blend per pull request: change only `blends/<id>.yaml`. To change a listed
Blend, use the update-a-Blend template.

## What CI checks

The "ACRYL BLENDS REGISTRY - validate listings" check runs `scripts/validate.ts`
on every pull request and push:

- the listing schema: only `repository`, `ref`, `category` and optional
  `subcategory`, all non-empty strings, `repository` as `owner/repo`;
- the repository exists, is public and not archived, and is not on the site's
  `blocklist.json`;
- `ref` is a tag or a full 40-character commit sha in the repository (a branch
  is refused);
- the Blend's `blend.yaml` at `ref` passes the format validation, names the same
  id as the file, `visibility: public`, a licence and a description, and does
  not use a reserved id prefix or repeat an official entry;
- `acryl.template.json` is valid and `package.json` has no install lifecycle
  scripts;
- the category and subcategory exist in the taxonomy;
- `npm create @acryldev/blends` makes an app from
  `github:owner/repo#<ref>`.

## Review rules

A maintainer checks that:

- the Blend is open source under the licence named in its `blend.yaml`;
- it runs with `npm create @acryldev/blends my-app -- --from github:owner/repo#<ref>`;
- it has a screenshot at `docs/screenshot.png`;
- its category (and subcategory) is one of the taxonomy's;
- it contains no secrets;
- the pull request changes only `blends/<id>.yaml`.

## After merge

The Blends site syncs every deploy and every hour at minute 41 (UTC). The next
run lists the Blend on https://acrylblends.github.io/blends as Community, marked
as a reviewed listing: the listing was reviewed, the code was not audited.

To update the tag or category, open a pull request with the update-a-Blend
template. To remove a listing, open a pull request that deletes the file. To
report a listing you do not own, use the "Problem with a listed Blend" form.

## Automatic listing, without a pull request

A Blend in its own public GitHub repository is listed within the hour without a
pull request when it has the topic `acrylblends-blend` (and the `package.json`
keywords ACRYL's Share writes), or when it is published to npm with the keyword
`acrylblends-blend` and a GitHub `repository` field. See
[README.md](README.md#three-ways-to-list-a-blend) for both routes.

## Running the checks locally

```bash
bun install --frozen-lockfile
bun test scripts
```

The full validation needs a checkout of `runtime/blends-core/src` from
acryldev/acryl at the commit pinned in `.github/workflows/validate.yml`, and of
acrylblends/acrylblends.github.io:

```bash
BLENDS_CORE=.acryl/runtime/blends-core/src SITE=.site GITHUB_TOKEN="$(gh auth token)" bun scripts/validate.ts blends
```

# ACRYL BLENDS REGISTRY

The ACRYL BLENDS REGISTRY is the public list of ACRYL Blends: the starting
points people publish for building apps with Cordis plugins, shown on
https://acrylblends.github.io/blends and read live by https://acryl.dev/blends.

This repository is where anyone adds a Blend to the registry by pull request:
one small file per Blend, `blends/<id>.yaml`, like a formula repository. It
holds the listings only. The Blend's own code, `blend.yaml`, `acryl.template.json`
and `package.json` stay in its author's repository.

[![Suggest a Blend](https://img.shields.io/badge/Suggest_a_Blend-open_a_form-2ea44f?style=for-the-badge)](https://github.com/acrylblends/acrylblends/issues/new?template=suggest-blend.yml)

## What a Blend is

A Blend is an app made into a starting point: a `blend.yaml` manifest, the
plugins it is composed of, their versions and the source. People start their
own app from a listed Blend with one command:

```bash
npm create @acryldev/blends my-app -- --from github:owner/repo#v0.1.0
```

A Blend that can be listed needs a public GitHub repository, a release or tag,
and at that ref:

- `blend.yaml` with `metadata.id`, `name`, `version`, `license` (an open-source
  SPDX id), `visibility: public`, `description`, and optionally `category`;
- `acryl.template.json` (`name`, `description`, optional `plugins`), which
  marks it as an app for acrylblends;
- `package.json` without install lifecycle scripts (`preinstall`, `install`,
  `postinstall`, `prepare`, ...);
- `docs/screenshot.png` (and optionally `docs/screenshots.json` for a slider of
  screens).

## Add a Blend

1. Copy `blends/_example.yaml` to `blends/<id>.yaml`, where `<id>` is
   `metadata.id` in your Blend's `blend.yaml`, and fill in the repository, the
   tag or full commit sha, and the category (and optional subcategory).
2. Open a pull request. The add-a-Blend template asks for one line on what the
   Blend does; CI checks the listing and a maintainer reviews it.
3. After the merge the next hourly sync lists the Blend on the store, marked as
   a reviewed listing (its code is not audited).

No pull request? Two automatic ways list a Blend within the hour: a GitHub
repository topic, or an npm package with the keyword below.

## Three ways to list a Blend

| Way | What you do | How long until it appears |
| --- | --- | --- |
| Pull request here | Add `blends/<id>.yaml` in a pull request | After the merge, at the next hourly sync (minute 41 of each hour, UTC) |
| GitHub topic | Put the topic `acrylblends-blend` on your public repository and publish a release or tag | Within the hour, automatically |
| npm keyword | Publish your package to npm with the keyword `acrylblends-blend` and a GitHub `repository` field | Within the hour, automatically |

### 1. Pull request (reviewed listing)

The listing file `blends/<id>.yaml` holds only four values:

```yaml
repository: owner/repo     # public GitHub repository that holds the Blend
ref: v0.1.0                # a tag, or a full 40-character commit sha (branches are refused)
category: Application      # a taxonomy category, by name or address slug
subcategory: Productivity  # optional; a subcategory of that category
```

CI checks the schema, that the repository and ref exist, that `blend.yaml`
validates and names a licence, that `acryl.template.json` and `package.json`
are a startable app without install scripts, that the category is in the
taxonomy, and that `npm create @acryldev/blends` makes an app from it.
[CONTRIBUTING.md](CONTRIBUTING.md) has the steps and the review rules. A merged
listing is Community and says the listing was reviewed, not the code.

### 2. GitHub topic (automatic)

Keep the Blend in your own public GitHub repository and:

- add the repository topic `acrylblends-blend`;
- put the keywords ACRYL's Share writes in `package.json`:
  `acrylblends-blend`, `acrylblends-category-<slug>` and optionally
  `acrylblends-subcategory-<slug>` (for example `acrylblends-category-application`
  and `acrylblends-subcategory-productivity`). They place the Blend in the
  taxonomy; without them, `blend.yaml`'s `metadata.category` (and a repository
  topic matching a subcategory address) is read instead;
- publish a release (else a tag) with the `blend.yaml`, `acryl.template.json`
  and `package.json` above. A fork needs its own release or tag.

The hourly scan finds the repository by its topic and lists it at its latest
release (else newest tag) as Community, not reviewed.

### 3. npm keyword (automatic)

Publish the Blend's package to npm with `acrylblends-blend` in its
`package.json` `keywords` (plus the placement keywords above) and a
`repository` field naming its public GitHub repository. npm's search reads
package.json keywords, so the sync finds the package through its repository
link and checks that repository exactly as in way 2. No topic is needed. Listed
within the hour as Community, not reviewed.

## Suggest a Blend

Missing a Blend you wish existed? Open a
[suggestion](https://github.com/acrylblends/acrylblends/issues/new?template=suggest-blend.yml)
with what it is for, who uses it and its category. You do not need to build it.
Found a problem with a listed Blend? Open a
[problem report](https://github.com/acrylblends/acrylblends/issues/new?template=problem-listing.yml).

## Official and community

- **Official**: the repository owner's numeric GitHub id is one of ACRYL's
  organizations in the site's `official-owners.json` (`acrylblends`, `acryldev`,
  `cordisplugins`). Official entries live in `registry/blends/` of
  [acrylblends.github.io](https://github.com/acrylblends/acrylblends.github.io).
- **Community**: everything else, listed by pull request here or found
  automatically. A community id may not start with `acryl.`, `acrylblends.`,
  `acryldev.` or `cordisplugins.`. The store marks a reviewed listing as such;
  no listing audits the Blend's code.

## Update or remove a listing

- Pull request listing: update the tag or category in `blends/<id>.yaml` with
  the update-a-Blend template; remove it with a pull request that deletes the
  file, or a problem report.
- Automatic listing: publish a new release or tag and it is read at the next
  sync; report a listing that should be removed.

## Links

- Store and taxonomy: https://acrylblends.github.io/blends
- Guide "Publish to acrylblends": https://acrylblends.github.io/docs/blends/building-and-publishing/publish-to-acrylblends
- Design note: [docs/DESIGN.md](docs/DESIGN.md)
- Contributing: [CONTRIBUTING.md](CONTRIBUTING.md)

## Where the framework lives

This repository used to hold the ACRYL Blends framework. It moved into the
ACRYL monorepo: https://github.com/acryldev/acryl/tree/main/framework. Its
packages are `@acryldev/blends` and `@acryldev/create-blends` (the short names
`acrylblends` and `create-acrylblends` still work). The history up to the move
is kept and tagged `framework-final`. The license stays in [LICENSE](LICENSE).

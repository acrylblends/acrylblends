## ACRYL BLENDS REGISTRY: add a Blend

<!-- One Blend per pull request: one new file, blends/<id>.yaml (start from blends/_example.yaml). Steps and rules: CONTRIBUTING.md -->

**What the Blend does (one line):**

**Repository and tag:** `owner/repo` at `v0.1.0` (a tag, or a full 40-character commit sha)
**Id (`metadata.id` in its blend.yaml):** `owner.id`
**Category and subcategory** (from the taxonomy at https://acrylblends.github.io/blends):
**Licence** (an open-source SPDX id named in blend.yaml):
**Screenshot:** (a link to docs/screenshot.png in the Blend's repository)

### Checklist

- [ ] Only `blends/<id>.yaml` is added or changed in this pull request.
- [ ] The Blend runs with `npm create @acryldev/blends my-app -- --from github:owner/repo#<ref>`.
- [ ] The Blend is open source under the licence named in its blend.yaml.
- [ ] The Blend contains no secrets.
- [ ] The repository has `docs/screenshot.png` (and `docs/screenshots.json` when there are several screens).
- [ ] I read [CONTRIBUTING.md](https://github.com/acrylblends/acrylblends/blob/main/CONTRIBUTING.md) and the "ACRYL BLENDS REGISTRY - validate listings" check passes.

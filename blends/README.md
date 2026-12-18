# blends

ACRYL BLENDS REGISTRY listings: one file per Blend, `<id>.yaml`, where `<id>` is the Blend's `metadata.id` in its own `blend.yaml`.

```yaml
repository: owner/repo     # public GitHub repository that holds the Blend
ref: v0.1.0                # a tag, or a full 40-character commit sha
category: Application      # a taxonomy category, by name or address slug
subcategory: Productivity  # optional; a subcategory of that category
```

Nothing else is stored here: the Blend's manifest, template and package stay in its own repository. See [CONTRIBUTING.md](../CONTRIBUTING.md).

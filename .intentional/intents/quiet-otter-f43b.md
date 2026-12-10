---
wyrd-foo: minor
---

Add external products: a docs.yml entry with `external` (site, docs, redirects) for a product whose marketing and docs live on its own site. wyrd.foo lists it in the catalog with links out that name where they go, publishes its releases to /releases and the RSS feed, lists its docs on /docs/, and redirects its old /docs/<key>/ URLs through a generated Cloudflare Pages `_redirects` file. It needs no docs unit and has no pages. Additive within schemaVersion 1 and publish-docs v2.

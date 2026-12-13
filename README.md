# iwakero-web

Personal website and blog published at [https://iwakero.com](https://iwakero.com).

## Tech Stack

- **Framework**: [Astro](https://astro.build/) 6 (`@astrojs/sitemap`, `@astrojs/rss`)
- **Hosting & Functions**: Cloudflare Pages / Pages Functions
- **CMS**: Decap CMS (`/admin/`, protected by Cloudflare Zero Trust Access)
- **IaC**: Terraform (Cloudflare DNS, Pages, Redirects, Access; see [terraform/README.md](terraform/README.md))
- **CI/CD**: GitHub Actions (`.github/workflows/delivery.yml`, `.github/workflows/terraform.yml`)

## Directory Structure

```text
.
├── src/
│   ├── components/      # Reusable Astro components
│   ├── content/
│   │   ├── posts/       # Blog posts (Markdown)
│   │   └── pages/       # Static pages (about.md)
│   ├── layouts/         # Base page layout
│   ├── pages/           # Routes (/, /posts/, /about/, /index.xml, /404)
│   ├── styles/          # Global stylesheet
│   └── utils/           # Post helpers
├── public/
│   ├── admin/           # Decap CMS config and entrypoint
│   └── images/          # Static images
├── functions/api/       # Cloudflare Pages Functions for Decap CMS GitHub OAuth
├── terraform/           # Cloudflare infrastructure definitions
└── .github/workflows/   # Delivery and Terraform workflows
```

## Local Development

Requires Node.js 22.

```bash
npm ci
npm run dev
```

Available scripts:

| Command | Description |
| --- | --- |
| `npm run dev` | Start local dev server |
| `npm run build` | Build static site to `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run check` | Run Astro type/content checks |

## Writing Posts

Posts can be created via Decap CMS at `https://iwakero.com/admin/` or by adding a Markdown file under `src/content/posts/`.

Example frontmatter:

```yaml
---
title: "Post Title"
date: 2026-01-01T00:00:00+09:00
draft: false
description: "Optional summary"
---
```

## Deployment

- **Production**: Pushing to `master` builds and deploys to Cloudflare Pages (`https://iwakero.com`).
- **Preview**: Opening a pull request targeting `master` deploys a preview to `https://<branch>.iwakero-web.pages.dev`.
- **Infrastructure**: Managed with Terraform under `terraform/`. See [terraform/README.md](terraform/README.md) for setup and usage.

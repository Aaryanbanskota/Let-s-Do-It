# Deployment & SEO Guide

## Netlify (Configured)

The repository includes [`netlify.toml`](../netlify.toml) pre-configured for Vite SPA routing:

```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

Because `[[redirects]]` rewrites all routes to `/index.html` with status `200`, direct deep links such as `/focusmode`, `/subjects`, `/docs`, and `/updatelogs` work seamlessly on refresh.

## Other Static Hosts (Vercel, Cloudflare Pages, GitHub Pages)

- **Build command**: `npm run build`
- **Output directory**: `dist`
- **SPA fallback**: Ensure unknown paths rewrite to `/index.html` so client-side routing and the in-app 404 fuzzy-suggestion page render properly.

## SEO & Crawlers

- [`public/sitemap.xml`](../public/sitemap.xml) lists the landing page, workspace routes, documentation, and legal/update pages.
- [`public/robots.txt`](../public/robots.txt) configures crawler access and references the sitemap.
- [`index.html`](../index.html) includes Open Graph, Twitter Card, and canonical metadata without any `eval`-based scripts, keeping strict Content Security Policy (CSP) compatibility.

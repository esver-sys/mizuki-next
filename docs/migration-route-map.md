# Migration Route Map

The Next.js App Router implementation preserves the public routes from the Astro source.

| Astro route                                        | Next.js implementation                                        | Rendering                       |
| -------------------------------------------------- | ------------------------------------------------------------- | ------------------------------- |
| `/`, `/{page}/`                                    | `app/page.tsx`, `app/[...permalink]/page.tsx`                 | SSG / dynamic fallback          |
| `/posts/{slug}/`, root permalinks                  | `app/posts/[...slug]/page.tsx`, `app/[...permalink]/page.tsx` | SSG                             |
| `/archive/`, `/about/`                             | `app/archive/page.tsx`, `app/about/page.tsx`                  | Server Components               |
| `/anime/`, `/diary/`, `/friends/`                  | matching `app/*/page.tsx`                                     | Server + focused client filters |
| `/projects/`, `/skills/`, `/timeline/`             | matching `app/*/page.tsx`                                     | Server + focused client filters |
| `/devices/`, `/ai-tools/`                          | matching `app/*/page.tsx`                                     | Server + focused client filters |
| `/albums/`, `/albums/{id}/`                        | `app/albums/*`                                                | SSG, AES-GCM client unlock      |
| `/rss/`, `/atom/`                                  | matching feed information pages                               | Server Components               |
| `/rss.xml`, `/atom.xml`                            | matching Route Handlers                                       | XML responses                   |
| `/robots.txt`, `/sitemap.xml`                      | Next.js Metadata routes                                       | generated metadata              |
| `/og/{slug}.png`                                   | `app/og/[...slug]/route.tsx`                                  | generated `ImageResponse`       |
| `/api/allPostMeta.json`, `/api/calendar-data.json` | matching Route Handlers                                       | JSON responses                  |

`scripts/check-migration.mjs` enforces the runtime boundary: no Astro dependency, Astro API import, `.astro`, or `.svelte` file is allowed in the target project.

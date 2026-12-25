# Deployment (Vercel)

Two projects from this repository. The public domain belongs to **web**: https://reffect-web.vercel.app

| Project | Root Directory | Environment variables |
|---|---|---|
| studio | `apps/studio` | none required |
| web | `apps/web` | `STUDIO_ORIGIN`: the studio project's URL, no trailing slash, no `/studio` |

Optional on web: `NEXT_PUBLIC_SITE_URL` overrides the address used in the sitemap and metadata.

- Variables are read at build time: redeploy after changing one.
- Check `<studio-url>/studio` first, then `<web-url>/studio`.
- `508 INFINITE_LOOP_DETECTED` means `STUDIO_ORIGIN` points at web itself.
- Saved projects live in the visitor's browser under the domain. Changing the public domain hides them.

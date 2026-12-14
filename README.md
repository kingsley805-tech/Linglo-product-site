# Linglo website

A static website for Linglo. It holds the home page and the pages that Google Play and the App Store ask for. It needs no packages and no framework.

| Page | Address | Where to use it |
|---|---|---|
| Home | `/` | Play: Website · App Store: Marketing URL |
| Privacy policy | `/privacy/` | Play: Privacy policy · App Store: Privacy Policy URL |
| Support | `/support/` | App Store: Support URL |
| Delete your account | `/delete-account/` | Play: Data safety › Delete account URL |
| Terms of use | `/terms/` | App Store: License agreement (optional) |
| Not found | `404.html` | shown by hosts for unknown addresses |

## Settings: `site.config.json`

- `contactEmail`: the address people write to. Apple's support page and Play's account-deletion page need one. Until you set it, the pages point to the store listing's developer email.
- `siteUrl`: the site's final https address, with no trailing slash, for example `https://linglo.app`. It adds canonical links, a sitemap and a share image.
- `appStoreUrl`: set this once the iPhone app is live. Until then, the iPhone button says "Coming soon".
- `playStoreUrl`, `updated`, and the provider names in the privacy policy.

The privacy policy text comes from `proxy/privacy.html`, so the website and the app's server always show the same policy. Edit it there. Building inside the app's repo copies it to `privacy-policy.html`, which the website's own repo uses when it is built alone.

## Build and preview

```bash
node website/build.mjs     # writes website/dist/
node website/serve.mjs     # preview at http://localhost:4173
```

## Put it online

Upload `website/dist/` to any static host. On a host that builds from git, use build command `node website/build.mjs` and output folder `website/dist`.

- **Cloudflare Pages** or **Netlify** (free): these hosts also apply the security headers in `dist/_headers`.
- **Vercel**: import the repo and deploy. `vercel.json` sets the build command, the `dist` output folder and the security headers. If the site lives in the app's repo, set the project's Root Directory to `website`. `node website/build.mjs` keeps `vercel.json` up to date, so commit it after building.
- **GitHub Pages**: works as is. `.nojekyll` is included.

Use the site's own domain, or the host's https address. Every page is a plain web page that anyone can open without signing in, which is what both stores require.

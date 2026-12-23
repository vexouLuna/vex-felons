# vex-felons

<!-- conventions:begin: synced from vexouLuna/conventions; edit it there, then run `conventions sync` -->
[![CI](https://github.com/vexouLuna/vex-felons/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/vexouLuna/vex-felons/actions/workflows/ci.yml?query=branch%3Amain)
[![publish](https://github.com/vexouLuna/vex-felons/actions/workflows/publish.yml/badge.svg?branch=main)](https://github.com/vexouLuna/vex-felons/actions/workflows/publish.yml?query=branch%3Amain)
[![conventions v4.3.0](https://img.shields.io/badge/conventions-v4.3.0-blue)](https://github.com/vexouLuna/conventions/tree/v4.3.0)
<!-- conventions:end -->

An album of cat pictures: sort it, filter it by cat, like photos (no account needed) and comment on them (with the
shared Twitch sign-in). Vue and Vite, with the shared design from [vex-ui](https://github.com/vexouLuna/vex-ui).

The site is static. Its data comes from two services:

- **vex-gallery**, on the site's own address: photos, cats, uploads (`/api`, `/photos`), and who may do what.
- **[vex-auth](https://github.com/vexouLuna/vex-auth)**: sign-in, likes and comments, under the site name `cats`.

## Pages

| Path | What |
|---|---|
| `/` | The album. `?sort=` and `?cat=` (repeated) are the view, so a view can be linked |
| `/p/<id>` | One photo, with its comments. ← and → go through the photos by day |
| `/cats`, `/cats/<slug>` | The cats, and one cat with its age, description and photos |
| `/upload` | Many photos at once, described together and then one by one |
| `/manage` | Who may upload, add cats, moderate and comment; every comment; and, for the owner, the audit log |

vex-gallery says what the signed-in user may do (`/api/v2/access/<id>`), which decides the buttons they see, and checks
it again on every change.

A cat's description is HTML from the editor in `FormatInput.vue`: headings, colors, lists, quotes, lines, links and so on.
`src/lib/format.ts` has the list of what is allowed; everything else is taken out before it is saved and before it is shown.

## Developing

```bash
npm install
npm run dev        # http://localhost:5178
npm test && npm run typecheck
```

The dev server forwards `/api` and `/photos` to a vex-gallery on this machine (`VITE_DEV_GALLERY_TARGET`). To sign in, run
a local vex-auth with this site in its `AUTH_SITE_ORIGINS`, and set `VITE_AUTH_BASE`. See `.env.example`.

## Serving it

`publish.yml` builds the site and pushes it to the `deploy` branch. In front of it, send `/api/*`, `/photos/*`, `/p/*` and
`/cats/*` to vex-gallery (it answers the last two with this site's `index.html` plus a link preview), and every other path
that is not a file to `/index.html`. Request bodies of 41 MB have to get through.

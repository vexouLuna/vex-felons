@.conventions/CLAUDE.md

# vex-felons

The cat pictures site, over vex-gallery (photos, cats) and vex-auth (sign-in, likes, comments).

- The address may change. Never write it here: `siteInfo('cats').host` from `@vex/ui` has it.
- `AlbumPage` is kept alive behind the photo pages. Anything that changes photos or cats goes through `write()` in
  `src/lib/api.ts`, which bumps `changes` so the album loads again.
- Dates are `YYYY-MM-DD` text. Never pass one to `new Date()`: that is UTC, the day before in the Americas.

# The Cosmic Boat website (www.thecosmicboat.com)

Static site, no build step. Deployed with Cloudflare Pages.

- `index.html`, `css/`, `js/`: the site
- `data/data.json`: all text and data (will be replaced by the Google Sheet)
- `img/members`, `img/music`, `img/photos`: images, WebP, names in lowercase with hyphens

## The Studio (admin)

`/admin` is a private dashboard for members, music, gigs, gallery and contact details. It edits `data/data.json` and the photos, then publishes everything as a single commit (Cloudflare rebuilds the site). The login is Cloudflare Access; the save step (`functions/api/[[path]].js`) verifies it again. Setup steps: `admin/SETUP.md`. Entries flagged `"todo": "tidy"` are waiting for Claude to tidy the wording and add Spanish and French; `"draft": true` hides an entry from the live site.

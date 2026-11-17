# A new arrival screen

The root page now presents “(whilst you wait for) STAR WARS BATTLEFRONT 3” as an explicitly unofficial fan project. It uses a lightweight CSS starfield and planet horizon, a single Play link to the existing ship, optional controls/save-backup help and desktop/controller guidance. The title page loads no ship renderer, audio or save system. Existing root station/return links preserve their query and hash on the way to `hub.html`; campaign identities and saves are unchanged.

Review with `CHROME_BIN=/usr/bin/chromium QOL_REVIEW_PART=title npm run test:qol-browser`. Native Chrome checks four title widths, keyboard/help, Play into the real ship, legacy deep links, tracking URLs, untouched title storage, missing assets/errors and local server health. Screenshots were inspected. Full tests, source/import, format and whitespace checks also pass. No GitHub Actions.

The Render blueprint uses a free Node web service, `npm ci --omit=dev`, `npm start` and `/api/health`. Live root, health and version requests could not be verified: this workspace proxy returned a CONNECT 403 and the web tool could not access them. This is a verification limitation, not evidence of a failed Render deployment.

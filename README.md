# ACA dashboard — static edition

Interactive accommodation-centre assessment dashboard for Búzi and Nhamatanda, Mozambique. This edition is prepared for GitHub Pages and uses the cleaned ACA interface published on 7 December 2026.

## Data and scope

- The published snapshot contains **45 historical records**: 19 in Búzi and 26 in Nhamatanda, from the **21 October 2026** export.
- The programme reports 80 assessed centres. This snapshot is not a verified complete 80-centre registry.
- The website is read-only and has no live Kobo connection. Republishing a build does not make the historical data current.
- Appropriateness, readiness, capacity and evidence coverage use the existing draft ACA calculation rules. Methodology status and evidence gaps remain visible.
- The supplied example profile, PDF and photograph are reference material; they are not evidence of automatic attachment synchronisation.

Maps, filters, profiles, CSV/GeoJSON export, printing and local calculation scenarios run in the browser. Basemap tiles require internet access. Shared reviews, saved methodology changes, account administration and credential entry belong to the protected operational application and are not available here.

## Run locally

Use Node.js 22.13 or later (the publishing workflow uses Node.js 24).

```sh
npm ci
npm run check
npm run dev
```

To inspect the production build:

```sh
npm run build
npm run preview
```

The default build uses relative asset paths. For a fixed subdirectory, set `BASE_PATH` when building. The GitHub workflow obtains this path from Pages automatically.

## Publish

1. Push this directory to the repository's `main` branch.
2. In **Settings → Pages**, select **GitHub Actions** as the publishing source.
3. Run **Publish ACA dashboard**, or push a source change to `main`.
4. Open the deployed Pages URL and verify the overview, district filter, centre profile, map and downloads.

The workflow publishes only `dist/`. It needs no Kobo API credential, Cloudflare account credential or database. A public Pages website exposes the files it publishes; the snapshot must contain only information intended for that audience.

## Update the snapshot

`public/data/snapshot.json` is the published assessment payload. Preserve its documented schema and source date, and update its publication metadata only when a new snapshot is deliberately prepared. Rebuild and publish after reviewing a data change.

Do not copy the protected application's full `/api/state` response: it can contain connection metadata, reviewer information and sync logs that are unnecessary for the public edition. Kobo credentials, private notes and private identifiers must not be placed in public assets or frontend environment variables.

## Future Kobo synchronisation

Automatic Kobo collection is a separate implementation step. See [Kobo infrastructure requirements](docs/KOBO_INFRASTRUCTURE.md). The current workflow publishes the checked-in snapshot; it does not fetch Kobo submissions.

## Attribution

OpenStreetMap attribution remains on the basemap. The included reference material retains its source attribution. Publishing this edition does not assign a new licence to assessment data or third-party reference material.

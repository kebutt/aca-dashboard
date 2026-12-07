# Kobo synchronisation requirements

## Current state

This GitHub Pages edition reads a published JSON snapshot. It has no running Kobo synchronisation job and requires no API credential to serve visitors.

## Option A: scheduled public snapshots

Use a GitHub Actions workflow to read Kobo through API v2, prepare an approved public snapshot, build the site and deploy it. A dedicated server or database is not required.

Required configuration:

| Item | Requirement |
| --- | --- |
| Kobo server | The actual EU or Global server for the project |
| Project asset UID | Confirm the intended assessment project |
| Integration account | Permission to view the form and relevant submissions |
| API credential | Store in an Actions secret; expose it only to the fetch step |
| Field mapping | Confirm question names, choice codes, units and centre identity |
| Retrieval | Fetch every page; validate completeness and reject conflicting or incomplete responses |
| Reconciliation | Define repeat-assessment handling and reconcile source edits/deletions |
| Publication | Include only approved public fields and attachments; preserve source and refresh timestamps |
| Schedule | Start hourly, provide a manual trigger and monitor failures |
| Recovery | Keep the last successful published version when a refresh fails |
| Ownership | Name the repository maintainer, Kobo project owner and data-publication owner |

Retrieve submissions at `https://<server>/api/v2/assets/<asset-uid>/data/?format=json` with an `Authorization: Token ...` header. Store the credential outside source files and frontend build variables. The published site must not contact a private Kobo API using a token shipped to visitors.

GitHub Actions schedules are best effort. Public-repository scheduled workflows can be disabled after 60 days without activity. Display the actual last successful refresh and respond to failures.

For new-submission events, Kobo REST Services can call a receiving backend. They do not automatically deliver source edits or deletions, so periodic reconciliation remains necessary. A webhook receiver is an additional service, not a feature supplied by Pages.

## Option B: protected operational application

The existing ACA Cloudflare application already provides the Worker API, D1 storage, Access authentication, encrypted token storage and an hourly scheduled handler. Reuse those resources when shared reviews, administration or restricted records are required. Keep the frontend and API on the same origin unless a separate cross-origin authentication design is implemented.

Connect Kobo, confirm mappings, verify a complete initial sync and then enable and observe scheduled execution. Hosting readiness alone does not establish that the live Kobo data are connected or validated.

## Photos and scale

Automatic Kobo attachment integration remains a separate feature. Publish only approved, compressed images or use controlled object storage/an authenticated media endpoint as appropriate. GitHub Pages has a 1 GB published-site limit. Retain a manageable snapshot history and avoid accumulating raw media in Git history.

## Completion checks

- Centre and submission counts reconcile with Kobo and the intended registry.
- Stable centre identities and repeat assessments behave as agreed.
- A changed source record is reflected after a subsequent refresh.
- Interrupted or failed downloads retain the previous complete snapshot.
- No credential or private reviewer information is included in the published build.
- Maps, filters, exports and profile calculations still work.
- At least one unattended refresh is observed before calling the schedule operational.

## Official references

- [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
- [GitHub Actions schedules](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)
- [GitHub Actions secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)
- [Kobo API data endpoint](https://support.kobotoolbox.org/data_endpoint.html)
- [Kobo project permissions](https://support.kobotoolbox.org/managing_permissions.html)
- [Kobo REST Services](https://support.kobotoolbox.org/rest_services.html)
- [Cloudflare Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)

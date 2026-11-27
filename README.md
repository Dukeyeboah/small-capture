# Small Capture — Stage 3 shared testing preview

A Ghana capture operations prototype and future Small Central module. The public preview requires no sign-in. A simulated tester picker labels changes as Reez, Kofi, David, Kojo or Duke; it does not verify identity or enforce roles.

## Run and check

Requires Node.js 22. Run `npm ci` before starting.

```sh
npm start
npm run check
npm test
```

Open http://127.0.0.1:4173. Keep the same origin to reuse browser data.

## Included

- Today: live active planning totals, readiness, duration mix and client-accepted footage.
- Sites: create/edit, independent permission and client gates, evidence references, expiry, archive/restore, search and cluster/type filters.
- All 151 proposed locations in 10 clusters from Figma page 05, read 27 November 2026. Original IDs, names, areas, categories, activity, phase, proposed sequence counts and cautions are retained. Mixed indoor/outdoor locations are labelled Mixed. Region values resolve the multi-region clusters (including Savannah and Bono East).
- The catalogue starts without approval or invented short/medium/long splits. Proposed sequence counts are displayed separately; choose a duration mix before planned minutes accrue. Stream permission states remain unconfirmed.
- Visit days and periods, explicit 12-hour AM/PM time selectors, same-day range validation, and all 16 Ghana regions.
- Footage: manual original/batch references, captured minutes, partial accepted/rejected decisions with evidence, pending totals, reversible voiding and duplicate-reference checks. Changing original identity or volume resets previous decisions for reconfirmation. No files are uploaded or automatically verified.
- Named per-record history and an Activity view. Earlier history remains attributed to Unknown (earlier version). The server stamps shared changes with the selected name and server time. Names are not verified identities.
- Schema-versioned JSON export/import, v1 migration, local persistence and cross-tab overwrite checks.

## Data and migration

With `DATABASE_URL` configured, records live in Neon Postgres behind the Vercel API. Visible tabs refresh every five seconds, except while a form or dialog is being edited. Different records merge independently; concurrent changes to the same record are rejected for review. Saves use an atomic revision check and an idempotency ledger. An interrupted save retains a browser draft that can be exported. This is online collaboration; offline writes are not queued.

Without a configured database, the app explicitly displays “Local only.” A previously shared browser cannot silently fall back to local writes during an outage. The simulated identity remains per tab/session; anyone with the public link can select any name and edit the test workspace. Do not use this anonymous pilot for private production data.

The shared database starts with the 151 catalogue candidates. Existing browser data is not automatically uploaded or erased. Export local data before switching and use Workspace → Import backup to add records with new IDs. Shared import skips existing IDs and duplicate active footage references; it never replaces the team workspace or target. Existing local history is not treated as verified shared history.

Existing v1 records are preserved. The catalogue is added once without overwriting existing test/example sites or their histories. Earlier six fictional examples remain separately labelled; use Workspace → Archive example sites to remove them from active planning. Fresh visitors start with only the 151 candidates. Old free-text visit notes remain visible and unchanged until a structured window is selected.

Accepted minutes count only from non-voided footage records with client decision evidence. Archiving a site removes planning estimates but does not erase historical captured/accepted footage. A footage reference identifies one distinct original set; duplicate detection is textual, not file hashing.

## Suggested test

1. Choose Duke. Add TEST — Studio Courtyard; select Greater Accra, Weekend, Afternoon, 1:00 PM to 3:30 PM.
2. Enter 7 short, 2 medium, 1 long: expect 26.25 minutes. Save and refresh.
3. Grant site permission and client approval with TEST evidence; change the plan and verify reapproval is required.
4. Switch to Kofi. Open Footage and log TEST-CAM1-001 against the test site: 20 captured, 12 accepted, 3 rejected, with TEST decision evidence. Expect 5 pending minutes and 0.2 accepted hours on Today.
5. Check Activity for Duke and Kofi. Change captured minutes to 22: the decision resets to 0, with 22 pending.
6. Archive the site: active planning drops by 26.25 minutes. Footage history remains.
7. In a second browser choose Reez. Verify changes appear within five seconds when no editor is open. Edit the same site in both browsers: the second save should request a review, preserving its draft. Export a backup before importing local records.

## Not yet included

Real authentication and role enforcement, tamper-resistant audit history, trips and scheduling, crew/kit allocation, file storage and QC, camera ingestion, AI planning, offline synchronization and financial tracking. The Figma map is illustrative.

## Validation

Automated checks cover catalogue completeness and unique IDs, legacy migration, exact duration calculations, readiness/expiry/archive rules, visit ranges, partial client decisions, duplicate references, evidence requirements and voided totals. Browser checks cover named tester switching, structured site saving, footage validation, decision resets, persistence and responsive layout.

The supplied 27 November v1 backup validates: 7 original records, 1 archived test site with 26.25 planned minutes; 164.5 active planned minutes. Migration preserves them and adds 151 candidates. It is not bundled into the public app.

## Source and hosting

`api/workspace.js` is the Vercel API, `lib/store.js` owns database persistence, and `lib/changes.js` enforces shared mutations. `dist/` is the static app; `model.js` contains business rules, `catalog.js` the Figma proposals, and `app.js` UI/persistence. `.openai/hosting.json` retains the existing Site identity. GitHub source: https://github.com/Dukeyeboah/small-capture. Production preview: https://small-capture.vercel.app/.

## Vercel deployment

Import `Dukeyeboah/small-capture` into Vercel with the repository root as the Root Directory. `vercel.json` installs dependencies, runs syntax/rule checks, serves `dist/`, and Vercel builds `/api/workspace` as a Node.js function.

Create a dedicated Neon Postgres database and set its connection string as the sensitive `DATABASE_URL` environment variable in Vercel for Production, then redeploy. Never put this value in `dist/`, source control, or chat. The first API read creates the two app tables and seeds the catalogue; use a separate database for preview deployments. The runtime database role needs table creation initially and SELECT/INSERT/UPDATE on the app tables. For local development provide `DATABASE_URL` in the shell and run `npm start`.

The API is intentionally anonymous for this test. Future authentication must derive actor identity from a verified session and enforce permissions server-side before mutation; hiding UI controls is insufficient.

For the public testing link, verify that production Deployment Protection does not require a Vercel login. GitHub commits on the production branch can trigger deployments once the Git integration is connected.

Browser records are scoped to the site origin. Export from the old preview and import through Workspace on the new Vercel URL. Records and backup exports must remain outside this repository.

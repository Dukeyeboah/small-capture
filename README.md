# Small Capture — Stage 2 public testing preview

A Ghana capture operations prototype and future Small Central module. The public preview requires no sign-in. A simulated tester picker labels changes as Reez, Kofi, David, Kojo or Duke; it does not verify identity or enforce roles.

## Run and check

Requires Node.js 20 or newer. No dependencies to install.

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
- Named per-record history and an Activity view. Earlier history remains attributed to Unknown (earlier version). This is a local testing history, not a secure audit log.
- Schema-versioned JSON export/import, v1 migration, local persistence and cross-tab overwrite checks.

## Data and migration

Records live only in each browser's localStorage. They are not stored on the hosting server and do not sync between teammates, devices or browser profiles. Export backups to share test results. The simulated identity is per tab/session. Anyone can select any test name.

Existing v1 records are preserved. The catalogue is added once without overwriting existing test/example sites or their histories. Earlier six fictional examples remain separately labelled; use Workspace → Archive example sites to remove them from active planning. Fresh visitors start with only the 151 candidates. Old free-text visit notes remain visible and unchanged until a structured window is selected.

Accepted minutes count only from non-voided footage records with client decision evidence. Archiving a site removes planning estimates but does not erase historical captured/accepted footage. A footage reference identifies one distinct original set; duplicate detection is textual, not file hashing.

## Suggested test

1. Choose Duke. Add TEST — Studio Courtyard; select Greater Accra, Weekend, Afternoon, 1:00 PM to 3:30 PM.
2. Enter 7 short, 2 medium, 1 long: expect 26.25 minutes. Save and refresh.
3. Grant site permission and client approval with TEST evidence; change the plan and verify reapproval is required.
4. Switch to Kofi. Open Footage and log TEST-CAM1-001 against the test site: 20 captured, 12 accepted, 3 rejected, with TEST decision evidence. Expect 5 pending minutes and 0.2 accepted hours on Today.
5. Check Activity for Duke and Kofi. Change captured minutes to 22: the decision resets to 0, with 22 pending.
6. Archive the site: active planning drops by 26.25 minutes. Footage history remains.
7. Export a backup. Import only into a disposable test workspace, since import replaces records after confirmation and downloads the previous workspace first.

## Not yet included

Shared database or realtime collaboration, real authentication and role enforcement, tamper-resistant audit history, trips and scheduling, crew/kit allocation, file storage and QC, camera ingestion, AI planning, offline synchronization and financial tracking. The Figma map is illustrative.

## Validation

Automated checks cover catalogue completeness and unique IDs, legacy migration, exact duration calculations, readiness/expiry/archive rules, visit ranges, partial client decisions, duplicate references, evidence requirements and voided totals. Browser checks cover named tester switching, structured site saving, footage validation, decision resets, persistence and responsive layout.

The supplied 27 November v1 backup validates: 7 original records, 1 archived test site with 26.25 planned minutes; 164.5 active planned minutes. Migration preserves them and adds 151 candidates. It is not bundled into the public app.

## Source and hosting

`dist/` is the static app; `model.js` contains business rules, `catalog.js` the Figma proposals, and `app.js` UI/persistence. `.openai/hosting.json` retains the existing Site identity. GitHub source: https://github.com/Dukeyeboah/small-capture. The existing Sites preview remains available while Vercel hosting is configured.

## Vercel deployment

Import `Dukeyeboah/small-capture` into Vercel with the repository root as the Root Directory. `vercel.json` selects Other, skips dependency installation, runs syntax/rule checks, and serves `dist/`. No environment variables are required. Choose the available project name closest to `small-capture`; Vercel assigns the production URL.

For the public testing link, verify that production Deployment Protection does not require a Vercel login. GitHub commits on the production branch can trigger deployments once the Git integration is connected.

Browser records are scoped to the site origin. Export from the old preview and import through Workspace on the new Vercel URL. Records and backup exports must remain outside this repository.

# Small Capture — Stage 1

A first working planning slice for the Ghana capture project, designed to become a module of Small Central.

## Run locally

Requires Node.js 20 or newer. No dependencies to install.

```sh
npm start
```

Open http://127.0.0.1:4173. Keep this origin stable to reuse browser data.

## Try it

1. Open Sites and add a location, with planned short, medium and long sequence counts.
2. Record site permission with an evidence reference.
3. Record the separate client capture-plan approval with its evidence reference.
4. Return to Today to see readiness and planned footage totals update.
5. Refresh to check persistence, then export a JSON backup from Workspace.

Example sites are fictional planning records, even when they use real place names. They do not imply permission, client approval or a booking. Archive examples from Workspace to focus on your own plan. Individual archived sites can be restored.

## Included

- Responsive Today dashboard and Sites list/detail editor
- Search, type and readiness filters, archive/restore
- Two independent approval gates, required evidence references and permission expiry checks
- Duration-based planning totals using 1:45, 3:30 and 7:00 assumptions
- Separate photography, scanning and drone rights fields
- Local change history and browser persistence with cross-tab overwrite protection
- Validated JSON export/import; imports download the prior workspace before replacement
- Adjustable accepted-footage goal, with accepted progress kept at zero until production tracking exists

Changing a location's identity clears its granted site permission for reconfirmation. Changing its capture-plan scope clears approved client status for reapproval. The history records this. Permission expiry is checked against the current date in Africa/Accra. Readiness here means ready to plan; it does not certify equipment, crew, conditions or flight permissions.

## Not yet included

Shared database, authentication/roles inside the app, real map/geocoding, trips, scheduling, capture ingestion, camera integration, automatic file verification, uploads, QC, financial tracking, AI planning and offline sync. The map background is the original illustrative Figma artwork, not a navigation map. Evidence references are text, not uploaded documents.

The private hosted Site controls who can open the app. App records still live only in each browser's localStorage, not on the hosting server. A different browser, device or URL has a separate workspace. Do not rely on localStorage as the sole backup. If two tabs change the workspace, reload is required before saving in the older tab.

## Files and checks

`dist/` is the buildless deployable application. `model.js` contains portable business rules; `app.js` handles presentation and persistence. `styles.css` contains the Figma-derived visual tokens and responsive layout. The original logo and map assets are local SVG files.

```sh
npm run check
npm test
```

The source can be committed to a private GitHub repository. Browser records, exported data, credentials and private project evidence should remain outside source control. The Sites repository is separate from the user's GitHub; no user GitHub repository has been created by this stage.

Future migration: retain stable site IDs and schema-versioned exports when moving persistence into a shared API/database. Add team identity and authorization before shared production use. Native browser validation is usability support, not server-side security.

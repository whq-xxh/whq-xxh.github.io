# Visitor globe for whq-xxh.github.io

[Deploy the statistics service to Cloudflare](https://deploy.workers.cloudflare.com/?url=https://github.com/whq-xxh/whq-xxh.github.io/tree/main/_visitor-worker)

Choose a new repository (preferably private) and a new D1 database. Keep the DB binding and use the npm run deploy command. The migration creates the aggregate counters. No secret is required for counting. Open the deployed Worker URL to confirm the database is ready. Set data-service in the homepage's _includes/author-profile.html to the HTTPS Worker origin without a trailing slash.

Loading the Worker root only checks readiness. POST /view accepts page views from the homepage, GET /stats returns a public summary. Counts include repeat views. Countries, approximate two-degree grid areas, UTC days and source categories are stored separately. No raw IP, exact visitor coordinates or full referral URLs are saved in D1. Browser origin checks and basic bot filters cannot prevent all artificial traffic.

The optional /export endpoint stays disabled until BACKUP_KEY is set as a Worker secret. Keep backup keys and snapshots out of the public website repository. A separate private scheduled backup must be configured for exports.

Run npm test with Node.js 24 to test the Worker with in-memory SQLite.

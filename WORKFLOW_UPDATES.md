## Latest civic workflow additions

- Department auto-routing for new reports, based on report category.
- Ticket ID and target response deadline (24/72/168 hours by severity); **suggested targets, not legal SLAs**.
- Authenticated in-app status notifications with mark-as-read. No external email or push provider.
- Public transparency summary and CSV export, excluding fictional demo reports.
- Local JSON storage; no MongoDB.

For a reproducible test, run the backend with a valid `server/.env` and check `/api/health`. This push has not been verified with a local build.

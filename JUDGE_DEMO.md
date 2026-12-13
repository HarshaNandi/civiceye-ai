# CivicEye AI — judge-ready checklist

## New experiences
- **Judge Demo**: five-step guided walkthrough. Load fictional demo reports from Overview first.
- **Offline draft**: saves text and coordinates to browser localStorage. It does not queue uploads, sync automatically or save images; attach photos again before submitting.
- **Repair evidence**: before/after comparison appears only when an admin has uploaded a review image.
- **Decision explanation**: the AI Insights page shows the rules; GET /api/decision/:id returns detailed factor scores.
- **CI**: GitHub Actions runs a backend smoke test and Vite production build.

## Production preparation
1. Configure a persistent server filesystem for JSON records and uploads, or migrate to a production database. Ephemeral hosts will lose data.
2. Set server environment variables: PORT, JWT_SECRET (strong random 24+ characters), CLIENT_ORIGIN (exact deployed frontend origin), NODE_ENV=production and optionally OPENAI_API_KEY.
3. Set client build variable VITE_API_BASE_URL to the public backend origin without a trailing slash. In development, leave it unset to use Vite's local proxy.
4. Backend install/start: `cd server && npm install && npm start`. Frontend build: `cd client && npm install && npm run build`. Serve `client/dist` as a static site.
5. Deploy with HTTPS, restrictive CORS, backups, rate limiting, monitoring and admin provisioning. The JSON store is a demo-only architecture.
6. Run `cd server && node --test test/smoke.test.js` and `cd client && npm run build` before presenting.

**No production deployment has been performed.** Offline draft data stays in the local browser and is not encrypted. The risk score is an illustrative heuristic, not a verified civic risk forecast.

# CivicEye AI — Hackathon Core

React + Express civic issue reporting, local JSON storage (**no MongoDB**).

## Start

Backend:
```powershell
cd server
npm install
Copy-Item .env.example .env
npm run dev
```

Frontend in another terminal:
```powershell
cd client
npm install
npm run dev
```

Open http://127.0.0.1:5173. Check backend at http://127.0.0.1:5000/api/health and Vite proxy at http://127.0.0.1:5173/api/health.

## Hackathon features

- Citizen accounts and photo-supported civic reports.
- AI image inspection **only when OPENAI_API_KEY is configured**; otherwise description-based keyword demo.
- Interactive issue map with toggleable severity-weighted hotspot circles (not a predictive model).
- Similar nearby report warnings based on text overlap and geographic distance.
- Explainable civic priority scores and analytics.
- Municipal command center with department suggestions and status tracking (administrator role required for changes).
- JSON persistence under `server/data/` and local image uploads.

## Limitations

This is a prototype. No actual government integration, predictive machine learning, or verified repair completion. The local JSON store is not suitable for multi-user production traffic. Public report photos and locations require moderation, privacy review, and appropriate consent before deployment. Run `npm audit` and resolve dependencies before production.

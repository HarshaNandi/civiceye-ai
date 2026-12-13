# CivicEye AI — Hackathon Edition

React + Express civic reporting platform using **local JSON storage** (no MongoDB).

## Start locally

Backend (PowerShell):

```powershell
cd server
npm install
Copy-Item .env.example .env
npm run dev
```

Frontend (second terminal, from repository root):

```powershell
cd client
npm install
npm run dev
```

Open http://127.0.0.1:5173. Check http://127.0.0.1:5000/api/health and http://127.0.0.1:5173/api/health.

## Features

- Citizen registration, login, photo reporting, geolocation and interactive map.
- Photo analysis with optional OpenAI vision API key; otherwise clearly labeled keyword-only demo.
- Nearby duplicate warnings, priority scoring, insights and severity-weighted hotspot circles.
- Municipal command center with category-based team suggestions; only admin users can update statuses.
- **Hackathon Demo Mode** loads six explicitly fictional Kolkata reports; reset removes only demo reports.
- **Ask CivicEye** uses deterministic report-data queries (not a generative chatbot).
- **Voice-to-Complaint** uses browser SpeechRecognition when supported; language selection for English, Hindi, Bengali.
- **Civic Impact** counts administrator-marked resolved reports (not independent verification).
- **Repair routes** use severity plus straight-line nearest-neighbor ordering, not road routing.
- **Repair photo review** allows admin to upload an after image. With an OpenAI API key and an original image, the model offers a cautious visual comparison; otherwise manual review is required. Status is never automatically changed.

## Notes

No government integration. No actual predictive model or independent repair verification. The JSON data store is for local demonstrations only and is not safe for concurrent production usage. Images and issue locations are publicly visible; production requires privacy, moderation, auth/security review and dependency updates. Demo load/reset endpoints are disabled when NODE_ENV=production but **unauthenticated in local development**; do not expose this development server publicly. There is no default admin account; creating an admin requires a controlled local data change.

Run npm audit before deployment.

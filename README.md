# CivicEye AI — Local JSON Edition

Civic issue reporting website using React, Express and Node.js. **No MongoDB required.**

## Run locally

Requires Node.js 20+.

Backend (PowerShell):

```powershell
cd server
npm install
Copy-Item .env.example .env
npm run dev
```

Frontend in another terminal (from project root):

```powershell
cd client
npm install
npm run dev
```

Open http://localhost:5173. Backend health: http://localhost:5000/api/health.

Users and reports persist in `server/data/civiceye.json`; uploaded images in `server/uploads/`. Both are gitignored. Register to submit reports. AI image analysis requires an optional OpenAI API key; without it, analysis is a description-only keyword demo.

## Limitations

Local JSON storage is for single-user development and demos only, not concurrent production traffic. No municipal integrations exist. Uploaded images and issue locations are publicly accessible. Before production, add a real database, consent/privacy protections, moderation, security review, and automated tests.

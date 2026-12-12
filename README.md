# CivicEye AI — MERN Edition

Full-stack civic issue reporting application built with MongoDB, Express, React, and Node.js.

## Getting started

You need Node.js 20+, npm, and a running local MongoDB instance or a MongoDB Atlas URI.

### Backend

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

On Windows PowerShell use `Copy-Item .env.example .env`. Set `JWT_SECRET` (24+ characters) and `MONGO_URI` in `server/.env`.

### Frontend

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173. API health endpoint: http://localhost:5000/api/health.

## Features

- Citizen registration and login using JWT and bcrypt
- Civic issue reports with photos, coordinates, categories and priority
- OpenStreetMap / Leaflet issue map
- Public issue feed, filtering and status history
- Admin status workflow
- Optional OpenAI vision analysis with clearly labeled description-based demo fallback

## Admin account (local development only)

Register as a citizen, then use `mongosh` to update the test user role:

```javascript
use civiceye
db.users.updateOne({email:'admin@example.com'}, {$set:{role:'admin'}})
```

Sign out and back in to refresh your role. Do not expose admin selection at registration.

## Production considerations

This is a starter application, not a production municipal service. The app does not directly submit issues to government agencies. Uploaded images and report coordinates are publicly accessible. Add moderation, consent, privacy protections, rate limiting, persistent image storage, validation, audit logs and testing before deployment.
